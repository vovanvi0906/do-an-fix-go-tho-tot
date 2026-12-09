"""Stream-filter Open Images V7 train CSVs for FixGo MIDs without saving multi-GB raw files."""
import csv
import json
from pathlib import Path
import requests

TARGET_MIDS = {
    "/m/0130jx": "Sink", "/m/02jz0l": "Tap", "/m/09g1w": "Toilet", "/m/040b_t": "Refrigerator",
    "/m/0174k2": "Washing machine", "/m/0fx9l": "Microwave oven", "/m/029bxz": "Oven",
    "/m/03ldnb": "Ceiling fan", "/m/02x984l": "Mechanical fan", "/m/02pjr4": "Blender",
    "/m/07xyvk": "Coffeemaker", "/m/0ky7b": "Dishwasher", "/m/02wv84t": "Gas stove",
    "/m/03s_tn": "Kettle", "/m/0h8l4fh": "Light bulb", "/m/03jbxj": "Light switch",
    "/m/063rgb": "Mixer", "/m/03bbps": "Power plugs and sockets", "/m/0h8ntjv": "Pressure cooker",
    "/m/03fp41": "Houseplant", "/m/02f9f_": "Shower", "/m/03wvsk": "Hair dryer",
}
URLS = {
    "bbox": "https://storage.googleapis.com/openimages/v6/oidv6-train-annotations-bbox.csv",
    "labels": "https://storage.googleapis.com/openimages/v5/train-annotations-human-imagelabels-boxable.csv",
    "images": "https://storage.googleapis.com/openimages/2018_04/train/train-images-boxable-with-rotation.csv",
}


def stream_filter(url, out_path, predicate, cols=None, fast_split=False, report_mb=250):
    part = out_path.with_suffix(".csv.partial")
    kept, total_bytes, next_mark = 0, 0, report_mb * 1024 * 1024
    with requests.get(url, stream=True, timeout=(15, 60)) as resp:
        resp.raise_for_status()
        lines = resp.iter_lines(chunk_size=1024 * 1024, decode_unicode=True)
        header = next(lines)
        with part.open("w", newline="") as out:
            writer = csv.writer(out)
            h_row = next(csv.reader([header]))
            writer.writerow(h_row[:cols] if cols else h_row)
            for raw in lines:
                total_bytes += len(raw) + 1
                if not raw:
                    continue
                row = raw.split(",") if fast_split else next(csv.reader([raw]))
                if predicate(row):
                    writer.writerow(row[:cols] if cols else row)
                    kept += 1
                if total_bytes >= next_mark:
                    print(f"[{out_path.name}] streamed {total_bytes/1024**2:.0f} MB, kept={kept}", flush=True)
                    next_mark += report_mb * 1024 * 1024
    part.rename(out_path)
    return kept


def main(root=Path(".detector-data/openimages")):
    bbox_out = root / "train-fixgo-bbox.csv"
    lbl_out = root / "train-fixgo-imagelabels.csv"
    img_out = root / "train-fixgo-images.csv"
    if not bbox_out.exists():
        k = stream_filter(URLS["bbox"], bbox_out, lambda r: len(r) >= 13 and r[2] in TARGET_MIDS, cols=13, fast_split=True)
        print("Filtered train bbox rows:", k, flush=True)
    if not lbl_out.exists():
        k = stream_filter(URLS["labels"], lbl_out, lambda r: len(r) >= 4 and r[2] in TARGET_MIDS and r[3] == "0", fast_split=True)
        print("Filtered train negative human labels:", k, flush=True)
    wanted_ids = set()
    with bbox_out.open() as f:
        for row in csv.DictReader(f):
            wanted_ids.add(row["ImageID"])
    neg_ids = []
    with lbl_out.open() as f:
        for row in csv.DictReader(f):
            if row["ImageID"] not in wanted_ids and len(neg_ids) < 3000:
                neg_ids.append(row["ImageID"])
                wanted_ids.add(row["ImageID"])
    if not img_out.exists():
        k = stream_filter(URLS["images"], img_out, lambda r: len(r) >= 6 and r[0] in wanted_ids)
        print("Filtered train image metadata rows:", k, flush=True)
    summary = {"bboxRows": sum(1 for _ in bbox_out.open()) - 1,
               "negRows": sum(1 for _ in lbl_out.open()) - 1,
               "imageRows": sum(1 for _ in img_out.open()) - 1}
    (root / "train-fixgo-summary.json").write_text(json.dumps(summary, indent=2))
    print("DONE:", summary, flush=True)


if __name__ == "__main__":
    main()
