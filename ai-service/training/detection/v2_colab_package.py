"""Package isolated V2 Colab GPU ZIPs and generate verified multiclass_v2_train_colab.ipynb."""
import ast, json, shutil, sys, zipfile
from pathlib import Path
from .records import digest, resources
from .v2_export_yolo import OUT_V2, REC, export_v2_yolo, v2_gpu_config

STAGE2_BEST = Path(".detector-data/experiments/fixgo-mc10-stage2-v1/weights/best.pt")
STAGE2_SHA = "c5b8428985c80ff237e2c8ea6140884d6c55a0f17dbb1b2304fc10792434372f"
DET_DIR = Path("ai-service/training/detection")
KIT_MODULES = ("colab_integrity.py", "colab_training.py", "colab_export.py", "operating_metrics.py")

def verify_kit_closure(src_dir: Path, modules: tuple[str, ...]):
    """Ensure every transitive local import of packaged Colab kit modules is included."""
    allowed = sys.stdlib_module_names | {"torch", "ultralytics", "yaml"} | {Path(m).stem for m in modules}
    for mod in modules:
        for n in ast.walk(ast.parse((src_dir / mod).read_text(), filename=mod)):
            if isinstance(n, ast.ImportFrom) and (n.level or (n.module and n.module.split(".")[0] not in allowed)):
                raise ValueError(f"MISSING_KIT_DEPENDENCY:{mod}:{n.module}")
            if isinstance(n, ast.Import) and any(a.name.split(".")[0] not in allowed for a in n.names):
                raise ValueError(f"MISSING_KIT_DEPENDENCY:{mod}:{[a.name for a in n.names]}")


def build_v2_kit(ds_meta, mapping, out_dir=OUT_V2, cfg_dir=REC, src_dir=DET_DIR):
    """Build fixgo-v2-gpu-kit-research.zip with verified Stage-2 checkpoint and Colab runner."""
    assert digest(STAGE2_BEST) == STAGE2_SHA
    verify_kit_closure(src_dir, KIT_MODULES)
    cfg = v2_gpu_config()
    for target in (out_dir / "v2-gpu-train-config.json", cfg_dir / "v2-gpu-train-config.json"):
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(json.dumps(cfg, indent=2) + "\n")
    prov = {"scope": "RESEARCH_ONLY", "strategy": "V2_DATA_RETRAIN_FROM_STAGE2_CHECKPOINT",
            "initialCheckpoint": "stage2-best.pt", "initialSha256": STAGE2_SHA,
            "datasetVersion": ds_meta["version"], "mappingVersion": mapping["version"]}
    kit_zip = out_dir / "fixgo-v2-gpu-kit-research.zip"
    with zipfile.ZipFile(kit_zip, "w", compression=zipfile.ZIP_STORED) as zf:
        for name, body in [("gpu-config.json", cfg), ("provenance.json", prov),
                           ("class-mapping.json", mapping), ("dataset-manifest.json", ds_meta)]:
            zf.writestr(name, json.dumps(body, indent=2, ensure_ascii=False) + "\n")
        zf.write(STAGE2_BEST, "stage2-best.pt")
        for mod in KIT_MODULES:
            zf.write(src_dir / mod, mod)
    return kit_zip, digest(kit_zip)

def write_v2_notebook(data_sha, kit_sha):
    """Clone audited Colab notebook for isolated V2 RESEARCH_ONLY bundles across all cells."""
    nb = json.loads((DET_DIR / "multiclass_train_colab.ipynb").read_text())
    nb["cells"][0]["source"] = [
        "# FixGo: Dataset V2 GPU Training (RESEARCH_ONLY)\n",
        "Audited V2 (`1,643` images: `1,493` pos across 10 classes + `150` negatives, `0` V3/V4 leakage, `0` split leaks). Warm start from verified Stage-2 weights (`freeze=0, epochs=60, patience=20, AdamW lr0=0.0005`). Free Colab T4 GPU + Drive resume.\n",
    ]
    repls = {
        "fixgo-multiclass-colab-v1.zip": "fixgo-multiclass-colab-v2-research.zip",
        "fixgo-stage2-gpu-kit-v1.zip": "fixgo-v2-gpu-kit-research.zip",
        "mc10-gpu-stage2-v1": "mc10-gpu-v2-research",
        "f9b36cd60a4470f99e5b3ce4d14b9fe9578def2a4f6e334fc7b72e9c4f667fc9": kit_sha,
        "a2bc65ca36ba7bf675bd1da2c8e50f455627c4bd45da10d03a0cb2f1f23dda14": data_sha,
    }
    integrity_src = (DET_DIR / "colab_integrity.py").read_text()
    for cell in nb["cells"][1:]:
        txt = "".join(cell["source"])
        if cell["cell_type"] == "code" and txt.startswith('"""Bounded, non-destructive archive import'):
            cell["source"] = integrity_src.splitlines(keepends=True)
            continue
        for old, new in repls.items():
            txt = txt.replace(old, new)
        cell["source"] = txt.splitlines(keepends=True)
    for idx, cell in enumerate(c for c in nb["cells"] if c["cell_type"] == "code"):
        src = "".join(cell["source"])
        assert "v1.zip" not in src and "f9b36c" not in src and "a2bc65" not in src
        ast.parse(src, filename=f"v2-cell-{idx}")
    out_nb = DET_DIR / "multiclass_v2_train_colab.ipynb"
    out_nb.write_text(json.dumps(nb, indent=2, ensure_ascii=False) + "\n")
    return out_nb

def build_all():
    """Export V2 YOLO, package data & GPU kit ZIPs, emit V2 notebook & bundle manifest."""
    yolo_dir, ds_meta, mapping = export_v2_yolo()
    kit_zip, kit_sha = build_v2_kit(ds_meta, mapping)
    resources(Path("."), planned_bytes=450 * 1024**2)
    data_zip = OUT_V2 / "fixgo-multiclass-colab-v2-research.zip"
    with zipfile.ZipFile(data_zip, "w", compression=zipfile.ZIP_STORED) as zf:
        for f in sorted(yolo_dir.rglob("*")):
            if f.is_file():
                zf.write(f, Path("yolo") / f.relative_to(yolo_dir))
        zf.write(OUT_V2 / "v2-gpu-train-config.json", "config/v2-gpu-train-config.json")
    with zipfile.ZipFile(data_zip, "r") as zf:
        assert zf.testzip() is None
        files_cnt = len(zf.namelist())
    data_sha = digest(data_zip)
    meta = {"scope": "RESEARCH_ONLY", "dataZip": str(data_zip), "dataZipBytes": data_zip.stat().st_size,
            "dataZipSha256": data_sha, "dataZipFileCount": files_cnt, "kitZip": str(kit_zip),
            "kitZipBytes": kit_zip.stat().st_size, "kitZipSha256": kit_sha, "notebook": str(write_v2_notebook(data_sha, kit_sha)),
            "config": str(REC / "v2-gpu-train-config.json"), "freeGiB": round(shutil.disk_usage(".").free / 1024**3, 2)}
    (REC / "v2-colab-bundle-manifest.json").write_text(json.dumps(meta, indent=2) + "\n")
    print(json.dumps(meta, indent=2))
    return meta

if __name__ == "__main__":
    build_all()
