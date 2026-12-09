"""Select COCO + LVIS multi-class positive and hard-negative candidates with co-class completeness."""
import json
from pathlib import Path

LVIS_CLS = {"air_conditioner": "air_conditioner", "blender": "blender", "faucet": "faucet",
            "water_faucet": "faucet", "microwave_oven": "microwave", "wall_socket": "power_outlet",
            "refrigerator": "refrigerator", "sink": "sink", "kitchen_sink": "sink", "toilet": "toilet",
            "automatic_washer": "washing_machine"}
COCO_CLS = {"sink": "sink", "toilet": "toilet", "refrigerator": "refrigerator", "microwave": "microwave"}


def iou_xywh(a, b):
    ax1, ay1, ax2, ay2 = a[0] - a[2] / 2, a[1] - a[3] / 2, a[0] + a[2] / 2, a[1] + a[3] / 2
    bx1, by1, bx2, by2 = b[0] - b[2] / 2, b[1] - b[3] / 2, b[0] + b[2] / 2, b[1] + b[3] / 2
    inter = max(0.0, min(ax2, bx2) - max(ax1, bx1)) * max(0.0, min(ay2, by2) - max(ay1, by1))
    union = a[2] * a[3] + b[2] * b[3] - inter
    return inter / union if union > 0 else 0.0


def merge_boxes(iid, coco_all, lvis_all):
    boxes = [{"className": COCO_CLS[b["cls"]], "xywh": b["xywh"]} for b in coco_all.get(iid, []) if b["cls"] in COCO_CLS]
    rec = lvis_all.get(iid)
    if rec:
        for ann in rec["anns"]:
            cls = LVIS_CLS.get(ann["cls"])
            if not cls or ann["cls"] in rec["not_exh"]:
                continue
            x, y, w, h = ann["bbox"]
            xywh = [(x + w / 2) / rec["w"], (y + h / 2) / rec["h"], w / rec["w"], h / rec["h"]]
            if not any(b["className"] == cls and iou_xywh(b["xywh"], xywh) >= 0.55 for b in boxes):
                boxes.append({"className": cls, "xywh": xywh})
    return [b for b in boxes if min(b["xywh"][2], b["xywh"][3]) >= 0.008 and b["xywh"][2] * b["xywh"][3] >= 0.0005]


def make_record(iid, split, boxes, negative=False, hard=False, tags=None):
    return {"id": f"coco-{iid}", "sourceId": "coco-lvis-2017", "s3Bucket": "images.cocodataset.org",
            "s3Key": f"{split}/{int(iid):012d}.jpg", "lineage": f"coco-{iid}",
            "license": "CC BY 4.0", "boxes": boxes, "negative": negative, "hardNegative": hard, "tags": tags or []}


def select_coco_lvis():
    lvis = json.loads(Path(".detector-data/lvis/lvis_fixgo_subset.json").read_text())
    coco = json.loads(Path(".detector-data/coco/coco_fixgo_subset.json").read_text())
    negs = json.loads(Path(".detector-data/coco/coco_neg_candidates.json").read_text())
    lvis_all = {iid: rec for sp in ("train", "val") for iid, rec in lvis[sp].items()}
    coco_all = {iid: b for sp in ("train2017", "val2017") for iid, b in coco[sp].items()}
    split_of = {iid: ("val2017" if iid in coco["val2017"] or (iid in lvis["val"] and "val2017" in lvis["val"][iid]["coco_url"]) else "train2017") for iid in set(lvis_all) | set(coco_all)}
    chosen, quotas = {}, {"air_conditioner": (260, 0.003), "washing_machine": (65, 0.005), "blender": (270, 0.004),
                          "power_outlet": (300, 0.0035), "faucet": (560, 0.004), "sink": (560, 0.01),
                          "toilet": (440, 0.015), "refrigerator": (420, 0.015), "microwave": (420, 0.01)}
    counts = {k: 0 for k in quotas}
    for cls, (limit, min_a) in quotas.items():
        pool = list(lvis_all.keys()) if cls in ("air_conditioner", "washing_machine", "blender", "power_outlet", "faucet", "sink") else list(coco_all.keys())
        for iid in pool:
            if counts[cls] >= limit:
                break
            if iid in chosen:
                continue
            boxes = merge_boxes(iid, coco_all, lvis_all)
            cboxes = [b for b in boxes if b["className"] == cls]
            if not cboxes or max(b["xywh"][2] * b["xywh"][3] for b in cboxes) < min_a:
                continue
            has_sink = any(b["className"] == "sink" for b in boxes)
            faucet_checked = (iid in lvis_all and "faucet" not in lvis_all[iid]["not_exh"]
                              and ("faucet" in lvis_all[iid]["neg"] or any(b["className"] == "faucet" for b in boxes)))
            if has_sink and not faucet_checked:
                continue
            chosen[iid] = make_record(iid, split_of[iid], boxes)
            for c in {b["className"] for b in boxes}:
                if c in counts:
                    counts[c] += 1
    main_negs = [make_record(n["id"], n["cocoSplit"], [], True, any(t in ("toaster", "hair_drier", "oven") for t in n["tags"]), n["tags"])
                 for n in negs if n["id"] not in lvis_all and n["id"] not in coco_all]
    for r in main_negs[300:420]:
        r["oodCandidate"] = True
    return list(chosen.values()) + main_negs[:420], counts
