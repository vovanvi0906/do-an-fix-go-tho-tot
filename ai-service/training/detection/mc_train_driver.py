"""Official FT-030/FT-031 CLI driver executing train_run.train with verified multiclass artifacts."""
import argparse
import json
from pathlib import Path
from .records import digest, write_json
from .train_run import train


def build_config(rec_dir, args):
    base = json.loads((rec_dir / "mc-train-config.json").read_text())
    weights = Path(args.weights or base["pretrainedPath"]).resolve()
    return {**base, "device": "cpu", "cpuThreads": args.threads, "epochs": args.epochs,
            "batch": args.batch, "workers": args.workers, "patience": args.patience,
            "freeze": args.freeze, "lr0": args.lr0, "warmup_epochs": args.warmup,
            "warmup_bias_lr": args.lr0, "mosaic": args.mosaic, "amp": False,
            "pretrainedPath": str(weights), "pretrainedSha256": digest(weights)}


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--name", required=True)
    p.add_argument("--epochs", type=int, default=1)
    p.add_argument("--batch", type=int, default=16)
    p.add_argument("--freeze", type=int, default=10)
    p.add_argument("--lr0", type=float, default=0.001)
    p.add_argument("--warmup", type=float, default=1.0)
    p.add_argument("--mosaic", type=float, default=0.1)
    p.add_argument("--patience", type=int, default=20)
    p.add_argument("--threads", type=int, default=8)
    p.add_argument("--workers", type=int, default=4)
    p.add_argument("--weights", default=None)
    args = p.parse_args()
    data_dir = Path(".detector-data/multiclass-v1")
    rec_dir = Path("docs/ai-object-detection-implementation/recovery")
    manifest = json.loads((rec_dir / "multiclass-dataset-manifest.json").read_text())
    quality = json.loads((rec_dir / "multiclass-quality.json").read_text())
    ontology = json.loads((rec_dir / "multiclass-ontology.json").read_text())
    out = Path(".detector-data/experiments") / args.name
    res = train(manifest, quality, data_dir / "yolo", ontology, build_config(rec_dir, args), out)
    write_json(rec_dir / f"{args.name}-result.json", res)
    print(json.dumps(res, indent=2))


if __name__ == "__main__":
    main()
