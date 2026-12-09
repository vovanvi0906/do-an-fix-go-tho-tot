"""Local CLIP image/text embeddings for object recognition only."""
import logging
import threading
import numpy as np
from PIL import Image
import torch
from recommendation.object_prompts import CATEGORY_PROMPTS, NEGATIVE_PROMPTS, prompts_for, NON_VISUAL, target_kind
from target_catalog import TARGET_PROMPTS

MODEL_NAME='openai/clip-vit-base-patch32'
CLASSES=list(CATEGORY_PROMPTS)
_model=_processor=_text_features=_target_embeddings=_negative_features=None
_lock=threading.RLock()
logger=logging.getLogger(__name__)

def _to_tensor(value):
    if hasattr(value,'pooler_output'): return value.pooler_output
    return value[0] if isinstance(value,(tuple,list)) else value

def _embed_prompts(prompts):
    inputs=_processor(text=prompts,return_tensors='pt',padding=True,truncation=True,max_length=77)
    with torch.inference_mode():
        features=_to_tensor(_model.get_text_features(**inputs))
        features=torch.nn.functional.normalize(features,dim=-1).mean(dim=0,keepdim=True)
        return torch.nn.functional.normalize(features,dim=-1)

def fetch_targets_from_backend():
    from recommendation.catalog_manager import load_targets_from_backend
    targets=load_targets_from_backend()
    return targets or {k:{**v,'slug':k} for k,v in TARGET_PROMPTS.items()}

def reload_targets():
    global _target_embeddings
    if not is_ready(): return 0
    targets=fetch_targets_from_backend()
    from recommendation.catalog_manager import publish_catalog_snapshot
    with _lock:
        prepared={}
        for k,v in targets.items():
            prepared[k]={**v,'prompts':prompts_for(k,v),'visual':v.get('visual',True) and k not in NON_VISUAL,
                         'recognitionKind':target_kind(k,v.get('category'))}
        keys=list(prepared)
        embeddings=(keys,torch.cat([_embed_prompts(prepared[k]['prompts']) for k in keys],dim=0)) if keys else None
        _target_embeddings=embeddings
        source='backend' if targets and all(v.get('id') for v in targets.values()) else 'static_fallback'
        publish_catalog_snapshot(prepared,embeddings,source)
    return len(keys)

def load_clip():
    global _model,_processor,_text_features,_negative_features
    try:
        from transformers import CLIPModel,CLIPProcessor
        # Reuse the local cache; startup never calls an external AI/model service.
        with _lock:
            _model=CLIPModel.from_pretrained(MODEL_NAME,local_files_only=True).to('cpu').eval()
            _processor=CLIPProcessor.from_pretrained(MODEL_NAME,local_files_only=True)
            _text_features=torch.cat([_embed_prompts(CATEGORY_PROMPTS[k]) for k in CLASSES])
            _negative_features=torch.cat([_embed_prompts([p]) for p in NEGATIVE_PROMPTS])
            reload_targets()
        return True
    except Exception as exc:
        logger.warning('CLIP unavailable: %s',type(exc).__name__)
        _model=_processor=_text_features=None
        return False

def is_ready(): return _model is not None and _processor is not None and _text_features is not None

def get_target_embeddings(): return _target_embeddings

def _encode_image(image):
    if isinstance(image,np.ndarray): image=Image.fromarray(image[:,:,::-1])
    if not isinstance(image,Image.Image): return None
    with torch.inference_mode():
        inputs=_processor(images=image.convert('RGB'),return_tensors='pt')
        return torch.nn.functional.normalize(_to_tensor(_model.get_image_features(**inputs)),dim=-1)

def predict_clip_full(image_input,category_hint=None):
    if not is_ready(): return None
    try:
        with _lock,torch.inference_mode():
            feat=_encode_image(image_input)
            if feat is None:return None
            probs=torch.softmax(_model.logit_scale.exp()*(feat@_text_features.T),dim=-1)[0].tolist()
            return {'img_feat':feat,'category_probs':dict(zip(CLASSES,probs)),
                    'negative_similarity':float((feat@_negative_features.T).max())}
    except Exception as exc:
        logger.warning('CLIP inference failed: %s',type(exc).__name__)
        return None

def predict_clip(image_input):
    result=predict_clip_full(image_input)
    return result['category_probs'] if result else None
