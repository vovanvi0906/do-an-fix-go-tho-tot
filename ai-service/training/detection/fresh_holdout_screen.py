"""Unify fresh candidates, enforce cross-cohort/creator-alias quarantine, and render high-res QA sheets."""
import json
from collections import Counter
from pathlib import Path
from PIL import Image, ImageDraw, ImageOps
from .grouping import group_records
from .mc_sheets import draw_tile
from .oi_fresh_expand_v2 import EV, build_blocklists

OUT = Path(".detector-data/fresh-holdout-v2-candidates")


def load_all_fresh():
    cvc = {r["id"]: r for r in json.loads((EV / "commons-visual-curation.json").read_text())["records"]}
    rows = {}
    for r in json.loads((EV / "fresh-inventory-audit.json").read_text())["records"]:
        c_row = cvc.get(r["id"]) or {}
        rows[r["id"]] = {**r, **({k: c_row[k] for k in ("focusClass", "visualPresenceReview") if k in c_row})}
    for name, src in [("openimages-holdout-expansion-v2.json", "oi-exp-v2"),
                      ("openimages-holdout-expansion-v3.json", "oi-exp-v3"),
                      ("openverse-holdout-candidates.json", "openverse")]:
        if (p := EV / name).exists():
            for r in json.loads(p.read_text()).get("records", []):
                rows[r["id"]] = {**r, "candidateCohort": src}
    return list(rows.values())


def audit_clean(prev, ids, a_urls, a_names, fresh):
    shas = {r.get("sha256") for r in prev if r.get("sha256")}
    pshas = {r.get("pixelSha256") for r in prev if r.get("pixelSha256")}
    grouped = group_records([dict(r, cohort="old") for r in prev if r.get("sha256") and r.get("dhash") is not None]
                            + [dict(r, cohort="fresh") for r in fresh if r.get("sha256") and r.get("dhash") is not None])
    old_g = {r["leakageGroup"] for r in grouped if r["cohort"] == "old"}
    clean, quarantined, seen_g = [], [], set()
    for r in (x for x in grouped if x["cohort"] == "fresh"):
        a = (r.get("author") or "").strip().lower()
        pid = r.get("imageId") or ""
        reasons = [k for k, cond in [("inv_overlap", r.get("overlapStatus") == "OVERLAP"),
                                     ("dup_or_near", r["leakageGroup"] in old_g or r["sha256"] in shas or r.get("pixelSha256") in pshas),
                                     ("id_or_author", (pid and pid in ids) or (r.get("authorUrl") or "") in a_urls or (a and a in a_names)),
                                     ("intra_fresh_dup", r["leakageGroup"] in seen_g)] if cond]
        (quarantined if reasons else clean).append({**r, "quarantineReasons": reasons} if reasons else r)
        seen_g.add(r["leakageGroup"])
    return clean, quarantined


def draw_grid_tile(rec, w=720, h=540):
    with Image.open(rec["path"]) as im:
        tile = ImageOps.exif_transpose(im).convert("RGB").resize((w, h))
    dr = ImageDraw.Draw(tile)
    for step in range(1, 10):
        x, y = int(w * step / 10), int(h * step / 10)
        dr.line([(x, 0), (x, h)], fill="#facc15" if step == 5 else "#94a3b8", width=1)
        dr.line([(0, y), (w, y)], fill="#facc15" if step == 5 else "#94a3b8", width=1)
        dr.text((x + 2, 2), f".{step}", fill="#fde047")
        dr.text((2, y + 2), f".{step}", fill="#fde047")
    dr.rectangle([0, h - 22, w, h], fill="#000000")
    dr.text((6, h - 18), f"{rec['id']} | {rec.get('focusClass') or ''} | {(rec.get('title') or '')[:42]}", fill="#f8fafc")
    return tile


def render_sheets(recs, prefix, tile_fn, cols, w, h, sheet_dir):
    per = cols * (3 if cols >= 3 else 2)
    paths = []
    for off in range(0, len(recs), per):
        chunk = recs[off:off + per]
        rows = (len(chunk) + cols - 1) // cols
        canvas = Image.new("RGB", (cols * w, rows * h), "#0f172a")
        for idx, rec in enumerate(chunk):
            canvas.paste(tile_fn(rec), ((idx % cols) * w, (idx // cols) * h))
        p = sheet_dir / f"{prefix}-{off:03d}.jpg"
        canvas.save(p, quality=88)
        paths.append(str(p))
    return paths


def main():
    prev, ids, a_urls, a_names = build_blocklists()
    clean, quarantined = audit_clean(prev, ids, a_urls, a_names, load_all_fresh())
    sheet_dir = OUT / "review-sheets"
    sheet_dir.mkdir(parents=True, exist_ok=True)
    ov = [r for r in clean if r.get("candidateCohort") == "openverse"]
    cvc_vis = [r for r in clean if r.get("visualPresenceReview") == "VISIBLE_CANONICAL_OBJECT_BOX_REVIEW_REQUIRED"]
    oi_pos = [r for r in clean if r.get("boxes") and not r.get("negative")]
    oi_neg = [r for r in clean if r.get("negative") and "commons" not in r.get("sourceId", "")]
    render_sheets(ov, "unboxed-ov", draw_grid_tile, 2, 720, 540, sheet_dir)
    render_sheets(cvc_vis, "unboxed-commons", draw_grid_tile, 2, 720, 540, sheet_dir)
    render_sheets(oi_pos, "oi-pos", lambda r: draw_tile(r, w=540, h=405), 3, 540, 405, sheet_dir)
    render_sheets(oi_neg, "oi-neg", lambda r: draw_tile(r, w=540, h=405), 3, 540, 405, sheet_dir)
    summary = {"cleanTotal": len(clean), "quarantined": len(quarantined),
               "oiPos": len(oi_pos), "oiNeg": len(oi_neg), "commonsVisible": len(cvc_vis), "openverse": len(ov),
               "oiPosByClass": dict(sorted(Counter(c for r in oi_pos for c in {b["className"] for b in r["boxes"]}).items()))}
    (OUT / "unified-fresh-pool.json").write_text(json.dumps({**summary, "cleanRecords": clean, "quarantined": quarantined}, indent=2) + "\n")
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
