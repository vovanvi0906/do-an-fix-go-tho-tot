"""Pre-split visual exclusions; preserve publisher labels without guessing corrections."""
import hashlib
from PIL import Image
from .grouping import group_records, deduplicate

POSITIVE_EXCLUSIONS = {20,29,33,50,76,88,101,103,117,122,128,129}
NEGATIVE_EXCLUSIONS = {0,8,10,16,17,22,23,36,43,44,48,64,67,68,70,71,74,76}


def review_records(downloads):
    accepted, excluded = [], []
    counters = {True:0, False:0}
    for row in downloads:
        negative = row['negative']
        index = counters[negative]
        counters[negative] += 1
        if index in (NEGATIVE_EXCLUSIONS if negative else POSITIVE_EXCLUSIONS):
            excluded.append(dict(row, reviewIndex=index, decision='EXCLUDED', reason=(
                'Target visible or absence uncertain' if negative else 'Ambiguous class/extent or depiction')))
            continue
        with Image.open(row['path']) as image:
            rgb = image.convert('RGB'); rgb.load()
            pixel = hashlib.sha256(f'{rgb.size}:'.encode()+rgb.tobytes()).hexdigest()
            gray = list(rgb.resize((9,8)).convert('L').getdata())
            dhash = sum((gray[y*9+x]>gray[y*9+x+1]) << (y*8+x) for y in range(8) for x in range(8))
        accepted.append(dict(row, pixelSha256=pixel, dhash=dhash,
                             annotationReview='Publisher human labels plus agent thumbnail screen; no box corrections'))
    grouped = group_records(accepted)
    valid, duplicates, conflicts = deduplicate(grouped)
    return valid, excluded, duplicates, conflicts
