"""Select Open Images V7 train/val/test candidates and human-verified negatives."""
import csv
import json
from collections import defaultdict
from pathlib import Path
from .records import version

OI_CLS = {"/m/02pjr4": "blender", "/m/03ldnb": "ceiling_fan", "/m/02jz0l": "faucet",
          "/m/0fx9l": "microwave", "/m/03bbps": "power_outlet", "/m/040b_t": "refrigerator",
          "/m/0130jx": "sink", "/m/09g1w": "toilet", "/m/0174k2": "washing_machine"}


def load_oi_data():
    oi = Path(".detector-data/openimages")
    creators, negs = {}, defaultdict(set)
    for sp, fn in [("train", "train-fixgo-images.csv"), ("validation", "validation-images-with-rotation.csv"), ("test", "test-images-with-rotation.csv")]:
        for r in csv.DictReader((oi / fn).open()):
            if r["License"] == "https://creativecommons.org/licenses/by/2.0/" and r["AuthorProfileURL"]:
                creators[(sp, r["ImageID"])] = (r["AuthorProfileURL"], r["Author"], r["OriginalLandingURL"])
    for sp, fn in [("train", "train-fixgo-imagelabels.csv"), ("validation", "validation-annotations-human-imagelabels-boxable.csv")]:
        for r in csv.DictReader((oi / fn).open()):
            if r["Confidence"] == "0" and r["LabelName"] in OI_CLS:
                negs[(sp, r["ImageID"])].add(OI_CLS[r["LabelName"]])
    boxes, invalid = defaultdict(list), set()
    for sp, fn in [("train", "train-fixgo-bbox.csv"), ("validation", "validation-annotations-bbox.csv"), ("test", "test-annotations-bbox.csv")]:
        for r in csv.DictReader((oi / fn).open()):
            if r["LabelName"] not in OI_CLS:
                continue
            key = (sp, r["ImageID"])
            if r["Source"] not in ("xclick", "activemil") or any(r[k] != "0" for k in ("IsGroupOf", "IsDepiction", "IsInside")):
                invalid.add(key)
            x1, x2, y1, y2 = float(r["XMin"]), float(r["XMax"]), float(r["YMin"]), float(r["YMax"])
            if not (0 <= x1 < x2 <= 1 and 0 <= y1 < y2 <= 1):
                invalid.add(key)
            boxes[key].append({"className": OI_CLS[r["LabelName"]], "xywh": [(x1 + x2) / 2, (y1 + y2) / 2, x2 - x1, y2 - y1]})
    return creators, negs, {k: v for k, v in boxes.items() if k not in invalid}, invalid


def make_oi_row(sp, iid, meta, bxs, neg, exclude_test):
    author_url, author, landing = meta
    return {"id": f"oi-{sp}-{iid}", "imageId": iid, "sourceId": f"openimages-v7-{sp}" + ("-neg" if neg else ""),
            "s3Bucket": "open-images-dataset", "s3Key": f"{sp}/{iid}.jpg", "lineage": f"oi-author-{version(author_url)[:12]}",
            "authorUrl": author_url, "author": author, "landingURL": landing, "license": "CC BY 2.0",
            "boxes": bxs, "negative": neg, "hardNegative": neg, "excludeFromTest": exclude_test}


def select_oi():
    creators, negs, boxes, invalid = load_oi_data()
    old_sink = {r["id"] for r in json.loads(Path("docs/ai-object-detection-implementation/recovery/sink-dataset-manifest.json").read_text())["records"]}
    quotas = {"ceiling_fan": 475, "washing_machine": 400, "blender": 185, "power_outlet": 150, "microwave": 80, "toilet": 60, "refrigerator": 30}
    chosen, counts = {}, {k: 0 for k in quotas}
    for cls, limit in quotas.items():
        for (sp, iid), bxs in boxes.items():
            if counts[cls] >= limit or (sp, iid) in chosen or (sp, iid) not in creators:
                continue
            cb = [b for b in bxs if b["className"] == cls]
            if not cb or max(b["xywh"][2] * b["xywh"][3] for b in cb) < 0.005:
                continue
            if any(b["className"] == "sink" for b in bxs) and not (any(b["className"] == "faucet" for b in bxs) or "faucet" in negs.get((sp, iid), set())):
                continue
            chosen[(sp, iid)] = make_oi_row(sp, iid, creators[(sp, iid)], bxs, False, iid in old_sink)
            for c in {b["className"] for b in bxs}:
                if c in counts:
                    counts[c] += 1
    neg_rows = [make_oi_row(sp, iid, creators[(sp, iid)], [], True, iid in old_sink)
                for (sp, iid), absent in negs.items()
                if sp == "validation" and (sp, iid) not in boxes and (sp, iid) not in invalid and (sp, iid) in creators and len(absent) >= 2][:120]
    return list(chosen.values()) + neg_rows, counts
