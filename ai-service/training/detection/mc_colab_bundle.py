"""Build GPU Colab training notebook (FT-026) and approved-only dataset bundle zip (FT-027)."""
import hashlib
import json
import shutil
import zipfile
from pathlib import Path

WEIGHT_SHA = "f59b3d833e2ff32e194b5bb8e08d211dc7c5bdf144b90d2c8412c47ccfc83b36"


def main_config():
    return {"schema": "fixgo.detector.train_config.v1", "model": "yolov8n.pt",
            "pretrainedPath": "ai-service/weights/yolov8n.pt", "pretrainedSha256": WEIGHT_SHA,
            "pretrainedSourceVerified": True, "selectionSplit": "val", "independentTestLocked": True,
            "experimentRoot": ".detector-data/experiments", "imageSize": 640, "batch": 16,
            "epochs": 60, "stage1Epochs": 15, "stage2Epochs": 45, "patience": 20, "seed": 42,
            "device": "0", "cpuThreads": 8, "optimizer": "AdamW", "lr0": 0.001, "stage2Lr0": 0.0005,
            "warmup_epochs": 2.0, "warmup_bias_lr": 0.001, "freeze": 10, "mosaic": 0.2}


def nb_cells(cfg_json, classes):
    # Keep the audited Stage-2 notebook; the old generator opened Test/OOD automatically.
    path = Path(__file__).with_name("multiclass_train_colab.ipynb")
    return json.loads(path.read_text())["cells"]


def build_bundle(data_dir=Path(".detector-data/multiclass-v1"), rec_dir=Path("docs/ai-object-detection-implementation/recovery")):
    cfg = main_config()
    cfg_path = data_dir / "mc-train-config.json"
    cfg_path.write_text(json.dumps(cfg, indent=2) + "\n")
    (rec_dir / "mc-train-config.json").write_text(json.dumps(cfg, indent=2) + "\n")
    classes = json.loads((rec_dir / "multiclass-dataset-manifest.json").read_text())["classes"]
    nb = {"cells": nb_cells(cfg, classes), "metadata": {"kernelspec": {"display_name": "Python 3", "language": "python", "name": "python3"}}, "nbformat": 4, "nbformat_minor": 5}
    nb_path = Path("ai-service/training/detection/multiclass_train_colab.ipynb")
    nb_path.write_text(json.dumps(nb, indent=2, ensure_ascii=False) + "\n")
    zip_path = data_dir / "fixgo-multiclass-colab-v1.zip"
    with zipfile.ZipFile(zip_path, "w", compression=zipfile.ZIP_STORED) as zf:
        for f in sorted((data_dir / "yolo").rglob("*")):
            if f.is_file():
                zf.write(f, Path("yolo") / f.relative_to(data_dir / "yolo"))
        zf.write(cfg_path, "config/mc-train-config.json")
        zf.write(nb_path, "multiclass_train_colab.ipynb")
    with zipfile.ZipFile(zip_path, "r") as zf:
        assert zf.testzip() is None
        names = zf.namelist()
    meta = {"bundlePath": str(zip_path), "sizeBytes": zip_path.stat().st_size, "sha256": hashlib.sha256(zip_path.read_bytes()).hexdigest(),
            "fileCount": len(names), "notebook": str(nb_path), "freeGiB": round(shutil.disk_usage(".").free / 1024**3, 2)}
    (rec_dir / "colab-bundle-manifest.json").write_text(json.dumps(meta, indent=2) + "\n")
    print(json.dumps(meta, indent=2))


if __name__ == "__main__":
    build_bundle()
