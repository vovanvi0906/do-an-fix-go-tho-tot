"""Sync 76-concept coverage-matrix.json & COVERAGE-MATRIX.md from latest audit (FT-003)."""
import json
from collections import Counter
from pathlib import Path

REC = Path("docs/ai-object-detection-implementation/recovery")
MAP_STATUS = {"SELECTED_FOR_MULTICLASS_ACQUISITION": "READY_FOR_TRIAL_TRAINING"}


def main():
    ranking = json.loads((REC / "class-readiness-ranking.json").read_text())["ranking"]
    cov = json.loads((REC / "coverage-matrix.json").read_text())
    by_cls = {r["visualClass"]: r for r in ranking}
    for row in cov:
        rk = by_cls[row["visualClass"]]
        row["coverageStatus"] = MAP_STATUS.get(rk["readinessStatus"], rk["readinessStatus"])
        row["verifiedSourceCounts"] = rk["verifiedSourceCounts"]
        row["dedupedCandidatePool"] = rk["dedupedCandidatePool"]
        row["rankScore"] = rk["rankScore"]
    (REC / "coverage-matrix.json").write_text(json.dumps(cov, indent=2, ensure_ascii=False) + "\n")
    counts = dict(Counter(r["coverageStatus"] for r in cov))
    (REC / "coverage-summary.json").write_text(json.dumps({"total": len(cov), "statusCounts": counts}, indent=2) + "\n")
    lines = ["# 76-Class Coverage Matrix (Updated Multi-Class Expansion)", "", f"Counts: {counts}", "",
             "| Visual Class | Vietnamese | Target Slugs | Status | Pool Est. | Verified Sources | Blocker |",
             "|---|---|---|---|---:|---|---|"]
    for r in cov:
        slugs = ", ".join(t["slug"] for t in r.get("targets", [])) or "-"
        srcs = ", ".join(f"{k}:{v}" for k, v in sorted(r.get("verifiedSourceCounts", {}).items())) or "-"
        lines.append(f"| `{r['visualClass']}` | {r.get('vietnameseName','')} | {slugs} | {r['coverageStatus']} | {r.get('dedupedCandidatePool',0)} | {srcs} | {r.get('blocker') or '-'} |")
    (REC / "COVERAGE-MATRIX.md").write_text("\n".join(lines) + "\n")
    print(json.dumps(counts, indent=2))


if __name__ == "__main__":
    main()
