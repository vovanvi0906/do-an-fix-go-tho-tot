"""Pipeline fixtures prove gates; never substitute for real training/evaluation."""
import io
import json
import sys
import tempfile
import unittest
import zipfile
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from training.detection.annotations import boxes
from training.detection.archive import extract_archive
from training.detection.grouping import deduplicate, group_records
from training.detection.splitting import split_records, assert_disjoint
from training.detection.sources import validate_source
from training.detection.records import resources, version
from training.detection.ontology import build


def record(key, dhash, **extra):
    return {'sha256': key, 'pixelSha256': key, 'dhash': dhash, 'boxes': [],
            'negative': True, 'hardNegative': False, **extra}


class DetectionDataTests(unittest.TestCase):
    def test_missing_labels_not_negative(self):
        with self.assertRaisesRegex(ValueError, 'MISSING_LABEL'):
            boxes(Path('/nonexistent-fixgo-label.txt'), ['a'], {'a': 'air_conditioner'})

    def test_invalid_and_unmapped_boxes(self):
        with tempfile.TemporaryDirectory() as tmp:
            label = Path(tmp)/'label.txt'
            for text in ['0 nan .5 .1 .1', '0 .01 .5 .5 .5', '0 .5 .5 0 .2', '2 .5 .5 .2 .2']:
                label.write_text(text)
                with self.assertRaises(ValueError): boxes(label, ['a'], {'a': 'air_conditioner'})
            label.write_text('0 .5 .5 .2 .3')
            with self.assertRaises(ValueError): boxes(label, ['a'], {})
            self.assertEqual(boxes(label, ['a'], {'a': 'air_conditioner'})[0]['className'], 'air_conditioner')

    def test_empty_labels_are_only_format_valid_not_reviewed(self):
        with tempfile.TemporaryDirectory() as tmp:
            label = Path(tmp)/'empty.txt';label.touch()
            self.assertEqual(boxes(label, [], {}), [])

    def test_zip_traversal_and_symlink(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp);archive = root/'bad.zip'
            with zipfile.ZipFile(archive, 'w') as z: z.writestr('../escape.txt', 'bad')
            with self.assertRaisesRegex(ValueError, 'PATH_TRAVERSAL'): extract_archive(archive, root/'raw')
            with zipfile.ZipFile(archive, 'w') as z:
                info = zipfile.ZipInfo('link');info.external_attr = 0o120777 << 16;z.writestr(info, '/tmp')
            with self.assertRaisesRegex(ValueError, 'UNSAFE_ARCHIVE'): extract_archive(archive, root/'raw')
            self.assertFalse((root/'raw').exists())

    def test_archive_expansion_budget(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp);archive = root/'big.zip'
            with zipfile.ZipFile(archive, 'w') as z: z.writestr('image.jpg', 'x'*20)
            with self.assertRaisesRegex(ValueError, 'ARCHIVE_BUDGET'): extract_archive(archive, root/'raw', max_bytes=10)

    def test_near_duplicates_and_lineage_never_cross_splits(self):
        rows = [record('a', 100), record('b', 101), record('c', (1<<64)-1, lineage='same'), record('d', 5, lineage='same')]
        grouped = group_records(rows)
        self.assertEqual(len({r['leakageGroup'] for r in grouped}), 1)
        split = split_records(grouped)
        self.assertEqual(len({r['split'] for r in split}), 1)
        self.assertEqual(split_records(grouped), split)

    def test_conflicting_duplicate_labels_quarantined(self):
        first = record('a', 1, boxes=[{'className': 'sink', 'xywh': [.5,.5,.2,.2]}])
        second = record('b', 1, pixelSha256='a')
        valid, removed, conflicts = deduplicate([first, second])
        self.assertEqual(valid, []);self.assertEqual(len(conflicts), 2)

    def test_manual_cross_split_rejected(self):
        with self.assertRaisesRegex(ValueError, 'LEAKAGE'):
            assert_disjoint([{'sha256':'x','split':'train'}, {'sha256':'x','split':'test'}])

    def test_source_approval_and_version_gates(self):
        with self.assertRaisesRegex(ValueError, 'SOURCE_APPROVAL'):
            validate_source({'id':'x','approved':False})

    def test_disk_guard(self):
        with self.assertRaisesRegex(ValueError, 'DISK_BUDGET'):
            resources('.', planned_bytes=10**18)

    def test_ontology_uses_input_ids_not_hardcoded_catalog(self):
        snapshot = {'version':'snapshot', 'payload':{'categories':[{'id':'cat','slug':'sua-nuoc'}],
                    'targets':[{'id':'fixture-pump','name':'Máy bơm','slug':'pump','categoryId':'cat'}]}}
        with tempfile.TemporaryDirectory() as tmp:
            result = build(snapshot, Path(tmp))
            self.assertEqual(len(result['classes']), 1)
            self.assertEqual(result['classes'][0]['relatedTargets'][0]['id'], 'fixture-pump')
            self.assertFalse(result['classes'][0]['mappingReviewed'])


if __name__ == '__main__': unittest.main()
