"""Versioned per-image usage labels; annotation grants never substitute photo rights."""
import json
from pathlib import Path
from .records import digest

FAMILIES = {1: 'CC BY-NC-SA 2.0', 2: 'CC BY-NC 2.0', 3: 'CC BY-NC-ND 2.0',
            4: 'CC BY 2.0', 5: 'CC BY-SA 2.0', 6: 'CC BY-ND 2.0'}
URLS = {1: 'by-nc-sa', 2: 'by-nc', 3: 'by-nc-nd', 4: 'by', 5: 'by-sa', 6: 'by-nd'}


def attach_rights(rows):
    evidence = Path('docs/ai-object-detection-implementation/recovery/codex-evidence')
    claims = {r['id']: r for r in json.loads((evidence / 'rights-adjudication-v2.json').read_text())['v1Records']}
    legacy = {r['id']: r for r in json.loads((evidence / 'per-image-rights-audit.json').read_text())['records']['multiclass-v1']}
    index = json.loads(Path('.detector-data/lvis/image-license-index.json').read_text())['images']
    policy_sha = digest(evidence / 'research-usage-policy.json')
    for row in rows:
        claim, prior = claims.get(row['id'], {}), legacy.get(row['id'], {})
        meta = index.get(row['id'].removeprefix('coco-'), {}) if row['sourceId'] == 'coco-lvis-2017' else {}
        license_id = row.get('licenseId', meta.get('license'))
        name = FAMILIES.get(license_id, 'CC BY 2.0' if row['sourceId'].startswith('openimages') else claim.get('imageLicense'))
        author = row.get('author') or claim.get('author') or prior.get('author')
        author_url = row.get('authorUrl') or claim.get('authorUrl') or prior.get('authorUrl')
        row['author'], row['authorUrl'] = author or '', author_url or ''
        row['imageRights'] = {'imageSha256': row['sha256'], 'imageLicense': name,
            'imageLicenseUrl': ('https://creativecommons.org/licenses/' + URLS[license_id] + '/2.0/'
                                if license_id in URLS else 'https://creativecommons.org/licenses/by/2.0/'),
            'annotationLicenseClaim': prior.get('declaredLicense') if prior else 'Source annotation terms require separate review',
            'author': author, 'authorUrl': author_url,
            'landingURL': row.get('landingURL') or meta.get('flickr_url'),
            'researchOnlyRestriction': license_id in [1, 2], 'commercialImageLicensePotentiallyEligible': license_id in [4, 5]
                or row['sourceId'].startswith('openimages'), 'researchUsagePolicySha256': policy_sha,
            'evidenceStatus': row.get('rightsStatus') or claim.get('rightsClass') or 'SOURCE_EVIDENCE_REVIEW_REQUIRED',
            'historicalSourceMetadata': '.detector-data/lvis/image-license-index.json' if meta else '.detector-data/openimages/',
            'attributionCaptured': bool(author and author_url)}
    return rows
