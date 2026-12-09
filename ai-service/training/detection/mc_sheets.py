"""Render labeled visual contact sheets from validated-pool.json for manual QA (FT-014/015/017)."""
import json
import random
from pathlib import Path
from PIL import Image, ImageDraw, ImageOps

COLORS = {"air_conditioner": "#22c55e", "blender": "#f59e0b", "ceiling_fan": "#06b6d4", "faucet": "#3b82f6",
          "microwave": "#ec4899", "power_outlet": "#eab308", "refrigerator": "#8b5cf6", "sink": "#14b8a6",
          "toilet": "#f97316", "washing_machine": "#84cc16"}


def draw_tile(rec, focus_cls=None, w=320, h=220):
    with Image.open(rec["path"]) as im:
        rgb = ImageOps.exif_transpose(im).convert("RGB")
        iw, ih = rgb.size
        tile = rgb.resize((w, h))
    dr = ImageDraw.Draw(tile)
    for b in rec["boxes"]:
        cls = b["className"]
        if focus_cls and cls != focus_cls:
            continue
        x, y, bw, bh = b["xywh"]
        x1, y1, x2, y2 = int((x - bw / 2) * w), int((y - bh / 2) * h), int((x + bw / 2) * w), int((y + bh / 2) * h)
        col = COLORS.get(cls, "#ffffff")
        dr.rectangle([max(0, x1), max(0, y1), min(w - 1, x2), min(h - 1, y2)], outline=col, width=2)
        dr.text((max(2, x1 + 2), max(2, y1 + 2)), f"{cls[:6]} {bw*bh:.2f}", fill=col)
    label = f"{rec['id']} | {rec['sourceId'].replace('openimages-v7-', 'oi-')}"
    dr.rectangle([0, h - 18, w, h], fill="#000000")
    dr.text((4, h - 15), label[:46], fill="#f8fafc")
    return tile


def make_sheet(recs, out_path, cols=6, focus_cls=None):
    if not recs:
        return
    rows = (len(recs) + cols - 1) // cols
    canvas = Image.new("RGB", (cols * 320, rows * 220), "#111827")
    for idx, rec in enumerate(recs):
        canvas.paste(draw_tile(rec, focus_cls=focus_cls), ((idx % cols) * 320, (idx // cols) * 220))
    out_path.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(out_path, quality=88)


def pick(recs, n, seed=42):
    items = list(recs)
    random.Random(seed).shuffle(items)
    return items[:n]


def main():
    pool = json.loads(Path(".detector-data/multiclass-v1/validated-pool.json").read_text())
    out = Path("docs/ai-object-detection-implementation/recovery/expansion-evidence/sheets")
    has_cls = lambda c, src=None: [r for r in pool if any(b["className"] == c for b in r["boxes"]) and (src is None or src in r["sourceId"])]
    specs = [("mc-sheet-ac-lvis.jpg", pick(has_cls("air_conditioner", "coco"), 36), "air_conditioner"),
             ("mc-sheet-ac-rf.jpg", pick(has_cls("air_conditioner", "roboflow"), 24), "air_conditioner"),
             ("mc-sheet-outlet-nonrf.jpg", pick([r for r in has_cls("power_outlet") if "roboflow" not in r["sourceId"]], 36), "power_outlet"),
             ("mc-sheet-washer-oi.jpg", pick(has_cls("washing_machine", "openimages"), 36), "washing_machine"),
             ("mc-sheet-fan-oi.jpg", pick(has_cls("ceiling_fan", "openimages"), 36), "ceiling_fan"),
             ("mc-sheet-blender.jpg", pick(has_cls("blender"), 24), "blender"),
             ("mc-sheet-faucet.jpg", pick(has_cls("faucet"), 24), "faucet"),
             ("mc-sheet-microwave.jpg", pick(has_cls("microwave"), 24), "microwave"),
             ("mc-sheet-fridge.jpg", pick(has_cls("refrigerator"), 24), "refrigerator"),
             ("mc-sheet-sink.jpg", pick(has_cls("sink"), 24), None),
             ("mc-sheet-toilet.jpg", pick(has_cls("toilet"), 24), "toilet"),
             ("mc-sheet-negatives.jpg", pick([r for r in pool if r["negative"] and not r.get("oodCandidate")], 24), None),
             ("mc-sheet-ood.jpg", pick([r for r in pool if r.get("oodCandidate")], 24), None)]
    for name, items, focus in specs:
        make_sheet(items, out / name, focus_cls=focus)
        print(f"{name}: {len(items)} tiles")


if __name__ == "__main__":
    main()
