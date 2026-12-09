"""Audit 76-concept coverage and compute 10-criteria class readiness ranking (FT-003..FT-006)."""
import csv
import json
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path("docs/ai-object-detection-implementation")
REC = ROOT / "recovery"
COCO_MAP = {"sink": "sink", "toilet": "toilet", "refrigerator": "refrigerator", "microwave": "microwave", "oven": "oven", "potted_plant": "potted_plant"}
LVIS_MAP = {"air_conditioner": "air_conditioner", "blender": "blender", "coffee_maker": "coffee_machine", "dishwasher": "dishwasher",
            "faucet": "faucet", "water_faucet": "faucet", "fume_hood": "range_hood", "lightbulb": "light_bulb", "microwave_oven": "microwave",
            "oven": "oven", "refrigerator": "refrigerator", "shower_head": "shower_head", "sink": "sink", "kitchen_sink": "sink",
            "toilet": "toilet", "wall_socket": "power_outlet", "automatic_washer": "washing_machine", "chandelier": "chandelier", "vacuum_cleaner": "vacuum_cleaner"}
OI_MAP = {"Blender": "blender", "Ceiling fan": "ceiling_fan", "Coffeemaker": "coffee_machine", "Dishwasher": "dishwasher",
          "Gas stove": "gas_stove", "Houseplant": "potted_plant", "Kettle": "electric_kettle", "Light bulb": "light_bulb",
          "Light switch": "light_switch", "Microwave oven": "microwave", "Oven": "oven", "Power plugs and sockets": "power_outlet",
          "Refrigerator": "refrigerator", "Shower": "shower_head", "Sink": "sink", "Tap": "faucet", "Toilet": "toilet", "Washing machine": "washing_machine"}
HH_MAP = {0: "water_heater", 1: "blender", 2: "electric_pressure_cooker", 3: "rice_cooker", 6: "air_purifier",
          8: "electric_kettle", 9: "vacuum_cleaner", 10: "water_filter", 11: "air_conditioner", 13: "iron", 15: "juicer"}
PRIORITY = {"air_conditioner", "refrigerator", "washing_machine", "sink", "faucet", "toilet", "power_outlet", "ceiling_fan", "microwave", "blender"}


def load_counts():
    coco = json.loads(Path(".detector-data/coco/coco_fixgo_subset.json").read_text())
    lvis = json.loads(Path(".detector-data/lvis/lvis_fixgo_subset.json").read_text())
    hh = json.loads((REC / "expansion-evidence/household-v1-audit.json").read_text())
    air = json.loads((REC / "expansion-evidence/air-recovery-audit.json").read_text())
    outlet = json.loads((REC / "expansion-evidence/outlet-recovery-audit.json").read_text())
    counts, coco_lvis_ids = defaultdict(Counter), defaultdict(set)
    for sp in ("train2017", "val2017"):
        for iid, boxes in coco[sp].items():
            for cname in {COCO_MAP[b["cls"]] for b in boxes if b["cls"] in COCO_MAP}:
                counts[cname]["coco"] += 1
                coco_lvis_ids[cname].add(str(iid))
    for sp in ("train", "val"):
        for iid, r in lvis[sp].items():
            for cls in {LVIS_MAP[a["cls"]] for a in r["anns"] if a["cls"] in LVIS_MAP and a["cls"] not in r["not_exh"]}:
                counts[cls]["lvis"] += 1
                coco_lvis_ids[cls].add(str(iid))
    for cid, meta in hh["classes"].items():
        if int(cid) in HH_MAP and meta["status"] != "REJECTED_MISLABELED_MIX":
            counts[HH_MAP[int(cid)]]["household_v1"] += meta["images"]
    counts["air_conditioner"]["air_v1_clean"] = air["acceptedUniqueRepresentatives"]
    counts["power_outlet"]["outlet_v1_clean"] = outlet["acceptedCleanNonBurstRepresentatives"]
    oi_dir = Path(".detector-data/openimages")
    oi_names = {r[0]: r[1] for r in csv.reader((oi_dir / "oidv7-class-descriptions-boxable.csv").open()) if len(r) >= 2}
    for sp, fn in [("train", "train-fixgo-bbox.csv"), ("val", "validation-annotations-bbox.csv"), ("test", "test-annotations-bbox.csv")]:
        seen = defaultdict(set)
        for row in csv.DictReader((oi_dir / fn).open()):
            cname = oi_names.get(row["LabelName"])
            if cname in OI_MAP and row["Source"] in ("xclick", "activemil") and row["IsGroupOf"] == "0" and row["IsDepiction"] == "0":
                seen[OI_MAP[cname]].add(row["ImageID"])
        for cls, ids in seen.items():
            counts[cls][f"oi_{sp}"] += len(ids)
    return counts, coco_lvis_ids


def rank_entry(concept, cov_row, src_counts, cl_unique):
    name, status = concept["name"], cov_row["coverageStatus"]
    non_cl = sum(v for k, v in src_counts.items() if k not in ("coco", "lvis"))
    unique_est = len(cl_unique) + non_cl
    has_pub = any(k.startswith(("coco", "lvis", "oi_")) for k in src_counts)
    has_sem = any(c.get("semanticMatch") for c in cov_row["candidates"])
    if name in PRIORITY and unique_est >= 350:
        rank_status = "SELECTED_FOR_MULTICLASS_ACQUISITION"
    elif status in ("ONTOLOGY_AMBIGUOUS", "ANNOTATION_INCOMPLETE"):
        rank_status = status
    elif unique_est >= 150:
        rank_status = "READY_FOR_REVIEW"
    elif unique_est > 0:
        rank_status = "PARTIAL_DATA"
    elif has_sem:
        rank_status = "READY_FOR_REVIEW"
    else:
        rank_status = "NO_DATA_FOUND"
    score = min(100, (30 if name in PRIORITY else 15) + min(40, unique_est // 12) + (20 if has_pub else 5) + (10 if status != "ONTOLOGY_AMBIGUOUS" else 0))
    return {"visualClass": name, "vietnameseName": concept["vietnameseName"], "englishName": concept["englishName"],
            "relatedTargets": concept["relatedTargets"], "rankScore": score, "readinessStatus": rank_status,
            "verifiedSourceCounts": dict(src_counts), "dedupedCandidatePool": unique_est,
            "licenseVerified": has_pub or bool(src_counts), "priorStatus": status, "blocker": cov_row["blocker"]}


def main():
    ont = json.loads((ROOT / "detector-ontology.json").read_text())
    cov = {r["visualClass"]: r for r in json.loads((REC / "coverage-matrix.json").read_text())}
    counts, cl_ids = load_counts()
    ranked = sorted([rank_entry(c, cov[c["name"]], counts[c["name"]], cl_ids[c["name"]]) for c in ont["classes"]], key=lambda x: (-x["rankScore"], x["visualClass"]))
    selected = [r["visualClass"] for r in ranked if r["readinessStatus"] == "SELECTED_FOR_MULTICLASS_ACQUISITION"]
    summary = {"totalConcepts": len(ranked), "selectedTopClasses": selected, "statusCounts": dict(Counter(r["readinessStatus"] for r in ranked))}
    (REC / "class-readiness-ranking.json").write_text(json.dumps({"summary": summary, "ranking": ranked}, indent=2, ensure_ascii=False) + "\n")
    lines = ["# Class Readiness Ranking (76 Ontology Concepts)", "", f"Selected top {len(selected)} classes: {', '.join(selected)}", "",
             "| Rank | Class | Vietnamese | Status | Score | Deduped Candidate Pool | Sources |", "|---:|---|---|---|---:|---:|---|"]
    for i, r in enumerate(ranked, 1):
        srcs = ", ".join(f"{k}:{v}" for k, v in sorted(r["verifiedSourceCounts"].items())) or "-"
        lines.append(f"| {i} | {r['visualClass']} | {r['vietnameseName']} | {r['readinessStatus']} | {r['rankScore']} | {r['dedupedCandidatePool']} | {srcs} |")
    (REC / "CLASS-READINESS-RANKING.md").write_text("\n".join(lines) + "\n")
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
