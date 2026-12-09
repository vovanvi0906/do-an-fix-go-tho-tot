"""Object-only public contract and invalid input; no network/models/database writes."""
import unittest,sys,io
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from fastapi import FastAPI
from fastapi.testclient import TestClient
from recommendation.router import router
from recommendation.schemas import DiagnosisV2Response

class DiagnoseContractTests(unittest.TestCase):
    def test_no_fault_or_service_fields(self):
        payload=DiagnosisV2Response().model_dump()
        for key in ['observableAnalysis','visualAnalysis','boxes','suggestedServiceId','severity','questions']:
            self.assertNotIn(key,payload)
        self.assertIsNone(payload['confidence'])
    def test_public_paths_and_invalid_bytes_are_invalid_images(self):
        app=FastAPI();app.include_router(router)
        with TestClient(app) as client:
            for image in ['/etc/passwd','data:image/png;base64,AA','http://127.0.0.1/x']:
                r=client.post('/ai/v2/diagnose',json={'imageUrl':image,'description':'burnt socket'})
                self.assertEqual(r.json()['recognitionStatus'],'INVALID_IMAGE')
                self.assertIsNone(r.json()['suggestedTargetId'])
            r=client.post('/ai/v2/diagnose',files={'file':('image.jpg',b'bad','image/jpeg')})
            self.assertEqual(r.json()['recognitionStatus'],'INVALID_IMAGE')
    def test_remote_catalog_sync_is_forbidden(self):
        app=FastAPI();app.include_router(router)
        with TestClient(app,client=('203.0.113.1',123)) as client:
            self.assertEqual(client.post('/ai/v2/catalog/sync').status_code,403)
