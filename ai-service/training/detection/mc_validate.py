"""Validate images/boxes, resolve EXIF/box issues, group and deduplicate (FT-013, FT-016)."""
import hashlib
import json
import math
from collections import Counter
from pathlib import Path
from PIL import Image
from .grouping import deduplicate, group_records
from .mc_sources_coco_lvis import iou_xywh


def normalize_boxes(raw_boxes, allowed):
    cleaned, fixed, errs = [], 0, []
    for b in raw_boxes:
        cls, coords = b["className"], b["xywh"]
        if cls not in allowed or len(coords) != 4 or not all(math.isfinite(v) for v in coords):
            errs.append("INVALID_CLASS_OR_COORDS")
            continue
        x, y, w, h = coords
        x1, y1, x2, y2 = x - w / 2, y - h / 2, x + w / 2, y + h / 2
        if x1 < -1e-3 or y1 < -1e-3 or x2 > 1 + 1e-3 or y2 > 1 + 1e-3 or w <= 0.005 or h <= 0.005:
            errs.append("BOX_OUT_OF_BOUNDS_OR_TINY")
            continue
        cx1, cy1, cx2, cy2 = max(0.0, x1), max(0.0, y1), min(1.0, x2), min(1.0, y2)
        if (cx1, cy1, cx2, cy2) != (x1, y1, x2, y2):
            fixed += 1
        box = {"className": cls, "xywh": [(cx1 + cx2) / 2, (cy1 + cy2) / 2, cx2 - cx1, cy2 - cy1]}
        if any(p["className"] == cls and iou_xywh(p["xywh"], box["xywh"]) > 0.70 for p in cleaned):
            fixed += 1
            continue
        cleaned.append(box)
    return cleaned, fixed, errs


def validate_row(row, allowed, drop_stems, drop_ids):
    if row.get("status") != "READY" or row["id"] in drop_ids:
        return None, {"id": row["id"], "classification": "EXCLUDED", "reason": row.get("reason", "VISUAL_OR_DOWNLOAD_EXCLUDED")}
    stem = Path(row["path"]).stem
    if stem in drop_stems or row["id"].replace("rf-hh-neg-", "") in drop_stems:
        return None, {"id": row["id"], "classification": "EXCLUDED", "reason": "VISUAL_EXCLUSION_HH"}
    try:
        with Image.open(row["path"]) as im:
            if im.getexif().get(274, 1) != 1:
                return None, {"id": row["id"], "classification": "REVIEW_REQUIRED", "reason": "EXIF_ORIENTATION_NOT_1"}
            if min(im.size) < 32 or im.width * im.height > 16_000_000:
                return None, {"id": row["id"], "classification": "EXCLUDED", "reason": "IMAGE_DIMENSIONS"}
            rgb = im.convert("RGB")
            rgb.load()
            gray = rgb.resize((9, 8)).convert("L")
            px_data = list(gray.get_flattened_data() if hasattr(gray, "get_flattened_data") else gray.getdata())
            pixel = hashlib.sha256(f"{rgb.size}:".encode() + rgb.tobytes()).hexdigest()
            dhash = sum((px_data[y * 9 + x] > px_data[y * 9 + x + 1]) << (y * 8 + x) for y in range(8) for x in range(8))
    except Exception as exc:
        return None, {"id": row["id"], "classification": "EXCLUDED", "reason": type(exc).__name__}
    boxes, fixed, errs = normalize_boxes(row["boxes"], allowed)
    if errs or (not row["negative"] and not boxes):
        return None, {"id": row["id"], "classification": "EXCLUDED", "reason": ",".join(errs) or "NO_VALID_BOXES"}
    if row["negative"] and boxes:
        return None, {"id": row["id"], "classification": "EXCLUDED", "reason": "NEGATIVE_CONTAINS_BOXES"}
    rec = {**row, "boxes": boxes, "pixelSha256": pixel, "dhash": dhash, "boxesFixed": fixed}
    return rec, None


def main(data_dir=Path(".detector-data/multiclass-v1"), rec_dir=Path("docs/ai-object-detection-implementation/recovery")):
    pool = json.loads((data_dir / "downloaded-pool.json").read_text())
    hh_excl = json.loads((rec_dir / "expansion-evidence/hh-visual-exclusions.json").read_text())
    drop_stems = set(hh_excl["hhAirConditionerExcludedStems"]) | set(hh_excl.get("hhBlenderExcludedStems", []))
    vis_path = rec_dir / "expansion-evidence/mc-visual-exclusions.json"
    drop_ids = set(json.loads(vis_path.read_text()).get("excludeIds", [])) if vis_path.exists() else set()
    allowed = {"air_conditioner", "blender", "ceiling_fan", "faucet", "microwave", "power_outlet", "refrigerator", "sink", "toilet", "washing_machine"}
    accepted, issues = [], []
    for row in pool:
        rec, issue = validate_row(row, allowed, drop_stems, drop_ids)
        (accepted.append(rec) if rec else issues.append(issue))
    grouped = group_records(accepted)
    valid, removed, conflicts = deduplicate(grouped)
    seen_dh, dedup_dh = set(), []
    for rec in sorted(valid, key=lambda r: (0 if r["sourceId"] == "coco-lvis-2017" else 1, r["id"])):
        if rec["dhash"] in seen_dh:
            removed.append(dict(rec, reason="EXACT_DHASH_DUPLICATE"))
        else:
            seen_dh.add(rec["dhash"])
            dedup_dh.append(rec)
    valid = dedup_dh
    report = {"totalInput": len(pool), "validatedUnique": len(valid), "duplicatesRemoved": len(removed),
              "duplicateConflicts": len(conflicts), "issuesCount": len(issues),
              "issueBreakdown": dict(Counter(i["reason"] for i in issues)),
              "boxesFixedCount": sum(r.get("boxesFixed", 0) for r in valid),
              "leakageGroups": len({r["leakageGroup"] for r in valid})}
    (data_dir / "validated-pool.json").write_text(json.dumps(valid, indent=2))
    (rec_dir / "expansion-evidence/mc-validation-report.json").write_text(json.dumps(report, indent=2) + "\n")
    (rec_dir / "expansion-evidence/mc-issues-and-duplicates.json").write_text(json.dumps({"issues": issues, "removed": removed, "conflicts": conflicts}, indent=2))
    print(json.dumps(report, indent=2), flush=True)


if __name__ == "__main__":
    main()
