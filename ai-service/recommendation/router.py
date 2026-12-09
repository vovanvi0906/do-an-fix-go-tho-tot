"""Object-only API; legacy routes delegate here as well."""
import os,hmac,uuid
from typing import Optional
from fastapi import APIRouter,File,Form,Request,UploadFile,Response,HTTPException
from starlette.concurrency import run_in_threadpool
from recommendation.schemas import DiagnosisV2Response,CatalogSyncResponse
from recommendation.scan_images import decode_scan_image,ScanImageError,MAX_BYTES
from recommendation.target_matcher import match_targets,select_target
from recommendation.catalog_manager import get_catalog_state,sync_catalog
from recommendation.category_classifier import CATEGORY_NAMES

router=APIRouter(prefix='/ai/v2',tags=['object-recognition'])

def recognize(app,image):
    from recommendation.detector.response import detection_response
    detection = detection_response(getattr(app.state, "object_detector", None), image, get_catalog_state())
    if detection is not None: return detection
    import clip_classifier
    result=clip_classifier.predict_clip_full(image)
    if result is None:return DiagnosisV2Response(notes='Model nhận diện chưa sẵn sàng.')
    # Category YOLO is telemetry/support only. It cannot suppress a CLIP target.
    yolo_scores=None
    model=getattr(app.state,'yolo_cls_model',None)
    if model is not None:
        try:
            preds=model.predict(source=image,device='cpu',verbose=False)
            if preds and preds[0].probs is not None:
                yolo_scores={preds[0].names[i]:float(v) for i,v in enumerate(preds[0].probs.data.tolist())}
        except Exception:pass
    state=get_catalog_state()
    if not state['targets'] or state['target_embeddings'] is None:
        return DiagnosisV2Response(notes='CATALOG_UNAVAILABLE')
    candidates=match_targets(result['img_feat'],None,state['targets'],state['target_embeddings'],negative_similarity=result.get('negative_similarity'))
    best=select_target(candidates)
    cat=best['targetCategory'] if best else None
    response=DiagnosisV2Response(
        recognitionStatus='RECOGNIZED' if best else ('AMBIGUOUS' if candidates else 'UNKNOWN'),
        suggestedCategoryId=cat,suggestedCategoryName=CATEGORY_NAMES.get((cat or '').replace('-','_')),
        suggestedTargetId=best['targetId'] if best else None,suggestedTargetName=best['targetName'] if best else None,
        targetCandidates=candidates,similarity=best['similarity'] if best else None,
        categoryCandidates=[{'id':k.replace('_','-'),'slug':k.replace('_','-'),'name':CATEGORY_NAMES[k],
                             'confidence':v,'provenance':'yolo_category_support_only'}
                            for k,v in sorted((yolo_scores or {}).items(),key=lambda x:x[1],reverse=True)[:3] if k in CATEGORY_NAMES],
        detectedLabels=[best['targetName']] if best else [],engine='model',decision_source='clip_global_cosine',
        modelInfo={'objectRecognition':'CLIP ViT-B/32','categoryClassification':'YOLOv8n-cls FixGo','modelsLoaded':{'clip':True,'yoloClassifier':model is not None}},
        detectorSupportStatus=getattr(app.state, 'object_detector_status', 'DISABLED'),
        notes='Xác nhận đối tượng để xem dịch vụ.' if best else 'Chọn đối tượng phù hợp hoặc chụp rõ một đối tượng.')
    return response

@router.post('/diagnose',response_model=DiagnosisV2Response)
async def diagnose_v2(request:Request,response:Response,file:Optional[UploadFile]=File(None),
                      imageUrl:Optional[str]=Form(None),description:Optional[str]=Form(None)):
    request_id=str(uuid.uuid4());response.headers['X-Request-ID']=request_id
    if file:
        if file.content_type not in ('image/jpeg','image/png','image/webp'):
            return DiagnosisV2Response(recognitionStatus='INVALID_IMAGE',notes='IMAGE_FORMAT_INVALID')
        value=await file.read(MAX_BYTES+1)
    else:
        try:
            body=await request.json();value=body.get('imageUrl') or imageUrl
        except Exception:value=imageUrl
    try: image=await run_in_threadpool(decode_scan_image,value,file.content_type if file else None)
    except ScanImageError as exc:return DiagnosisV2Response(recognitionStatus='INVALID_IMAGE',notes=str(exc))
    return await run_in_threadpool(recognize,request.app,image)

@router.post('/catalog/sync',response_model=CatalogSyncResponse)
async def sync_catalog_endpoint(request:Request):
    if request.client is None or request.client.host not in ('127.0.0.1','::1'):
        raise HTTPException(403,'CATALOG_SYNC_INTERNAL_ONLY')
    import clip_classifier
    if not clip_classifier.is_ready():raise HTTPException(503,'MODEL_UNAVAILABLE')
    await run_in_threadpool(clip_classifier.reload_targets)
    state=get_catalog_state()
    return CatalogSyncResponse(status='synced',version=state['version'],targetCount=len(state['targets']),
                               categoryCount=len({v.get('category') for v in state['targets'].values()}))

@router.get('/catalog/status')
async def catalog_status_endpoint():
    state=get_catalog_state()
    return {'source':state.get('source','uninitialized'),'version':state.get('version'),
            'updatedAt':state.get('updated_at'),'targetCount':len(state['targets']),
            'visualTargetCount':sum(v.get('visual',True) for v in state['targets'].values())}

# Retained authenticated development telemetry, scoped strictly to object recognition.
@router.post('/internal/diagnose-debug',include_in_schema=False)
async def diagnose_debug(request:Request,response:Response,file:Optional[UploadFile]=File(None),
                         imageUrl:Optional[str]=Form(None),description:Optional[str]=Form(None)):
    if os.environ.get('RECOMMENDATION_DEBUG_ENABLED')!='true' or os.environ.get('NODE_ENV','production') not in ('development','staging','test'):
        raise HTTPException(404,'Not found')
    expected=os.environ.get('RECOMMENDATION_DEBUG_TOKEN','')
    supplied=request.headers.get('x-recommendation-debug-token','')
    if len(expected)<32 or not hmac.compare_digest(supplied.encode(),expected.encode()):raise HTTPException(401,'Unauthorized')
    try: result=await diagnose_v2(request,response,file,imageUrl,description)
    except Exception:raise HTTPException(502,{'code':'MODEL_STAGE_FAILED','stage':'clip'}) from None
    state=get_catalog_state()
    return {'result':result.model_dump(),'debug':{'catalog':{'version':state['version'],'source':state.get('source')},
        'gates':{'targetMinSimilarity':.2,'targetMinMargin':.01,'categoryHardGate':False},
        'recognitionStatus':result.recognitionStatus}}

def _artifact_sha256(path,mtime_ns=None,size=None):
    import hashlib
    digest=hashlib.sha256()
    with open(path,'rb') as stream:
        for chunk in iter(lambda:stream.read(1024*1024),b''):digest.update(chunk)
    return digest.hexdigest()
