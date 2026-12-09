"""Adjudicate per-image rights separating annotation/image licenses, academic NC, commercial & ND (Phase C)."""
import json
from collections import Counter
from pathlib import Path
from .oi_fresh_expand_v2 import EV, REC, build_blocklists


def classify_v1_row(r, excl_ids):
    st, res = r.get("status"), r.get("resolvedLicense") or {}
    lic_name = str(res.get("name") or res.get("url") or "UNKNOWN")
    is_nd = ("noderivs" in lic_name.lower()) or ("-nd" in lic_name.lower())
    is_nc = ("noncommercial" in lic_name.lower()) or ("-nc" in lic_name.lower())
    base = {"id": r["id"], "sourceId": r.get("sourceId"), "annotationLicense": r.get("declaredLicense"),
            "imageLicense": lic_name, "excludedInV2Overlay": r["id"] in excl_ids,
            "creatorAttributed": bool(r.get("author") or r.get("authorUrl"))}
    if st == "PUBLISHER_PER_IMAGE_CC_BY2_ATTRIBUTION_VERIFIED":
        return {**base, "rightsClass": "COMMERCIAL_AND_ACADEMIC_VERIFIED", "commercialEligible": True, "academicNcEligible": True}
    if st == "PER_IMAGE_LICENSE_AND_ATTRIBUTION_VERIFIED":
        return {**base, "rightsClass": "COMMERCIAL_AND_ACADEMIC_VERIFIED", "commercialEligible": True, "academicNcEligible": True}
    if st == "QUARANTINE_LICENSE_RESTRICTION_SCOPE_REVIEW_REQUIRED":
        cls = "QUARANTINE_NODERIVS_RESTRICTED" if is_nd else "ACADEMIC_NONCOMMERCIAL_ATTRIBUTION_VERIFIED"
        return {**base, "rightsClass": cls, "commercialEligible": False, "academicNcEligible": not is_nd}
    if st == "QUARANTINE_HISTORICAL_CURRENT_LICENSE_CONFLICT":
        return {**base, "rightsClass": st, "commercialEligible": False, "academicNcEligible": False}
    if st == "QUARANTINE_INSUFFICIENT_IMAGE_RIGHTS_EVIDENCE":
        return {**base, "rightsClass": "QUARANTINE_ROBOFLOW_UPSTREAM_RIGHTS_MISSING", "commercialEligible": False, "academicNcEligible": False}
    if is_nd:
        cls = "QUARANTINE_NODERIVS_AND_ATTRIBUTION_MISSING"
    elif is_nc:
        cls = "QUARANTINE_ATTRIBUTION_MISSING_ACADEMIC_OR_COMMERCIAL"
    else:
        cls = "QUARANTINE_ATTRIBUTION_MISSING_HISTORICAL_PERMISSIVE"
    return {**base, "rightsClass": cls, "commercialEligible": False, "academicNcEligible": False}


def classify_fresh_rows(rights, a_names):
    rows = []
    for cohort in ("fresh-oi", "openimages-holdout-expansion", "ood-lookalike-candidates"):
        for r in rights["records"].get(cohort, []):
            alias_hit = (r.get("author") or "").strip().lower() in a_names
            cls = "QUARANTINE_CREATOR_OVERLAP" if alias_hit else "COMMERCIAL_AND_ACADEMIC_VERIFIED"
            rows.append({"id": r["id"], "cohort": cohort, "imageLicense": "CC BY 2.0",
                         "rightsClass": cls, "commercialEligible": not alias_hit, "academicNcEligible": not alias_hit})
    for r in rights["records"].get("fresh-commons", []):
        lic = str(r.get("declaredLicense") or "")
        alias_hit = (r.get("author") or "").strip().lower() in a_names
        ok = (not alias_hit) and ("nc" not in lic.lower()) and ("nd" not in lic.lower()) and (bool(r.get("author")) or "cc0" in lic.lower())
        cls = "QUARANTINE_CREATOR_OVERLAP" if alias_hit else ("COMMERCIAL_AND_ACADEMIC_VERIFIED" if ok else "QUARANTINE_COMMONS_RIGHTS_PENDING")
        rows.append({"id": r["id"], "cohort": "fresh-commons", "imageLicense": lic,
                     "rightsClass": cls, "commercialEligible": ok, "academicNcEligible": ok})
    for name in ("openimages-holdout-expansion-v2.json", "openimages-holdout-expansion-v3.json", "openverse-holdout-candidates.json"):
        p = EV / name
        if not p.exists():
            continue
        for r in json.loads(p.read_text()).get("records", []):
            lic = str(r.get("license") or "CC BY 2.0")
            ok = ("nc" not in lic.lower()) and ("nd" not in lic.lower()) and (bool(r.get("author")) or "cc0" in lic.lower())
            rows.append({"id": r["id"], "cohort": name.removesuffix(".json"), "imageLicense": lic,
                         "rightsClass": "COMMERCIAL_AND_ACADEMIC_VERIFIED" if ok else "QUARANTINE_ATTRIBUTION_OR_LICENSE_REVIEW_REQUIRED",
                         "commercialEligible": ok, "academicNcEligible": ok})
    return rows


def main():
    rights = json.loads((EV / "per-image-rights-audit.json").read_text())
    overlay = json.loads(Path(".detector-data/correction-proposals-v2/reviewed-v2-annotation-overlay.json").read_text())
    excl_ids = set(overlay["excludedIds"])
    _, _, _, a_names = build_blocklists()
    v1_rows = [classify_v1_row(r, excl_ids) for r in rights["records"]["multiclass-v1"]]
    fresh_rows = classify_fresh_rows(rights, a_names)
    summary = {
        "status": "NON_MUTATING_RIGHTS_OVERLAY_V2",
        "datasetModified": False,
        "flickrHttp429Retried": False,
        "multiclassV1Total": len(v1_rows),
        "multiclassV1ByRightsClass": dict(Counter(r["rightsClass"] for r in v1_rows)),
        "multiclassV1ActiveInV2ByRightsClass": dict(Counter(r["rightsClass"] for r in v1_rows if not r["excludedInV2Overlay"])),
        "multiclassV1CommercialEligible": sum(r["commercialEligible"] for r in v1_rows),
        "multiclassV1AcademicNcEligible": sum(r["academicNcEligible"] for r in v1_rows),
        "freshTotal": len(fresh_rows),
        "freshByCohortAndClass": {f"{c}:{k}": n for (c, k), n in sorted(Counter((r["cohort"], r["rightsClass"]) for r in fresh_rows).items())},
        "v1Records": v1_rows,
        "freshRecords": fresh_rows,
    }
    (EV / "rights-adjudication-v2.json").write_text(json.dumps(summary, indent=2) + "\n")
    print(json.dumps({k: v for k, v in summary.items() if k not in ("v1Records", "freshRecords")}, indent=2))


if __name__ == "__main__":
    main()
