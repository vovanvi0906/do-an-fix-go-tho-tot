"""Synthetic protocol tests only, not presentation attack accuracy evidence."""
import sys
from pathlib import Path
import unittest
sys.path.insert(0,str(Path(__file__).parent))
from pad_reliability import validate_manifest, select_pad_threshold, summarize


class PadReliabilityTests(unittest.TestCase):
    def sample(self, sample_id, subject, split='calibration'):
        return dict(sample_id=sample_id,subject_id=subject,group_id=sample_id,path=sample_id+'.png',
                    attack_type='bona_fide',split=split,consent_or_dataset_rights_reference='synthetic-protocol-fixture',media_sha256=sample_id.encode().hex().ljust(64,'0'))

    def manifest(self, rows):
        return dict(authorized_for_offline_research=True,rights_reference='synthetic-test-only',source_url='https://example.invalid',synthetic=False,samples=rows)

    def test_no_authorization_or_empty_data_cannot_evaluate(self):
        for m in [{},self.manifest([]),dict(self.manifest([self.sample('a','S1')]),synthetic=True)]:
            with self.assertRaises(ValueError):validate_manifest(m)

    def test_subject_media_and_clip_leakage_rejected(self):
        a,b=self.sample('a','S1'),self.sample('b','S1','test')
        with self.assertRaisesRegex(ValueError,'LEAKAGE'):validate_manifest(self.manifest([a,b]))
        b['subject_id']='S2';b['media_sha256']=a['media_sha256']
        with self.assertRaisesRegex(ValueError,'LEAKAGE'):validate_manifest(self.manifest([a,b]))
        b['media_sha256']='b'*64;b['group_id']=a['group_id']
        with self.assertRaisesRegex(ValueError,'LEAKAGE'):validate_manifest(self.manifest([a,b]))

    def test_paths_and_frame_index_are_local_and_fixed(self):
        for update in [dict(path='../person.jpg'),dict(path='https://remote/face'),dict(frame_index=-1)]:
            s=dict(self.sample('a','S1'),**update)
            with self.assertRaises(ValueError):validate_manifest(self.manifest([s]))

    def test_threshold_requires_all_attack_instruments_and_minimum(self):
        rows=[dict(attack_type=a,score=.2) for a in ['print','screen','video_replay'] for _ in range(100)]
        self.assertGreater(select_pad_threshold(rows),.2)
        self.assertIsNone(select_pad_threshold(rows[:-1]))
        self.assertIsNone(select_pad_threshold([r for r in rows if r['attack_type']!='screen']))

    def test_apcer_bpcer_missing_classes_and_acquisition_denominators(self):
        rows=[dict(attack_type='bona_fide',score=.2,reason=None),dict(attack_type='bona_fide',score=None,reason='NO_FACE'),dict(attack_type='print',score=.8,reason=None)]
        result=summarize(rows,.6)
        self.assertEqual(result['bpcer']['rate'],1.)
        self.assertEqual(result['by_label']['bona_fide']['acquisition_failure']['rate'],.5)
        self.assertEqual(result['apcer_by_attack']['print']['rate'],1.)
        self.assertIsNone(result['apcer_by_attack']['screen']['rate'])
        self.assertIsNone(result['acer'])


if __name__=='__main__':unittest.main()
