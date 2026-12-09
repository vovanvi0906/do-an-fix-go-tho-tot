"""Resource-guarded parallel S3 image acquisition for COCO, LVIS, and Open Images (FT-012)."""
import json
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import boto3
from botocore import UNSIGNED
from botocore.config import Config
from PIL import Image
from .mc_sources_coco_lvis import select_coco_lvis
from .mc_sources_oi import select_oi
from .mc_sources_local import select_local
from .records import digest, resources


def fetch_one(row, img_dir, s3):
    if row.get("localPath"):
        p = Path(row["localPath"]).resolve()
        with Image.open(p) as im:
            im.verify()
        return {**row, "path": str(p), "sha256": digest(p), "status": "READY"}
    ext = Path(row["s3Key"]).suffix or ".jpg"
    dest = img_dir / f"{row['id']}{ext}"
    try:
        if not dest.exists():
            resp = s3.get_object(Bucket=row["s3Bucket"], Key=row["s3Key"])
            if resp["ContentLength"] > 5 * 1024**2:
                return {**row, "status": "QUARANTINED", "reason": "IMAGE_SIZE_LIMIT"}
            part = dest.with_suffix(".partial")
            data = resp["Body"].read()
            if len(data) != resp["ContentLength"]:
                return {**row, "status": "QUARANTINED", "reason": "TRUNCATED_DOWNLOAD"}
            part.write_bytes(data)
            part.rename(dest)
        with Image.open(dest) as im:
            if min(im.size) < 32 or im.width * im.height > 16_000_000:
                return {**row, "status": "QUARANTINED", "reason": "IMAGE_DIMENSIONS"}
            im.verify()
        return {**row, "path": str(dest.resolve()), "sha256": digest(dest), "status": "READY"}
    except Exception as exc:
        return {**row, "status": "QUARANTINED", "reason": type(exc).__name__}


def main(out_root=Path(".detector-data/multiclass-v1")):
    out_root.mkdir(parents=True, exist_ok=True)
    img_dir = out_root / "images"
    img_dir.mkdir(exist_ok=True)
    cl_rows, _ = select_coco_lvis()
    oi_rows, _ = select_oi()
    loc_rows = select_local()
    pool = cl_rows + oi_rows + loc_rows
    to_fetch = sum(1 for r in pool if "s3Bucket" in r and not (img_dir / f"{r['id']}.jpg").exists())
    resources(out_root, planned_bytes=to_fetch * 350_000, reserve_bytes=6 * 1024**3)
    s3 = boto3.client("s3", region_name="us-east-1", config=Config(
        signature_version=UNSIGNED, connect_timeout=10, read_timeout=20,
        retries={"max_attempts": 2, "mode": "standard"}, max_pool_connections=12))
    with ThreadPoolExecutor(max_workers=8) as ex:
        results = []
        for idx, res in enumerate(ex.map(lambda r: fetch_one(r, img_dir, s3), pool), 1):
            results.append(res)
            if idx % 500 == 0 or idx == len(pool):
                print(f"[mc_fetch] {idx}/{len(pool)} ready={sum(r['status']=='READY' for r in results)}", flush=True)
    (out_root / "downloaded-pool.json").write_text(json.dumps(results, indent=2))
    ready = sum(r["status"] == "READY" for r in results)
    quar = sum(r["status"] != "READY" for r in results)
    print(json.dumps({"total": len(results), "ready": ready, "quarantined": quar}), flush=True)


if __name__ == "__main__":
    main()
