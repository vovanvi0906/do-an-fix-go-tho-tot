"""Execute global Phase D merge gates and write V2 final manifests + per-image rights."""
import json
from collections import Counter
from pathlib import Path
from .records import version
from .v2_phase_d_merge import CLASSES, ROOT, audit_approved, load_phase_d, reconcile_phase_d
from .v2_quality_groups import recompute_groups, split_conflicts

EV = Path("docs/ai-object-detection-implementation/recovery/codex-evidence")


def build_rights_rows(approved):
    """Build per-image rights manifest entries for all approved V2 records."""
    return [{
        "id": r["id"], "sourceId": r.get("sourceId"), "license": r.get("license"),
        "author": r.get("author"), "authorUrl": r.get("authorUrl"), "landingURL": r.get("landingURL"),
        "imageSha256": r["sha256"], "evidenceStatus": r["imageRights"].get("evidenceStatus"),
        "attributionCaptured": r["imageRights"].get("attributionCaptured"),
        "researchOnlyRestriction": r["imageRights"].get("researchOnlyRestriction"),
        "commercialEligible": r.get("commercialEligible"),
    } for r in approved]


def run_gates():
    """Merge B030 V2 + B031..B045 Phase D decisions, enforce all gates, and emit manifests."""
    base = json.loads((ROOT / "v2-adjudicated-b98c54f53556.json").read_text())["records"]
    v3 = json.loads(Path(".detector-data/fresh-independent-v3-locked.json").read_text())["records"]
    v4 = json.loads((ROOT / "fresh-v4-reserved-candidates.json").read_text())["records"]
    base_ids = {r["id"] for r in base}
    added, reviews = load_phase_d()
    assert not (base_ids & {r["id"] for r in added})
    grouped = recompute_groups([dict(r) for r in base] + added, v3 + v4)
    for r in grouped:
        r["splitConflict"] = False
    reconcile_phase_d(grouped, base_ids, reviews)
    approved = [r for r in grouped if r.get("acceptanceStatus") == "APPROVED"]
    conflicts = split_conflicts(approved)
    assert not conflicts and not any(r.get("protectedV3Overlap") for r in approved)
    near_dups = audit_approved(approved)
    ont = json.loads(Path("docs/ai-object-detection-implementation/recovery/multiclass-ontology.json").read_text())
    rv = version({"records": grouped, "classes": CLASSES})
    acc = {"schema": "fixgo.detector.dataset.v2", "purpose": "RESEARCH_ONLY", "researchOnly": True, "classes": CLASSES,
           "ontologyVersion": ont["version"], "independentTestLocked": True, "records": approved, "reviewManifestVersion": rv}
    acc["version"] = version(acc)
    rights = build_rights_rows(approved)
    rm_p = ROOT / f"v2-final-adjudicated-{rv[:12]}.json"
    am_p = ROOT / f"v2-final-accepted-{acc['version'][:12]}.json"
    rp_p = ROOT / "v2-per-image-rights-manifest.json"
    rm_p.write_text(json.dumps({"version": rv, "purpose": "RESEARCH_ONLY", "records": grouped}, indent=2) + "\n")
    am_p.write_text(json.dumps(acc, indent=2) + "\n")
    rp_p.write_text(json.dumps({"version": acc["version"], "purpose": "RESEARCH_ONLY", "count": len(rights), "records": rights}, indent=2) + "\n")
    summary = write_summary(rm_p, am_p, rp_p, rv, acc["version"], grouped, approved, conflicts, near_dups)
    print(json.dumps(summary, indent=2))
    return summary


def write_summary(rm_p, am_p, rp_p, rv, av, grouped, approved, conflicts, near_dups):
    """Persist machine-readable acceptance and coverage summary evidence."""
    per_cls = {c: sum(1 for r in approved if not r["negative"] and any(b["className"] == c for b in r["boxes"])) for c in CLASSES}
    inst_cls = {c: sum(sum(b["className"] == c for b in r["boxes"]) for r in approved) for c in CLASSES}
    summary = {
        "reviewManifest": str(rm_p), "acceptedManifest": str(am_p), "rightsManifest": str(rp_p),
        "version": rv, "acceptedVersion": av,
        "statusCounts": dict(Counter(r["acceptanceStatus"] for r in grouped)),
        "splitCounts": dict(Counter(r["split"] for r in approved)),
        "approvedPositiveImagesPerClass": per_cls, "approvedInstancesPerClass": inst_cls,
        "approvedNegativeImages": sum(1 for r in approved if r["negative"]),
        "nearDupsDhashLe4": near_dups, "eligibleCrossSplitConflicts": conflicts, "exportAndTrainingReady": True,
    }
    (EV / "v2-final-acceptance-summary.json").write_text(json.dumps(summary, indent=2) + "\n")
    return summary


if __name__ == "__main__":
    run_gates()
