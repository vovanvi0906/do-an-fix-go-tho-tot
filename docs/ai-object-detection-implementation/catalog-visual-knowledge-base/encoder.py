"""Cached CPU CLIP encoder; does not load or modify the running AI service."""
import os
os.environ['HF_HUB_OFFLINE']='1';os.environ['TRANSFORMERS_OFFLINE']='1';os.environ['YOLO_AUTOINSTALL']='false'
import hashlib,time
from common import *
import numpy as np
MODEL='openai/clip-vit-base-patch32'
_model=_processor=None

def identity():
 from transformers.utils.hub import cached_file
 config=Path(cached_file(MODEL,'config.json',local_files_only=True))
 return {'modelId':MODEL,'localRevision':config.parent.name,'configSha256':sha(config),
  'preprocess':'CLIPProcessor RGB center-crop 224, native local config; GT/user-focused crop before processor'}

def load():
 global _model,_processor
 if _model is None:
  import torch
  torch.set_num_threads(2)
  from transformers import CLIPModel,CLIPProcessor
  _model=CLIPModel.from_pretrained(MODEL,local_files_only=True).cpu().eval()
  _processor=CLIPProcessor.from_pretrained(MODEL,local_files_only=True)
 return _model,_processor

def image_embedding(record):
 from PIL import Image
 import torch
 model,processor=load()
 with Image.open(ROOT/record['path']) as im:
  im=im.convert('RGB').crop(record['boxXYXY'])
  start=time.perf_counter();inputs=processor(images=im,return_tensors='pt')
  with torch.inference_mode():
   result=model.get_image_features(**inputs)
   f=result.pooler_output if hasattr(result,'pooler_output') else result
   f=torch.nn.functional.normalize(f,dim=-1)
  return f[0].cpu().numpy().astype('float32'),(time.perf_counter()-start)*1000

def text_embedding(prompts):
 import torch
 model,processor=load()
 with torch.inference_mode():
  inputs=processor(text=prompts,return_tensors='pt',padding=True,truncation=True,max_length=77)
  result=model.get_text_features(**inputs)
  f=result.pooler_output if hasattr(result,'pooler_output') else result
  f=torch.nn.functional.normalize(f,dim=-1)
  return f.cpu().numpy().astype('float32')

def cached_reference(record,model_identity):
 key=hashlib.sha256(json.dumps({'cropPixelSha256':record['cropPixelSha256'],
  'model':model_identity},sort_keys=True).encode()).hexdigest()
 path=DATA/'embedding-cache'/f'{key}.npy'
 if path.exists():return np.load(path,allow_pickle=False),True,key
 vector,_=image_embedding(record);path.parent.mkdir(parents=True,exist_ok=True);np.save(path,vector,allow_pickle=False)
 return vector,False,key
