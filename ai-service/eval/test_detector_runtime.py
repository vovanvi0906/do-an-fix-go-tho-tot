import json
import os
import sys
import tempfile
import time
import unittest
from pathlib import Path
from unittest.mock import patch, Mock
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from recommendation.detector.manifest import validate_manifest, sha256
from recommendation.detector.runtime import load_runtime, DetectorRuntime, valid_output
from recommendation.detector.response import detection_response


def fixture(root):
    (root/'best.pt').write_bytes(b'not executable weights, mocked factory only')
    checksum = sha256(root/'best.pt')
    report = {'independentTest':True,'acceptancePassed':True,'modelSha256':checksum,'datasetVersion':'dataset'}
    (root/'eval.json').write_text(json.dumps(report))
    manifest = {'schema':'fixgo.object-detector.v1','task':'detect','artifactPath':'best.pt','sha256':checksum,
                'artifactProvenance':'LOCAL_TRAINED','license':'AGPL-3.0','releaseStatus':'CANDIDATE',
                'datasetVersion':'dataset','modelVersion':'fixture-v1','imageSize':320,
                'evaluation':{'path':'eval.json','sha256':sha256(root/'eval.json')},
                'classes':[{'classId':0,'name':'water_pump','threshold':.5,'mappingReviewed':True,'targets':[{'id':'a'},{'id':'b'}]}]}
    path = root/'manifest.json';path.write_text(json.dumps(manifest))
    return path, manifest


class DetectorRuntimeTests(unittest.TestCase):
    def test_flag_off_does_not_load(self):
        factory = Mock()
        with patch.dict(os.environ, {'OBJECT_DETECTOR_ENABLED':'false'}):
            self.assertEqual(load_runtime(factory), (None,'DISABLED'))
        factory.assert_not_called()

    def test_checksum_and_task_rejected_before_load(self):
        with tempfile.TemporaryDirectory() as tmp:
            path, manifest = fixture(Path(tmp));(Path(tmp)/'best.pt').write_bytes(b'corrupted')
            with self.assertRaisesRegex(ValueError,'INTEGRITY'):validate_manifest(path,'development')
            manifest['task']='classify';path.write_text(json.dumps(manifest))
            with self.assertRaisesRegex(ValueError,'TASK'):validate_manifest(path,'development')

    def test_unapproved_release_not_production(self):
        with tempfile.TemporaryDirectory() as tmp:
            path, _ = fixture(Path(tmp))
            with self.assertRaisesRegex(ValueError,'RELEASE'):validate_manifest(path,'production')
            validate_manifest(path,'development')

    def test_loader_class_mismatch_and_valid_factory(self):
        with tempfile.TemporaryDirectory() as tmp:
            path, _ = fixture(Path(tmp))
            with patch.dict(os.environ, {'OBJECT_DETECTOR_ENABLED':'true','OBJECT_DETECTOR_MANIFEST':str(path),'NODE_ENV':'development'}):
                self.assertEqual(load_runtime(lambda _: Mock(task='classify',names={0:'water_pump'}))[1], 'UNAVAILABLE')
                runtime, status = load_runtime(lambda _: Mock(task='detect',names={0:'water_pump'}))
                self.assertEqual(status,'READY');runtime.close()

    def test_invalid_outputs(self):
        for box in [[.5,.1,.2,.3], [0,0,1,float('nan')], [-.1,0,.5,.5]]:
            self.assertFalse(valid_output(box,.8,.5))
        self.assertFalse(valid_output([0,0,1,1],.2,.5))

    def test_timeout_does_not_queue_unbounded_work(self):
        runtime = DetectorRuntime(None, {'modelVersion':'fixture'}, timeout=.001)
        runtime._predict = lambda _: (time.sleep(.03) or [])
        self.assertEqual(runtime.predict(None)['status'], 'TIMEOUT')
        self.assertEqual(runtime.predict(None)['status'], 'BUSY')
        time.sleep(.04);runtime.close()

    def test_one_instance_many_business_targets_ambiguous(self):
        runtime = Mock()
        runtime.predict.return_value = {'status':'READY','modelVersion':'v1','detections':[
            {'id':'object-0','className':'water_pump','xyxy':[0,0,1,1],'detectionConfidence':.8,'targetIds':['a','b','inactive']}]}
        state = {'targets':{'a':{'id':'a','name':'Pump electrical','category':'electric'},'b':{'id':'b','name':'Pump water','category':'water'}}}
        result = detection_response(runtime,None,state)
        self.assertEqual(result.recognitionStatus,'AMBIGUOUS');self.assertEqual(len(result.detections),1)
        self.assertEqual(len(result.targetCandidates),2);self.assertIsNone(result.similarity)
        runtime.predict.return_value['detections'][0]['targetIds']=['a']
        self.assertEqual(detection_response(runtime,None,state).recognitionStatus,'RECOGNIZED')
        runtime.predict.return_value['detections'] *= 2
        self.assertEqual(detection_response(runtime,None,state).recognitionStatus,'AMBIGUOUS')

    def test_unavailable_or_empty_uses_clip_fallback(self):
        self.assertIsNone(detection_response(None,None,{}))
        runtime = Mock();runtime.predict.return_value={'status':'TIMEOUT','detections':[]}
        self.assertIsNone(detection_response(runtime,None,{}))

    def test_experimental_preview_blocked_by_default_and_allowed_only_in_dev_opt_in(self):
        with tempfile.TemporaryDirectory() as tmp:
            path, manifest = fixture(Path(tmp))
            manifest['releaseStatus'] = 'EXPERIMENTAL'
            ev_path = Path(tmp) / 'eval.json'
            ev_data = json.loads(ev_path.read_text())
            ev_data['acceptancePassed'] = False
            ev_path.write_text(json.dumps(ev_data))
            manifest['evaluation']['sha256'] = sha256(ev_path)
            path.write_text(json.dumps(manifest))
            with self.assertRaisesRegex(ValueError, 'DETECTOR_RELEASE_NOT_APPROVED'):
                validate_manifest(path, 'production', preview=True)
            with self.assertRaisesRegex(ValueError, 'DETECTOR_RELEASE_NOT_APPROVED'):
                validate_manifest(path, 'development', preview=False)
            validate_manifest(path, 'development', preview=True)


if __name__ == '__main__': unittest.main()
