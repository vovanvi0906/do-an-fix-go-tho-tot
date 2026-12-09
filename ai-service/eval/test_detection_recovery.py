"""Recovery gates: source semantics, quarantines, fixed operating metrics and release approval."""
import sys
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from training.detection.search_response import classify
from training.detection.polygon_review import proposal
from training.detection.operating_metrics import summarize
from training.detection.prepare import quality_report
from training.detection.evaluate import evaluation_report
from training.detection.ood_evaluation import evaluate_negatives
from training.detection.splitting import assert_disjoint


class RecoveryTests(unittest.TestCase):
    def test_search_does_not_conflate_access_rate_and_empty(self):
        for code,name in [(401,'AUTHENTICATION_FAILURE'),(403,'PERMISSION_FAILURE'),(429,'RATE_LIMIT'),(500,'HTTP_ERROR')]:
            self.assertEqual(classify(code,{}),name)
        self.assertEqual(classify(200,{'results':[]}), 'EMPTY_CONFIRMED')
        self.assertEqual(classify(200,[]),'RESPONSE_SCHEMA_ERROR')

    def test_polygon_envelope_is_exact_and_invalid_geometry_rejected(self):
        self.assertEqual(proposal('0 .2 .3 .8 .3 .8 .9 .2 .9')[0]['xywh'],[.5,.6,.6000000000000001,.6000000000000001])
        for text in ['0 .1 .2 .3','0 nan .2 .5 .2 .5 .8','0 -1 .2 .5 .2 .5 .8']:
            with self.assertRaises(ValueError):proposal(text)

    def test_bad_records_quarantined_do_not_block_valid_subset(self):
        rows=[]
        for split,n in [('train',20),('val',5),('test',5)]:
            rows.extend({'split':split,'boxes':[{'className':'sink'}],'negative':False,'hardNegative':False} for _ in range(n))
        rows.extend({'split':'train','boxes':[],'negative':True,'hardNegative':True} for _ in range(3))
        report=quality_report(rows,{'sink'},[],[{'reason':'INVALID_YOLO_BOX','path':'excluded.jpg'}])
        self.assertEqual(report['status'],'READY_FOR_TRIAL')
        self.assertEqual(report['uniqueImages'],33)

    def test_fixed_metrics_match_class_and_do_not_double_count_ground_truth(self):
        row={'truth':[{'className':'sink','xywh':[.5,.5,1,1]}],
             'boxes':[[0,0,1,1]]*3,'scores':[.9,.8,.7],'classes':['sink','sink','toilet'],
             'negative':False,'latencyMs':1}
        metric=summarize([row],.5,'sink')
        self.assertEqual((metric['truePositives'],metric['falsePositives'],metric['falseNegatives']),(1,1,0))
        self.assertEqual(metric['precision'],.5)

    def test_ood_split_is_independent_and_included(self):
        manifest={'records':[{'negative':True,'split':'ood','path':'a'}, {'negative':True,'split':'train','path':'b'}]}
        model=SimpleNamespace(predict=lambda *args,**kwargs:[SimpleNamespace(boxes=[])])
        self.assertEqual(evaluate_negatives(model,manifest,.5,640)['images'],1)
        with self.assertRaisesRegex(ValueError,'LEAKAGE'):
            assert_disjoint([{'lineage':'same','split':'train'},{'lineage':'same','split':'ood'}])

    def test_unapproved_criteria_can_measure_but_cannot_release(self):
        metrics=SimpleNamespace(results_dict={},speed={})
        manifest={'version':'v'}
        policy={'approved':False,'businessMappingAcceptanceVerified':True,'validationSelectedThreshold':.5}
        with patch('training.detection.evaluate.digest',return_value='hash'):
            report=evaluation_report(manifest,Path('fake.pt'),[],True,policy,{},0,metrics)
        self.assertTrue(report['metricTargetsPassed'])
        self.assertFalse(report['acceptancePassed'])
        self.assertFalse(report['criteriaApproved'])


if __name__=='__main__':unittest.main()
