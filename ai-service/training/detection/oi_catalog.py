"""Bounded Open Images subset selection from official metadata, not model predictions."""
import csv
from collections import defaultdict
from .records import version

MID = '/m/0130jx'  # Published Open Images Sink class, verified in boxable-class CSV.


def target_boxes(root, mid=MID):
    rows, invalid = defaultdict(list), set()
    for split in ['validation','test']:
        with (root/(split+'-annotations-bbox.csv')).open() as stream:
            for row in csv.DictReader(stream):
                if row['LabelName'] != mid:
                    continue
                key = (split,row['ImageID'])
                if row['Source'] not in ['xclick','activemil'] or any(row[k] != '0' for k in ['IsGroupOf','IsDepiction','IsInside']):
                    invalid.add(key)
                x1,x2,y1,y2 = [float(row[k]) for k in ['XMin','XMax','YMin','YMax']]
                if not 0 <= x1 < x2 <= 1 or not 0 <= y1 < y2 <= 1:
                    invalid.add(key)
                rows[key].append({'className':'sink','xywh':[(x1+x2)/2,(y1+y2)/2,x2-x1,y2-y1]})
    return {k:v for k,v in rows.items() if k not in invalid}, invalid


def negative_ids(root, mid=MID):
    with (root/'validation-annotations-human-imagelabels-boxable.csv').open() as stream:
        return {('validation',r['ImageID']) for r in csv.DictReader(stream)
                if r['LabelName']==mid and r['Confidence']=='0' and r['Source']=='verification'}


def candidate_pool(root):
    boxes, invalid = target_boxes(root)
    negatives = negative_ids(root) - boxes.keys() - invalid
    required = set(boxes) | negatives
    result, excluded = [], []
    for split in ['validation','test']:
        with (root/(split+'-images-with-rotation.csv')).open() as stream:
            for meta in csv.DictReader(stream):
                key=(split,meta['ImageID'])
                if key not in required:
                    continue
                if meta['License']!='https://creativecommons.org/licenses/by/2.0/' or not meta['AuthorProfileURL']:
                    excluded.append({'id':meta['ImageID'],'reason':'LICENSE_OR_CREATOR_UNKNOWN'});continue
                result.append({'id':meta['ImageID'],'sourceSplit':split,'boxes':boxes.get(key,[]),
                               'negative':key in negatives,'lineage':'oi-author-'+version(meta['AuthorProfileURL']),
                               'license':meta['License'],'author':meta['Author'],'landingURL':meta['OriginalLandingURL'],
                               'sourceId':'openimages-v7-sink','annotationReview':'Publisher human annotations; not agent-reviewed-all'})
    return sorted(result,key=lambda r:version(r['id'])), excluded
