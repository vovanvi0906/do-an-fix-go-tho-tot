import io
import json
import sys
import tempfile
import unittest
import zipfile
from pathlib import Path
from unittest.mock import Mock, patch
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from training.detection.download import transfer, download
from training.detection.archive import extract_archive
from training.detection.records import write_json, version
from training.detection.prepare import prepare
from training.detection.train_run import validate_training


class DetectionDownloadTests(unittest.TestCase):
    def response(self, status=200, data=b'zip', headers=None):
        response = Mock(status_code=status, headers=headers or {}, history=[], url='https://export.example/data')
        response.__enter__ = Mock(return_value=response);response.__exit__ = Mock(return_value=False)
        response.iter_content.return_value=[data]
        return response

    def test_resume_accepts_correct_content_range(self):
        with tempfile.TemporaryDirectory() as tmp:
            partial=Path(tmp)/'download.partial';partial.write_bytes(b'ab')
            session=Mock();session.get.return_value=self.response(206,b'cd',{'Content-Range':'bytes 2-3/4'})
            transfer('https://export.example/data',partial,20,session)
            self.assertEqual(partial.read_bytes(),b'abcd')
            self.assertEqual(session.get.call_args.kwargs['headers'],{'Range':'bytes=2-'})

    def test_resume_restarts_when_server_ignores_range(self):
        with tempfile.TemporaryDirectory() as tmp:
            partial=Path(tmp)/'download.partial';partial.write_bytes(b'old')
            session=Mock();session.get.return_value=self.response(data=b'new')
            transfer('https://export.example/data',partial,20,session)
            self.assertEqual(partial.read_bytes(),b'new')

    def test_download_budget_stops_stream(self):
        with tempfile.TemporaryDirectory() as tmp:
            session=Mock();session.get.return_value=self.response(data=b'012345')
            with self.assertRaisesRegex(ValueError,'BUDGET'):
                transfer('https://export.example/data',Path(tmp)/'partial',2,session)

    def test_resume_invalid_range_never_appends(self):
        with tempfile.TemporaryDirectory() as tmp:
            partial=Path(tmp)/'download.partial';partial.write_bytes(b'old')
            session=Mock();session.get.return_value=self.response(206,headers={'Content-Range':'bytes 0-3/4'})
            with self.assertRaisesRegex(ValueError,'RESUME'):transfer('https://export.example/data',partial,20,session)
            self.assertEqual(partial.read_bytes(),b'old')

    def test_identical_archive_members_allowed_conflicts_rejected(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp);archive=root/'a.zip'
            with zipfile.ZipFile(archive,'w') as z:
                z.writestr('data.yaml','one');z.writestr('data.yaml','one')
            extract_archive(archive,root/'raw')
            self.assertEqual((root/'raw/data.yaml').read_text(),'one')
            with zipfile.ZipFile(archive,'w') as z:
                z.writestr('data.yaml','one');z.writestr('data.yaml','two')
            with self.assertRaisesRegex(ValueError,'CONFLICTING'):extract_archive(archive,root/'unsafe')
            self.assertFalse((root/'unsafe').exists())

    def test_prepare_blocked_sources_reports_unknown_not_fake_data(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp)
            manifest,quality=prepare([{'id':'blocked','approved':False}],root,{'version':'o','classes':[]},root/'report')
            self.assertEqual(quality['status'],'BLOCKED_DATA');self.assertEqual(quality['uniqueImages'],0)
            self.assertFalse(manifest['independentTestLocked'])
            self.assertEqual(quality['leakage'],'NOT_EVALUATED')

    def test_training_gate_rejects_invalid_data_before_loading_model(self):
        manifest={'records':[]};manifest['version']=version(manifest)
        with self.assertRaisesRegex(ValueError,'TRAINING_BLOCKED_DATA'):
            validate_training(manifest,{'status':'BLOCKED_DATA'},Path('.'),{}, {'epochs':1})


    def test_evaluation_rejects_untracked_checkpoint_before_load(self):
        from training.detection.evaluation_inputs import validate_evaluation
        manifest={'records':[]};manifest['version']=version(manifest)
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp)
            with self.assertRaisesRegex(ValueError,'PROVENANCE'):
                validate_evaluation(root/'weights/best.pt',root,manifest,{})

    def test_smoke_never_becomes_independent_acceptance(self):
        from training.detection.evaluate import evaluate
        with self.assertRaisesRegex(ValueError,'SMOKE_DATASET'):
            evaluate(Path('unused.pt'),Path('.'),{'purpose':'SMOKE_ONLY_NOT_ACCEPTANCE'}, {},Path('unused-output'))

    def test_promotion_requires_real_acceptance(self):
        from training.detection.promotion import candidate
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp);bundle=root/'model';bundle.mkdir()
            (bundle/'model-manifest.json').write_text(json.dumps({'releaseStatus':'EXPERIMENTAL'}))
            (root/'evaluation.json').write_text(json.dumps({'acceptancePassed':False}))
            with self.assertRaisesRegex(ValueError,'CANDIDATE_ACCEPTANCE'):
                candidate(bundle,root/'evaluation.json',{},root/'candidate')
            self.assertFalse((root/'candidate').exists())


    def test_sdk_error_details_never_escape_into_pipeline_log(self):
        import os
        from training.detection.sources import export_link
        source={'approved':True,'licenseReviewed':True,'mappingReviewed':True,'publishedLicense':'CC BY4.0',
                'annotationType':'Object Detection','datasetVersion':1,'workspace':'fixture','project':'fixture'}
        with patch.dict(os.environ,{'ROBOFLOW_API_KEY':'fixture-only'}), patch('roboflow.adapters.rfapi.get_version_export',side_effect=RuntimeError('sensitive details')):
            with self.assertRaisesRegex(ValueError,'SOURCE_API_UNAVAILABLE_OR_PERMISSION_DENIED') as error:
                export_link(source)
            self.assertNotIn('sensitive',str(error.exception))


    def test_review_changes_reuse_raw_cache_without_network(self):
        from training.detection.records import digest
        source={'approved':True,'licenseReviewed':True,'mappingReviewed':True,'publishedLicense':'CC BY4.0',
                'annotationType':'Object Detection','datasetVersion':1,'workspace':'fixture','project':'fixture'}
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp);folder=root/'raw-pin';folder.mkdir();(folder/'data.yaml').write_text('fixture')
            report={'source':source,'sourceVersion':'raw-pin','files':{'data.yaml':digest(folder/'data.yaml')}}
            write_json(root/'raw-pin.json',report)
            with patch('training.detection.download.export_link') as request:
                result=download({**source,'annotationCompletenessReviewed':True},root)
                self.assertEqual(result['sourceVersion'],'raw-pin');request.assert_not_called()


if __name__ == '__main__':unittest.main()
