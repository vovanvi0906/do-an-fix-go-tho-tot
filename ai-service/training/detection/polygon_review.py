"""Recover mixed polygon annotations into review-only box proposals; raw stays immutable."""
import json
import math
from pathlib import Path
from .records import write_json
from .recovery_sheets import sheet


def proposal(text):
    boxes=[]
    for line in text.splitlines():
        fields=line.split()
        if not fields or fields[0]!='0':raise ValueError('SOURCE_CLASS_MAPPING_REQUIRES_REVIEW')
        coords=list(map(float,fields[1:]))
        if len(coords)<6 or len(coords)%2 or not all(math.isfinite(v) and 0<=v<=1 for v in coords):
            raise ValueError('NOT_VALID_NORMALIZED_POLYGON')
        xs,ys=coords[::2],coords[1::2]
        x1,x2,y1,y2=min(xs),max(xs),min(ys),max(ys)
        if x2<=x1 or y2<=y1:
            raise ValueError('DEGENERATE_POLYGON')
        boxes.append({'className':'power_outlet','xywh':[(x1+x2)/2,(y1+y2)/2,x2-x1,y2-y1]})
    return boxes


def main():
    root=Path('docs/ai-object-detection-implementation/recovery')
    rows=json.loads((root/'legacy-review-resolutions.json').read_text())
    for row in rows:
        if row['existingLabelText']:
            row['boxes']=proposal(row['existingLabelText'])
            row['reason']='YOLO polygon in detection export; class 0 power_outlet; original polygon envelope shown'
            row['proposedCorrection']='Convert valid polygon to tight bbox in separate proposal; source completeness still unapproved'
            row['decision']='BOX_PROPOSED_NOT_IN_MAIN'
        else:
            row['reason']='AC visible but source label EMPTY; excluded, never negative'
        row['annotationDecision']='RAW_UNCHANGED'
    write_json(root/'legacy-review-final.json',rows)
    sheet(rows,root/'evidence/legacy-review-final.jpg')
    print(json.dumps({'images':len(rows),'polygonProposals':sum(bool(r['boxes']) for r in rows),'excludedEmptyLabels':sum(not r['boxes'] for r in rows)}))


if __name__=='__main__':main()
