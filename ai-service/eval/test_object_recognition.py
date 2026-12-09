import sys,unittest,io
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import torch
from PIL import Image
from recommendation.target_matcher import match_targets,select_target
from recommendation.scan_images import decode_scan_image,ScanImageError,validate_url
from recommendation.object_prompts import prompts_for,FAULT_WORDS

class ObjectRecognitionTests(unittest.TestCase):
    def candidates(self,scores,categories=None):
        keys=list(scores)
        metadata={k:{'id':k,'name':k,'category':(categories or {}).get(k,'sua-dien')} for k in keys}
        return match_targets(torch.tensor([list(scores.values())]),'wrong-category',metadata,(keys,torch.eye(len(keys))))
    def test_category_cannot_remove_correct_object(self):
        c=self.candidates({'fridge':.34,'switch':.25},{'fridge':'dien-lanh'})
        self.assertEqual(c[0]['targetId'],'fridge');self.assertEqual(select_target(c)['targetCategory'],'dien-lanh')
    def test_rejects_low_runner_up_instead_of_padding(self):
        c=self.candidates({'a':.31,'b':.19,'c':.10})
        self.assertEqual(len(c),1);self.assertGreater(c[0]['margin'],.1)
    def test_single_catalog_entry_is_not_auto_recognized(self):
        self.assertIsNone(select_target(self.candidates({'a':.6})))
    def test_near_tie_is_ambiguous(self):
        self.assertIsNone(select_target(self.candidates({'a':.31,'b':.305})))
    def test_non_visual_and_invalid_scores_are_excluded(self):
        c=self.candidates({'he-thong-dien-toan-nha':.9,'a':.31,'b':.1})
        self.assertEqual([x['targetId'] for x in c],['a'])
        self.assertEqual(self.candidates({'a':float('nan'),'b':.3}),[])
    def test_no_affine_probability(self):
        c=self.candidates({'a':.31,'b':.21});self.assertNotIn('confidence',c[0])
    def test_prompts_describe_identity(self):
        for slug in ['o-cam-dien','duong-ong-cap-thoat-nuoc','day-dien-cap-dien']:
            self.assertTrue(all(not FAULT_WORDS.search(p) for p in prompts_for(slug,{})))
    def test_admin_neutral_prompt_edit_takes_precedence(self):
        values=prompts_for('o-cam-dien',{'aiPrompts':['a photo of a blue industrial electrical receptacle']})
        self.assertTrue(all('blue industrial' in p for p in values))
        self.assertTrue(all('burnt' not in p for p in prompts_for('o-cam-dien',{'aiPrompts':['burnt socket']})))

    def test_public_paths_and_private_urls_are_rejected_before_fetch(self):
        for url in ['/etc/passwd','file:///etc/passwd','http://127.0.0.1/x','https://127.0.0.1/x','data:image/png;base64,AA']:
            with self.subTest(url=url),self.assertRaises(ScanImageError):validate_url(url)
    def test_dns_rebinding_address_is_not_allowed(self):
        with patch('recommendation.scan_images.socket.getaddrinfo',return_value=[(2,1,6,'',('127.0.0.1',443))]):
            with self.assertRaises(ScanImageError):validate_url('https://res.cloudinary.com/image.jpg')
    def test_invalid_dark_and_oversized_input(self):
        for raw in [b'not an image',b'X'*(10*1024*1024+1)]:
            with self.assertRaises(ScanImageError):decode_scan_image(raw)
        stream=io.BytesIO();Image.new('RGB',(80,80),'black').save(stream,format='PNG')
        with self.assertRaises(ScanImageError):decode_scan_image(stream.getvalue())
    def test_negative_prompt_evidence_can_reject_outside_catalog(self):
        img=torch.tensor([[.31,.30]])
        meta={'a':{'name':'a','category':'x'},'b':{'name':'b','category':'y'}}
        self.assertEqual(match_targets(img,None,meta,(['a','b'],torch.eye(2)),negative_similarity=.4),[])
        self.assertEqual(len(match_targets(img,None,meta,(['a','b'],torch.eye(2)),negative_similarity=.1)),2)

    def test_catalog_unavailable_is_explicit(self):
        from fastapi import FastAPI
        from recommendation.router import recognize
        with patch('clip_classifier.predict_clip_full',return_value={'img_feat':torch.zeros(1,2),'category_probs':{}}), patch('recommendation.router.get_catalog_state',return_value={'targets':{},'target_embeddings':None}):
            result=recognize(FastAPI(),object())
            self.assertEqual(result.recognitionStatus,'MODEL_UNAVAILABLE')
            self.assertEqual(result.notes,'CATALOG_UNAVAILABLE')

    def test_model_unavailable_cannot_manufacture_a_target(self):
        from fastapi import FastAPI
        from recommendation.router import recognize
        with patch('clip_classifier.predict_clip_full',return_value=None):
            result=recognize(FastAPI(),object())
            self.assertEqual(result.recognitionStatus,'MODEL_UNAVAILABLE')
            self.assertIsNone(result.suggestedTargetId)

    def test_mime_and_exif_orientation(self):
        import numpy as np
        rgb=np.random.default_rng(42).integers(20,235,(40,80,3),dtype=np.uint8)
        image=Image.fromarray(rgb);exif=Image.Exif();exif[274]=6
        stream=io.BytesIO();image.save(stream,format='JPEG',exif=exif)
        result=decode_scan_image(stream.getvalue(),'image/jpeg')
        self.assertEqual(result.shape[:2],(80,40))
        with self.assertRaises(ScanImageError):decode_scan_image(stream.getvalue(),'image/png')

    def test_historical_training_entrypoint_blocks_leakage_before_model_creation(self):
        from training import train
        with patch('audit_dataset.audit_dataset',return_value={'valid':False}), patch.object(train,'YOLO') as model:
            with self.assertRaisesRegex(RuntimeError,'TRAINING_BLOCKED_DATA'):train.train_model(epochs=1)
            model.assert_not_called()

    def test_before_after_result_does_not_depend_on_unused_coco_model(self):
        import main,cv2
        from unittest.mock import Mock
        before=cv2.imread(str(Path(__file__).parent/'images/sample_before.jpg'))
        after=cv2.imread(str(Path(__file__).parent/'images/sample_after.jpg'))
        model=Mock();model.predict.side_effect=AssertionError('COCO inference is not part of comparison')
        actual=main.analyze_before_after_opencv(before,after,yolo_model=model)
        baseline=main.analyze_before_after_opencv(before,after,yolo_model=None)
        model.predict.assert_not_called()
        self.assertEqual(actual['passed'],baseline['passed'])
        self.assertAlmostEqual(actual['matchScore'],baseline['matchScore'],places=5)

    def test_legacy_routes_delegate_to_object_only_handler(self):
        import main,inspect
        source=inspect.getsource(main.diagnose)
        self.assertIn('diagnose_v2',source)
        life=inspect.getsource(main.lifespan)
        for name in ['load_observer','load_candidate','load_visual_detector']:self.assertNotIn(name,life)

if __name__=='__main__':unittest.main()
