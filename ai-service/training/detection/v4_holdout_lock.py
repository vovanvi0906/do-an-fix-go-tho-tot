"""Curate visually reviewed V4 batches, verify independence vs V1+V2+V3, and lock Fresh Holdout V4."""
import argparse, json
from collections import Counter
from pathlib import Path
from .fresh_holdout_lock import lock_holdout
from .fresh_inventory import load_references
from .holdout_overlap_audit import photo_ids
from .mc_validate import normalize_boxes
from .records import digest
from .v2_quality_groups import creator_key, recompute_groups

REVIEW_ROOT = Path(".detector-data/fresh-v4-holdout/review")
REC_DIR = Path("docs/ai-object-detection-implementation/recovery")
DEFAULT_OUT = Path(".detector-data/fresh-independent-v4-locked.json")
RIGHTS_OUT = Path(".detector-data/fresh-v4-holdout/v4-per-image-rights-manifest.json")
SUMMARY_OUT = REC_DIR / "codex-evidence/fresh-v4-holdout-summary.json"


def load_approved_v4(review_root: Path, classes: list[str]) -> list[dict]:
    """Load all APPROVED_ALL_CLASSES V4 records with normalized boxes and clean creator lineage."""
    allowed, rows = set(classes), []
    for path in sorted(review_root.glob("V4-B*/decisions.json")):
        payload = json.loads(path.read_text())
        recs = payload if isinstance(payload, list) else payload.get("records", [])
        for row in recs:
            if row.get("reviewStatus") != "APPROVED_ALL_CLASSES":
                continue
            cleaned, _, errs = normalize_boxes(row.get("boxes", []), allowed)
            if errs or row.get("negative") == bool(cleaned) or row.get("modelInferencePerformed"):
                raise ValueError(f"INVALID_V4_RECORD:{row.get('id')}:{errs}")
            item = dict(row, boxes=cleaned, lineage=creator_key(row) or row.get("lineage", ""))
            rows.append(item)
    return rows


def load_all_prior_cohorts(rec_dir: Path) -> tuple[list[dict], set[str]]:
    """Load V1, Dataset V2, and Sealed V3 records + photo IDs for zero-leakage V4 exclusion."""
    prev, old_ids = load_references(rec_dir)
    v2_p = Path(".detector-data/v2-recovery-20261206/v2-final-adjudicated-562fbd3780ac.json")
    v3_p = Path(".detector-data/fresh-independent-v3-locked.json")
    v2_rows = [r for r in json.loads(v2_p.read_text())["records"] if not str(r.get("intendedUse", "")).startswith("V4")]
    v3_rows = json.loads(v3_p.read_text())["records"]
    combined = prev + v2_rows + v3_rows
    for row in combined:
        old_ids.update(photo_ids(row))
    return combined, old_ids


def build_and_lock_v4(review_root=REVIEW_ROOT, output=DEFAULT_OUT, summary_out=SUMMARY_OUT, rights_out=RIGHTS_OUT):
    """Enforce >=50/class, >=50 OOD negatives, 0 overlap vs V1+V2+V3, and lock V4 manifest."""
    classes = json.loads((REC_DIR / "multiclass-dataset-manifest.json").read_text())["classes"]
    rows = load_approved_v4(review_root, classes)
    if sum(1 for r in rows if r["negative"]) < 50:
        raise ValueError("BELOW_50_VERIFIED_OOD_NEGATIVES")
    previous, old_ids = load_all_prior_cohorts(REC_DIR)
    checked = recompute_groups(rows, previous)
    if any(r["protectedV3Overlap"] or r["priorReferenceOverlap"] or (photo_ids(r) & old_ids) for r in checked):
        raise ValueError("CROSS_COHORT_OVERLAP_DETECTED")
    curated = {"records": rows, "modelInferencePerformed": False, "sources": sorted({r["sourceId"] for r in rows})}
    locked = lock_holdout(curated, previous, classes, output)
    if locked.get("status") != "LOCKED":
        raise RuntimeError(f"HOLDOUT_LOCK_FAILED:{locked.get('blockers')}")
    rights = [{k: r.get(k) for k in ("id", "sourceId", "license", "author", "authorUrl", "landingURL", "sha256", "commercialEligible")} | {"imageRights": r["imageRights"]} for r in locked["records"]]
    rights_out.write_text(json.dumps({"schema": "fixgo.detector.v4-rights.v1", "scope": "RESEARCH_ONLY", "version": locked["version"], "count": len(rights), "records": rights}, indent=2) + "\n")
    summary = {
        "schema": "fixgo.detector.fresh-holdout-summary.v2", "scope": "RESEARCH_ONLY",
        "manifestPath": str(output), "manifestSha256": digest(output), "rightsManifest": str(rights_out),
        "version": locked["version"], "status": locked["status"], "modelInferencePerformed": False,
        "totalImages": len(locked["records"]), "positiveImages": sum(not r["negative"] for r in locked["records"]),
        "negativeOodImages": sum(r["negative"] for r in locked["records"]),
        "positiveImagesPerClass": {c: sum(any(b["className"] == c for b in r["boxes"]) for r in locked["records"]) for c in classes},
        "instancesPerClass": {c: sum(b["className"] == c for r in locked["records"] for b in r["boxes"]) for c in classes},
        "licensesBreakdown": dict(Counter(r["license"] for r in locked["records"])),
        "sourcesBreakdown": dict(Counter(r["sourceId"] for r in locked["records"])),
        "overlapWithV1V2V3": 0, "priorReferenceCount": len(previous),
    }
    summary_out.write_text(json.dumps(summary, indent=2) + "\n")
    return summary


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--review-root", type=Path, default=REVIEW_ROOT)
    ap.add_argument("--output", type=Path, default=DEFAULT_OUT)
    a = ap.parse_args()
    print(json.dumps(build_and_lock_v4(a.review_root, a.output), indent=2))
