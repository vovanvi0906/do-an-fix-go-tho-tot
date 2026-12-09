"""Run FT-024 30-image 10-class overfit sanity diagnostic and FT-030 pre-train check."""
import json
import shutil
from pathlib import Path
from PIL import Image
from ultralytics import YOLO
from .records import digest
from .train_run import validate_training


def run_overfit_diag(data_dir=Path(".detector-data/multiclass-v1"), rec_dir=Path("docs/ai-object-detection-implementation/recovery")):
    diag = Path(".detector-data/experiments/diag-mc10-overfit")
    if diag.exists():
        shutil.rmtree(diag)
    manifest = json.loads((rec_dir / "multiclass-dataset-manifest.json").read_text())
    picked = {}
    for cls in manifest["classes"]:
        for r in manifest["records"]:
            if r["split"] == "train" and any(b["className"] == cls for b in r["boxes"]) and r["id"] not in picked:
                picked[r["id"]] = r
                if sum(1 for x in picked.values() if any(b["className"] == cls for b in x["boxes"])) >= 3:
                    break
    sub_dir = data_dir / "diag-overfit-yolo"
    if sub_dir.exists():
        shutil.rmtree(sub_dir)
    for sp in ("train", "val"):
        (sub_dir / "images" / sp).mkdir(parents=True, exist_ok=True)
        (sub_dir / "labels" / sp).mkdir(parents=True, exist_ok=True)
        for r in picked.values():
            src = next((data_dir / "yolo/images/train").glob(f"{r['sha256']}.*"))
            lbl = data_dir / "yolo/labels/train" / f"{r['sha256']}.txt"
            shutil.copy2(src, sub_dir / "images" / sp / src.name)
            shutil.copy2(lbl, sub_dir / "labels" / sp / lbl.name)
    (sub_dir / "data.yaml").write_text(f"path: {sub_dir.resolve()}\ntrain: images/train\nval: images/val\nnames:\n" + "".join(f"  {i}: {c}\n" for i, c in enumerate(manifest["classes"])))
    m = YOLO("ai-service/weights/yolov8n.pt")
    res = m.train(data=str(sub_dir / "data.yaml"), project=str(diag.parent), name=diag.name, exist_ok=True,
                  epochs=15, imgsz=320, batch=8, device="cpu", workers=0, seed=42, deterministic=True,
                  freeze=10, optimizer="AdamW", lr0=0.005, warmup_epochs=1.0, warmup_bias_lr=0.005, mosaic=0.0, plots=False)
    out = {"subsetImages": len(picked), "epochs": 15, "imgsz": 320, "freeze": 10,
           "precision": float(res.box.mp), "recall": float(res.box.mr), "mAP50": float(res.box.map50), "mAP5095": float(res.box.map)}
    (rec_dir / "mc-overfit-diagnostic.json").write_text(json.dumps(out, indent=2) + "\n")
    print(json.dumps(out, indent=2))


def verify_pretrain(data_dir=Path(".detector-data/multiclass-v1"), rec_dir=Path("docs/ai-object-detection-implementation/recovery")):
    manifest = json.loads((rec_dir / "multiclass-dataset-manifest.json").read_text())
    quality = json.loads((rec_dir / "multiclass-quality.json").read_text())
    ontology = json.loads((rec_dir / "multiclass-ontology.json").read_text())
    cfg = json.loads((rec_dir / "mc-train-config.json").read_text())
    cpu_cfg = {**cfg, "device": "cpu", "epochs": 4, "batch": 16}
    weights = validate_training(manifest, quality, data_dir / "yolo", ontology, cpu_cfg)
    pre = {"status": "PASS", "datasetVersion": manifest["version"], "ontologyVersion": ontology["version"],
           "weights": str(weights), "weightsSha256": digest(weights), "classes": len(manifest["classes"])}
    (rec_dir / "mc-pretrain-verification.json").write_text(json.dumps(pre, indent=2) + "\n")
    print(json.dumps(pre, indent=2))


if __name__ == "__main__":
    verify_pretrain()
    run_overfit_diag()
