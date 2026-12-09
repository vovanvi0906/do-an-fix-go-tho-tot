"""Real local model execution on existing synthetic fixtures; not quality ground truth."""
import sys,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
import torch
from fastapi import FastAPI
from fastapi.testclient import TestClient
from ultralytics import YOLO
import clip_classifier
from recommendation.router import router
from recommendation.catalog_manager import get_catalog_state

class LiveModelInferenceTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        torch.set_num_threads(2)
        if not clip_classifier.load_clip():raise RuntimeError('Required local CLIP cache unavailable')
        cls.app=FastAPI();cls.app.include_router(router)
        cls.app.state.yolo_cls_model=YOLO(str(ROOT/'weights/yolov8n-cls-fixgo.pt'))
        cls.client=TestClient(cls.app)
    def scan(self,name):
        raw=(ROOT/'eval/images'/name).read_bytes()
        response=self.client.post('/ai/v2/diagnose',files={'file':('image',raw,'image/jpeg')})
        self.assertEqual(response.status_code,200)
        data=response.json()
        self.assertNotIn('observableSigns',data);self.assertNotIn('visualAnalysis',data)
        self.assertNotIn('suggestedServiceId',data);self.assertIsNone(data['confidence'])
        valid={v.get('id') or k for k,v in get_catalog_state()['targets'].items()}
        self.assertTrue(all(c['targetId'] in valid for c in data['targetCandidates']))
        return data
    def test_sample_appliance_live_execution_not_accuracy(self):
        data=self.scan('sample_appliance.jpg')
        self.assertIn(data['recognitionStatus'],['RECOGNIZED','AMBIGUOUS','UNKNOWN'])
    def test_sample_garden_live_execution_not_accuracy(self):
        data=self.scan('sample_garden.jpg')
        self.assertIn(data['recognitionStatus'],['RECOGNIZED','AMBIGUOUS','UNKNOWN'])
    def test_known_synthetic_face_is_rejected(self):
        data=self.scan('sample_face.jpg')
        self.assertEqual(data['recognitionStatus'],'UNKNOWN');self.assertEqual(data['targetCandidates'],[])
    def test_public_local_path_is_rejected(self):
        data=self.client.post('/ai/v2/diagnose',json={'imageUrl':'invalid_path.jpg'}).json()
        self.assertEqual(data['recognitionStatus'],'INVALID_IMAGE');self.assertIsNone(data['suggestedTargetId'])
if __name__=='__main__':unittest.main()
