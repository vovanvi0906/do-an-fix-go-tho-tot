"""LVIS acquisition and blocklist helpers for Dataset V2 recovery."""
import time
from collections import Counter
from urllib import error
from .holdout_overlap_audit import photo_ids
from .lvis_scan_helper import download_and_validate, fetch_oembed, scan_lvis_candidates
from .oi_fresh_expand_v4 import fresh_v3_blocklists


def locked_v3_blocklists(locked_rows):
    prev, ids, a_urls, a_names = fresh_v3_blocklists()
    prev.extend(locked_rows)
    for r in locked_rows:
        for k in ("id", "imageId"):
            if v := str(r.get(k) or "").removeprefix("coco-"):
                ids.add(v)
        ids.update(photo_ids(r))
        if r.get("authorUrl"):
            a_urls.add(r["authorUrl"])
        if r.get("author"):
            a_names.add(str(r["author"]).strip().lower())
    return prev, ids, a_urls, a_names


def target_v1_resolution_order(v1_manifest, rv2):
    rmap = {r["id"]: r for r in rv2["v1Records"]}
    ac_ids, weak_perm = [], []
    for rec in v1_manifest["records"]:
        ri = rmap[rec["id"]]
        if ri["commercialEligible"] and ri["academicNcEligible"]:
            continue
        cs = {b["className"] for b in rec["boxes"]}
        if "air_conditioner" in cs and "NODERIVS" not in ri["rightsClass"]:
            ac_ids.append(rec["id"])
        elif ri["rightsClass"] == "QUARANTINE_ATTRIBUTION_MISSING_HISTORICAL_PERMISSIVE" and (
            cs & {"power_outlet", "faucet", "sink", "refrigerator"}
        ):
            weak_perm.append(rec["id"])
    return ac_ids + weak_perm


def acquire_lvis_v2_additions(ids, a_urls, a_names, allowed, add_dir, max_calls=35):
    img_boxes, _, lic_idx = scan_lvis_candidates(ids)
    quotas = {"power_outlet": 60, "faucet": 30, "sink": 30, "refrigerator": 30}
    picked, cnt, calls, img_dir = [], Counter(), 0, add_dir / "lvis/images"
    img_dir.mkdir(parents=True, exist_ok=True)
    for iid in sorted(img_boxes):
        if calls >= max_calls:
            break
        bxs = img_boxes[iid]
        if not any(b["className"] in quotas and cnt[b["className"]] < quotas[b["className"]] and b["xywh"][2] * b["xywh"][3] >= 0.008 for b in bxs):
            continue
        meta = lic_idx[iid]
        calls += 1
        try:
            oe = fetch_oembed(meta["flickr_url"])
        except error.HTTPError as e:
            if e.code == 429:
                break
            continue
        except Exception:
            continue
        time.sleep(0.75)
        au, an = oe.get("author_url") or "", (oe.get("author_name") or "").strip().lower()
        if not an or au in a_urls or an in a_names:
            continue
        try:
            rec, _ = download_and_validate(iid, meta, oe, bxs, img_dir, allowed, False)
        except Exception:
            rec = None
        if rec:
            picked.append({**rec, "cohort": "v2_additions", "commercialEligible": True, "academicNcEligible": True,
                           "rightsClass": "COMMERCIAL_AND_ACADEMIC_VERIFIED"})
            ids.update([iid, *photo_ids(meta)])
            a_names.add(an)
            if au:
                a_urls.add(au)
            cnt.update({b["className"] for b in bxs})
    return picked
