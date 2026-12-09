"""Model-free data quality/rights/range/quota regression checks."""
import io
import tempfile
import unittest
from pathlib import Path
from threading import Event
from unittest.mock import Mock, patch
import requests
from training.detection.annotation_proposals import source_proposals
from training.detection.coco_image_rights import resolve_coco
from training.detection.commons_candidates import file_record
from training.detection.flickr_attribution import resolve_image
from training.detection.fresh_holdout_lock import blockers
from training.detection.s3_range_reader import S3RangeReader


class HoldoutQualityTests(unittest.TestCase):
    def test_missing_cooccurring_sink_produces_proposal(self):
        faucet = {'className': 'faucet', 'xywh': [.5, .3, .1, .1]}
        sink = {'className': 'sink', 'xywh': [.5, .6, .4, .3]}
        row = dict(id='oi-test-id', imageId='id', sourceId='openimages-v7-test',
                   sha256='image', negative=False, boxes=[faucet])
        result = source_proposals([row], {}, {}, {('test', 'id'): [faucet, sink]})
        self.assertEqual(result[0]['proposedBoxes'], [sink])
        self.assertEqual(row['boxes'], [faucet])

    def coco(self):
        return {'images': {'1': {'license': 4, 'flickr_url': 'https://farm.example/x/123_ab.jpg'}},
                'licenses': {'4': {'id': 4, 'name': 'Attribution', 'url': 'https://creativecommons.org/licenses/by/2.0/'}}}

    def test_annotation_license_does_not_replace_image_grant(self):
        result = resolve_coco({'id': 'coco-1', 'license': 'CC BY 4.0'}, self.coco(), {})
        self.assertEqual(result['resolvedLicense']['id'], 4)
        self.assertTrue(result['status'].startswith('QUARANTINE'))

    def test_attribution_does_not_override_license_conflict(self):
        live = {'coco-1': dict(status='PUBLIC_ATTRIBUTION_VERIFIED', photoId='123',
                attribution={'author_name': 'author', 'author_url': 'https://example.org/author', 'license_id': '6'})}
        self.assertEqual(resolve_coco({'id': 'coco-1'}, self.coco(), live)['status'],
                         'QUARANTINE_HISTORICAL_CURRENT_LICENSE_CONFLICT')

    def test_commons_tracking_query_does_not_hide_jpeg_extension(self):
        meta = {name: {'value': value} for name, value in {
            'Artist': '<a>Creator</a>', 'LicenseShortName': 'CC BY-SA 4.0',
            'LicenseUrl': 'https://creativecommons.org/licenses/by-sa/4.0/'}.items()}
        info = dict(url='https://example.org/photo.jpg?tracking=value', sha1='x',
                    descriptionurl='https://example.org/file', extmetadata=meta)
        row = file_record(dict(pageid=1, title='File:test.jpg', imageinfo=[info]), 'blender')
        self.assertEqual(row['author'], 'Creator')
        del meta['LicenseUrl']
        self.assertIsNone(file_record(dict(pageid=1, title='File:test.jpg', imageinfo=[info]), 'blender'))

    def test_flickr_429_stops_followup_requests(self):
        response = Mock(status_code=429, url='https://www.flickr.com/photo.gne?id=1')
        response.__enter__ = Mock(return_value=response)
        response.__exit__ = Mock(return_value=False)
        response.raise_for_status.side_effect = requests.HTTPError(response=response)
        stop = Event()
        row = dict(id='x', imageMetadata={'flickr_url': 'https://example.org/x/123_ab.jpg'})
        with patch('training.detection.flickr_attribution.requests.get', return_value=response) as get:
            resolve_image(row, stop)
            result = resolve_image(row, stop)
        self.assertTrue(stop.is_set())
        self.assertEqual(result['status'], 'DEFERRED_RATE_LIMIT')
        self.assertEqual(get.call_count, 1)

    def test_fresh_negatives_with_boxes_cannot_qualify(self):
        row = dict(id='x', sha256='x', lineage='creator', negative=True,
                   boxes=[{'className': 'sink', 'xywh': [.5, .5, .3, .3]}])
        result = blockers({'records': [row]}, [], ['sink'])
        self.assertIn('NEGATIVE_BOX_CONFLICT', {r['reason'] for r in result})

    def reader(self, data):
        client = Mock()
        client.head_object.return_value = {'ContentLength': len(data)}
        def get(**kwargs):
            left, right = map(int, kwargs['Range'].removeprefix('bytes=').split('-'))
            return {'Body': io.BytesIO(data[left:right+1])}
        client.get_object.side_effect = get
        with patch('training.detection.s3_range_reader.boto3.client', return_value=client):
            return S3RangeReader('public', 'metadata', block_size=4), client

    def test_range_reader_seeks_and_reuses_bounded_cache(self):
        reader, client = self.reader(b'abcdefghij')
        self.assertEqual(reader.read(6), b'abcdef')
        reader.seek(2)
        self.assertEqual(reader.read(4), b'cdef')
        self.assertEqual(client.get_object.call_count, 2)
        reader.seek(-2, 2)
        self.assertEqual(reader.read(), b'ij')

    def test_negative_range_seek_rejected(self):
        reader, _ = self.reader(b'abc')
        with self.assertRaisesRegex(ValueError, 'NEGATIVE_SEEK'):
            reader.seek(-1)


if __name__ == '__main__':
    unittest.main()
