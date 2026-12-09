"""Load Phase D batch decisions and reconcile splits/geometry without altering B001..B030."""
import json
from collections import defaultdict
from pathlib import Path
from .records import digest
from .v2_acceptance import disposition

ROOT = Path(".detector-data/v2-recovery-20261206")
CLASSES = ["air_conditioner", "blender", "ceiling_fan", "faucet", "microwave",
           "power_outlet", "refrigerator", "sink", "toilet", "washing_machine"]


def clamp_box(box):
    """Clamp negligible float rounding artifacts (-1e-4..1+1e-4) into [0.0, 1.0]."""
    assert box["className"] in CLASSES, f"BAD_CLASS:{box}"
    x, y, w, h = box["xywh"]
    x1, y1, x2, y2 = x - w / 2, y - h / 2, x + w / 2, y + h / 2
    assert -1e-4 <= x1 < x2 <= 1 + 1e-4 and -1e-4 <= y1 < y2 <= 1 + 1e-4, f"BBOX:{box}"
    x1, y1, x2, y2 = max(0.0, x1), max(0.0, y1), min(1.0, x2), min(1.0, y2)
    cx, cy = round((x1 + x2) / 2, 6), round((y1 + y2) / 2, 6)
    bw, bh = round(x2 - x1, 6), round(y2 - y1, 6)
    while cx - bw / 2 < 0.0 or cx + bw / 2 > 1.0:
        bw = round(bw - 1e-6, 6)
    while cy - bh / 2 < 0.0 or cy + bh / 2 > 1.0:
        bh = round(bh - 1e-6, 6)
    return {"className": box["className"], "xywh": [cx, cy, bw, bh]}


def load_phase_d(mr=ROOT / "mass-review"):
    """Load audited B031..B045 batch decisions cleanly."""
    added, reviews = [], {}
    for bdir in sorted(mr.glob("B03*")) + sorted(mr.glob("B04*")):
        if bdir.name == "B030" or not (bdir / "decisions.json").exists():
            continue
        recs = json.loads((bdir / "input.json").read_text())["records"]
        decs = json.loads((bdir / "decisions.json").read_text())
        assert len(recs) == len(decs), f"LEN_MISMATCH:{bdir.name}"
        for d in decs:
            r = dict(recs[d["index"]])
            dec, neg = d["decision"], bool(d.get("negative", False))
            boxes = [clamp_box(b) for b in d.get("boxes", [])] if dec == "APPROVED" else r.get("boxes", [])
            r.update(boxes=boxes, negative=neg, hardNegative=neg, batchId=bdir.name,
                     knownAnnotationIssueUnresolved=(dec != "APPROVED"),
                     reviewStatus="APPROVED_ALL_CLASSES" if dec == "APPROVED" else "EXCLUDED")
            added.append(r)
            reviews[r["id"]] = {"id": r["id"], "decision": dec, "boxes": boxes, "negative": neg,
                                "allTargetClassesReviewed": dec == "APPROVED"}
    return added, reviews


def reconcile_phase_d(rows, base_ids, reviews):
    """Apply acceptance disposition globally and align Phase D component splits."""
    v2_grp = defaultdict(set)
    for r in rows:
        if r["id"] in base_ids and r.get("acceptanceStatus") in ("APPROVED", "REVIEW_REQUIRED"):
            v2_grp[r["leakageGroup"]].add(r["split"])
    pd_grp = {}
    for r in rows:
        if r["acceptanceStatus"] == "APPROVED":
            r["boxes"] = [clamp_box(b) for b in r["boxes"]]
            continue
        if r["id"] not in base_ids:
            rev = reviews[r["id"]]
            if rev["decision"] == "APPROVED":
                lg = r["leakageGroup"]
                r["split"] = ("train" if len(v2_grp[lg]) > 1 else next(iter(v2_grp[lg]))) if lg in v2_grp else pd_grp.setdefault(lg, r.get("split") or "train")
            r["acceptanceStatus"], r["acceptanceReason"] = disposition(r, rev)
            if r["acceptanceStatus"] == "APPROVED":
                r["boxes"], r["negative"] = rev["boxes"], rev["negative"]
    return rows


def audit_approved(approved):
    """Verify file existence, SHA-256 disk match, dedup, and YOLO label validity."""
    shas, px_shas, dh_list, near = {}, {}, [], []
    for r in approved:
        assert r.get("path") and Path(r["path"]).is_file() and digest(r["path"]) == r["sha256"], f"FILE:{r['id']}"
        assert r["sha256"] not in shas and r["pixelSha256"] not in px_shas, f"DUP:{r['id']}"
        shas[r["sha256"]] = px_shas[r["pixelSha256"]] = r["id"]
        dh = int(r["dhash"], 16) if isinstance(r.get("dhash"), str) else r.get("dhash")
        near.extend((r["id"], pid, (dh ^ pdh).bit_count()) for pid, pdh in dh_list if (dh ^ pdh).bit_count() <= 4)
        dh_list.append((r["id"], dh))
        assert (not r["boxes"]) if r["negative"] else len(r["boxes"]) >= 1, f"BOX_NEG:{r['id']}"
        r["boxes"] = [clamp_box(b) for b in r["boxes"]]
    return near
