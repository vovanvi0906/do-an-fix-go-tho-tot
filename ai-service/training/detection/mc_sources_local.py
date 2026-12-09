"""Select recovered local AIR, OUTLET, and Household Appliances subsets (FT-005, FT-008, FT-009)."""
import json
from pathlib import Path


def select_local():
    rec_dir = Path("docs/ai-object-detection-implementation/recovery/expansion-evidence")
    air = json.loads((rec_dir / "air-recovery-audit.json").read_text())["accepted"]
    outlet = json.loads((rec_dir / "outlet-recovery-audit.json").read_text())["accepted"]
    rows = [{"id": f"rf-air-{r['prefix']}", "sourceId": "roboflow-air-v1", "localPath": r["image"],
             "lineage": f"rf-air-{r['prefix']}", "license": "CC BY 4.0",
             "boxes": [{"className": "air_conditioner", "xywh": list(map(float, ln.split()[1:5]))} for ln in r["boxes"]],
             "negative": False, "hardNegative": False} for r in air]
    rows += [{"id": f"rf-outlet-{r['prefix']}", "sourceId": "roboflow-outlet-v1", "localPath": r["image"],
              "lineage": f"rf-outlet-{r['prefix']}", "license": "CC BY 4.0",
              "boxes": [{"className": "power_outlet", "xywh": list(map(float, ln.split()[1:5]))} for ln in r["boxes"]],
              "negative": False, "hardNegative": False} for r in outlet]
    hh_excl = json.loads((rec_dir / "hh-visual-exclusions.json").read_text())
    drop_stems = set(hh_excl["hhAirConditionerExcludedStems"]) | set(hh_excl.get("hhBlenderExcludedStems", []))
    drop_negs = tuple(hh_excl["hhNegExclusions"])
    hh_root = Path(".detector-data/raw/22c498272131e8d690b06dde99782c389d1a4f8628a0a39bf1beb101f9f98666")
    hh_map, hh_negs = {1: "blender", 11: "air_conditioner"}, 0
    for sp in ("train", "valid", "test"):
        for img in sorted((hh_root / sp / "images").glob("*")):
            if img.stem in drop_stems:
                continue
            lbl = hh_root / sp / "labels" / (img.stem + ".txt")
            lines = [l.strip().split() for l in lbl.read_text().splitlines() if l.strip()] if lbl.exists() else []
            if not lines:
                continue
            cids = {int(p[0]) for p in lines}
            if cids & set(hh_map):
                rows.append({"id": f"rf-hh-{img.stem}", "sourceId": "roboflow-household-v1", "localPath": str(img),
                             "lineage": f"rf-hh-{img.name.split('.rf.')[0]}", "license": "CC BY 4.0",
                             "boxes": [{"className": hh_map[int(p[0])], "xywh": list(map(float, p[1:5]))} for p in lines if int(p[0]) in hh_map],
                             "negative": False, "hardNegative": False})
            elif cids.issubset({4, 7, 12, 14}) and not img.name.startswith(drop_negs) and hh_negs < 100:
                hh_negs += 1
                rows.append({"id": f"rf-hh-neg-{img.stem}", "sourceId": "roboflow-household-v1-neg", "localPath": str(img),
                             "lineage": f"rf-hh-{img.name.split('.rf.')[0]}", "license": "CC BY 4.0",
                             "boxes": [], "negative": True, "hardNegative": True})
    return rows
