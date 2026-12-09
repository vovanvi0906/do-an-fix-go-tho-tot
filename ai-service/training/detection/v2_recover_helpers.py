"""Helpers for Dataset V2 recovery: Flickr attribution resolution & OI train hard negatives."""
import csv, json, time
from pathlib import Path
from urllib import error
from .holdout_overlap_audit import photo_ids
from .lvis_scan_helper import download_and_validate, fetch_oembed
from .mc_sources_coco_lvis import LVIS_CLS
from .oi_train_stream import TARGET_MIDS

HARD_NEG_MIDS = {"/m/03jbxj": "light_switch", "/m/029bxz": "oven", "/m/02wv84t": "gas_stove",
                 "/m/03s_tn": "kettle", "/m/02f9f_": "shower", "/m/063rgb": "mixer", "/m/0ky7b": "dishwasher"}
POS_MAP = {"/m/0130jx": "sink", "/m/02jz0l": "faucet", "/m/09g1w": "toilet", "/m/040b_t": "refrigerator",
           "/m/0174k2": "washing_machine", "/m/0fx9l": "microwave", "/m/03ldnb": "ceiling_fan",
           "/m/02pjr4": "blender", "/m/03bbps": "power_outlet"}
BAD_V2_HARD_NEG_IDS = {"oi-train-0058083847c4e459", "oi-train-02190356122b23ca", "oi-train-02d133f13c7c769c",
    "oi-train-0340464c597f3645", "oi-train-03c440bd813f8b26", "oi-train-03c905200a382d8e", "oi-train-0501a37526bff033",
    "oi-train-0505b192df9c0f40", "oi-train-05e3e401499d0247", "oi-train-05f89bfa23c2a71e", "oi-train-06b48b2d7acd6259",
    "oi-train-06bb52a7df77556d", "oi-train-0929cd46f472fa8c", "oi-train-0bcbb7362e9f74a4", "oi-train-0d6f89c71ee07db6",
    "oi-train-104cd379d6072e02", "oi-train-110059ed442fb0f2", "oi-train-2bde50bea949aa98", "oi-train-2c3ab98f82a71956",
    "oi-train-37432c83ced0e3d2", "oi-train-5a91cfbbcde84273"}


def resolve_v1_flickr_rights(v1_manifest, rv2, lic_idx, target_ids, max_calls=170):
    rmap = {r["id"]: r for r in rv2["v1Records"]}
    rec_map = {r["id"]: r for r in v1_manifest["records"]}
    resolved, calls, stop = 0, 0, None
    for rid in target_ids:
        if calls >= max_calls or stop:
            break
        ri, rec = rmap.get(rid), rec_map.get(rid)
        if not ri or not rec or ri["commercialEligible"] and ri["academicNcEligible"]:
            continue
        meta = lic_idx.get(rid.removeprefix("coco-"))
        if not meta or meta.get("license") in (3, 6):
            continue
        calls += 1
        try:
            oe = fetch_oembed(meta["flickr_url"])
        except error.HTTPError as e:
            if e.code == 429:
                stop = "FLICKR_HTTP_429_STOPPED"
                break
            continue
        except Exception:
            continue
        time.sleep(0.75)
        an = (oe.get("author_name") or "").strip()
        if not an:
            continue
        lic = meta["license"]
        ri["creatorAttributed"] = True
        ri["author"] = an
        ri["authorUrl"] = oe.get("author_url") or ""
        ri["landingURL"] = oe.get("web_page") or meta["flickr_url"]
        ri["commercialEligible"] = lic in (4, 5, 7, 8)
        ri["academicNcEligible"] = lic in (1, 2, 4, 5, 7, 8)
        ri["rightsClass"] = "COMMERCIAL_AND_ACADEMIC_VERIFIED" if lic in (4, 5, 7, 8) else "ACADEMIC_NONCOMMERCIAL_ATTRIBUTION_VERIFIED"
        resolved += 1
    return {"attempted": calls, "resolved": resolved, "stopReason": stop}


def select_oi_train_additions(ids, a_urls, a_names):
    root = Path(".detector-data/openimages")
    with (root / "train-fixgo-images.csv").open() as f:
        meta = {r["ImageID"]: r for r in csv.DictReader(f) if "creativecommons.org/licenses/by/2.0" in r.get("License", "").lower()}
    by_img = {}
    with (root / "train-fixgo-bbox.csv").open() as f:
        for r in csv.DictReader(f):
            if r["IsDepiction"] != "1" and r["IsGroupOf"] != "1":
                by_img.setdefault(r["ImageID"], []).append(r)
    pos_rows, neg_rows, p_cnt, n_cnt = [], [], {}, {}
    pos_lim = {"power_outlet": 9, "washing_machine": 20, "blender": 5, "ceiling_fan": 2, "faucet": 25, "refrigerator": 25, "sink": 25}
    for iid in sorted(by_img):
        im = meta.get(iid)
        if not im or iid in ids:
            continue
        an, au = im.get("Author", "").strip().lower(), im.get("AuthorProfileURL", "")
        if not an or an in a_names or au in a_urls:
            continue
        mids = {r["LabelName"] for r in by_img[iid]}
        pos_mids = mids & set(POS_MAP)
        if pos_mids:
            cls0 = POS_MAP[sorted(pos_mids)[0]]
            if not any(p_cnt.get(POS_MAP[m], 0) < pos_lim.get(POS_MAP[m], 0) for m in pos_mids):
                continue
            bxs = [{"className": POS_MAP[r["LabelName"]], "xywh": [(float(r["XMin"]) + float(r["XMax"])) / 2, (float(r["YMin"]) + float(r["YMax"])) / 2, float(r["XMax"]) - float(r["XMin"]), float(r["YMax"]) - float(r["YMin"])]} for r in by_img[iid] if r["LabelName"] in POS_MAP]
            pos_rows.append((iid, im, bxs, False, cls0))
            for m in pos_mids:
                p_cnt[POS_MAP[m]] = p_cnt.get(POS_MAP[m], 0) + 1
        elif (hn := sorted(mids & set(HARD_NEG_MIDS))) and f"oi-train-{iid}" not in BAD_V2_HARD_NEG_IDS:
            tag = HARD_NEG_MIDS[hn[0]]
            if n_cnt.get(tag, 0) < 12:
                neg_rows.append((iid, im, [], True, tag))
                n_cnt[tag] = n_cnt.get(tag, 0) + 1
        else:
            continue
        ids.add(iid); a_names.add(an)
        if au: a_urls.add(au)
    return pos_rows, neg_rows
