"""Adjudicate 50 FT-015 train/eval cases into separate reviewed v2 overlay without mutating v1."""
import json
from collections import Counter
from pathlib import Path
from PIL import Image, ImageDraw

REC = Path("docs/ai-object-detection-implementation/recovery")
EV = REC / "codex-evidence"
V2 = Path(".detector-data/correction-proposals-v2")


def adjudicate_row(case, rec, dmap):
    cid = case["id"]
    base = {"id": cid, "sourceId": rec["sourceId"], "split": rec["split"], "imageSha256": rec["sha256"],
            "evidenceSheet": case.get("evidence") or f".detector-data/correction-proposals-v2/highres-review/hr-cases.jpg"}
    if cid in dmap["keepBoxIndices"]:
        cfg = dmap["keepBoxIndices"][cid]
        kept = [rec["boxes"][i] for i in cfg["indices"]]
        return {**base, "classification": cfg["classification"], "decision": "RETAIN_VERIFIED_SUBSET_BOXES",
                "reason": cfg["reason"], "correctedBoxes": kept, "excluded": False}
    if cid in dmap["correctIds"]:
        return {**base, "classification": "CORRECT_ANNOTATION", "decision": "KEEP_AS_IS",
                "reason": dmap["correctIds"][cid], "correctedBoxes": rec["boxes"], "excluded": False}
    if cid in dmap["incorrectNegativeIds"]:
        return {**base, "classification": "INCORRECT_NEGATIVE", "decision": "EXCLUDED",
                "reason": dmap["incorrectNegativeIds"][cid], "correctedBoxes": None, "excluded": True}
    if cid in dmap["ambiguousExcludeIds"]:
        return {**base, "classification": "AMBIGUOUS", "decision": "EXCLUDED",
                "reason": dmap["ambiguousExcludeIds"][cid], "correctedBoxes": None, "excluded": True}
    return {**base, "classification": "INCORRECT_CLASS", "decision": "EXCLUDED",
            "reason": "Confirmed plug/adapter/switch/USB/PC port outside canonical power_outlet scope",
            "correctedBoxes": None, "excluded": True}


def render_corrected_sheet(repaired_recs, out_path):
    cols, tw, th = 3, 640, 480
    rows = (len(repaired_recs) + cols - 1) // cols
    canvas = Image.new("RGB", (cols * tw, rows * th), "#111827")
    for idx, (rec, boxes) in enumerate(repaired_recs):
        with Image.open(rec["path"]) as im:
            tile = im.convert("RGB").resize((tw, th))
        dr = ImageDraw.Draw(tile)
        for b in boxes:
            x, y, w, h = b["xywh"]
            dr.rectangle([int((x - w / 2) * tw), int((y - h / 2) * th), int((x + w / 2) * tw), int((y + h / 2) * th)], outline="#22c55e", width=4)
        dr.rectangle([0, th - 24, tw, th], fill="#000000")
        dr.text((6, th - 20), f"V2 FIXED ({len(boxes)} box): {rec['id']}", fill="#22c55e")
        canvas.paste(tile, ((idx % cols) * tw, (idx // cols) * th))
    out_path.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(out_path, quality=92)


def main():
    acp = json.loads((EV / "annotation-correction-proposals.json").read_text())
    dmap = json.loads((EV / "ft015-case-decisions-map.json").read_text())
    m = json.loads((REC / "multiclass-dataset-manifest.json").read_text())
    by_id = {r["id"]: r for r in m["records"]}
    results = [adjudicate_row(c, by_id[c["id"]], dmap) for c in acp["visualReview"]["cases"]]
    repaired = [(by_id[r["id"]], r["correctedBoxes"]) for r in results if r["decision"] in ("RETAIN_VERIFIED_SUBSET_BOXES", "KEEP_AS_IS") and not by_id[r["id"]]["negative"]]
    sheet_path = V2 / "highres-review/adjudicated-v2-overlay-boxes.jpg"
    render_corrected_sheet(repaired, sheet_path)
    counts = dict(Counter(r["classification"] for r in results))
    decisions = dict(Counter(r["decision"] for r in results))
    report = {"status": "ADJUDICATED_50_CASES_SEPARATE_V2_OVERLAY", "baseDatasetVersion": m["version"],
              "baseBundleModified": False, "totalCases": len(results), "byClassification": counts,
              "byDecision": decisions, "visualSheet": str(sheet_path), "cases": results}
    (EV / "ft015-adjudication-50-cases.json").write_text(json.dumps(report, indent=2) + "\n")
    overlay = {"schema": "fixgo.detector.v2_annotation_overlay.v1", "baseDatasetVersion": m["version"],
               "doesNotModifyV1": True, "repairedAnnotations": {r["id"]: r["correctedBoxes"] for r in results if r["decision"] == "RETAIN_VERIFIED_SUBSET_BOXES"},
               "verifiedCleanIds": [r["id"] for r in results if r["decision"] == "KEEP_AS_IS"],
               "excludedIds": sorted(r["id"] for r in results if r["excluded"])}
    (V2 / "reviewed-v2-annotation-overlay.json").write_text(json.dumps(overlay, indent=2) + "\n")
    print(json.dumps({"total": len(results), "byClassification": counts, "byDecision": decisions}, indent=2))


if __name__ == "__main__":
    main()
