"""Visual identity prompts. No fault/service inference; database is never mutated."""
import re
import json
import hashlib
from pathlib import Path

LEGACY_PROMPT_REVISIONS = json.loads(Path(__file__).with_name("default-prompt-revisions.json").read_text())
from target_catalog import TARGET_PROMPTS

NEGATIVE_PROMPTS = ['a portrait photograph of a person', 'a cartoon drawing of a human face',
                    'a scanned document with printed text', 'a screenshot of an app interface',
                    'an abstract illustration or diagram']

CATEGORY_PROMPTS = {
    'sua_dien': ['a photo of household electrical sockets, switches, wires and circuit breakers'],
    'sua_nuoc': ['a photo of plumbing pipes, taps, sinks, toilets and water tanks'],
    'dien_lanh': ['a photo of air conditioning units, refrigerators and laundry machines'],
    'thiet_bi': ['a photo of kitchen appliances, cookers, microwaves and small electrical appliances'],
    'giup_viec': ['a photo of room interiors, walls, floors, furniture and windows'],
    'lam_vuon': ['a photo of garden lawns, trees, potted plants and garden irrigation'],
    'other_unclear': ['a portrait of a person', 'a photo of a document', 'an indistinct image without a visible object'],
}
# Broad systems/tasks are not identifiable as a single visual object.
NON_VISUAL = frozenset({'kiem-tra-khao-sat-su-co-dien', 'he-thong-dien-toan-nha',
                       'he-thong-dien-phong', 'nguon-cap-cho-thiet-bi-co-dinh'})
FAULT_WORDS = re.compile(r'\b(broken|burnt|burned|damaged|cracked|leaking|scorched|malfunctioning|faulty|error code|needing repair|scorch marks|melted|soot)\b', re.I)
OVERRIDES = {
 'may-lanh-dieu-hoa': ['a wall-mounted split air conditioning unit with horizontal air vents', 'a white rectangular indoor air conditioner near the ceiling', 'an outdoor air conditioner condenser with a circular fan grille'],
 'o-cam-dien': ['an electrical wall outlet with two or three plug holes', 'a household power socket mounted on an interior wall', 'a rectangular electrical receptacle with pin openings'],
 'cong-tac-dien': ['a wall light switch with a flat rocker button', 'a household wall plate with toggle switches'],
 'day-dien-cap-dien': ['electrical wiring cables with copper conductors and plastic insulation', 'a bundle of insulated electrical wires in a wall box'],
 'hop-noi-dien-hop-ky-thuat': ['an electrical junction box with wire connectors and conduit openings', 'a recessed wall electrical wiring enclosure'],
 'duong-ong-cap-thoat-nuoc': ['water supply pipes with elbow fittings and shutoff valves', 'PVC plumbing drain pipes beneath a sink', 'metal or plastic water pipes joined by plumbing fittings'],
 'voi-nuoc-voi-sen': ['a metal water faucet with a handle and spout', 'a bathroom shower head and flexible hose', 'a sink tap mounted above a basin'],
 'bon-cau-ket-nuoc': ['a ceramic toilet bowl with a seat and flush cistern', 'a toilet water tank with a flush button'],
 'pheu-thoat-san-khu-vuc-phong-tam': ['a bathroom floor drain with a metal grate', 'a round or square floor drain strainer'],
 'nha-o-can-ho': ['an apartment living room with a sofa and furniture', 'a bedroom interior with a bed and wardrobe'],
 'khu-vuc-bep-thiet-bi-bep-ben-ngoai': ['a kitchen interior with countertops and cupboards', 'a kitchen worktop and surrounding cabinets'],
 'nha-ve-sinh-phong-tam': ['a bathroom interior with tiled walls and sanitary fixtures', 'a shower room with a toilet and basin'],
 'cua-kinh-cua-so-ban-cong': ['glass window panes in a frame', 'a sliding glass door and balcony railings'],
 'san-nha-tuong-tran-noi-that': ['a close view of a wall surface and ceiling', 'ceramic floor tiles and wooden interior furniture'],
 'van-phong-cua-hang': ['an office interior with desks and chairs', 'a shop interior with shelves and counters'],
 'tham-co-bai-co': ['a green grass lawn in a garden', 'a close view of garden grass'],
 'cay-canh-chau-cay': ['ornamental plants in pots', 'a potted bonsai tree and flowering shrubs'],
 'cay-bong-mat-cay-lon': ['a large shade tree with a trunk and leafy branches', 'a tall garden tree canopy'],
}

def prompts_for(slug, meta):
    """Curated identity overrides; otherwise neutral reviewed DB prompts/static fallback."""
    raw_db = meta.get('aiPrompts') or []
    revision = hashlib.sha256(json.dumps(raw_db,ensure_ascii=False,sort_keys=True).encode()).hexdigest()
    reviewed_db = [p for p in raw_db if isinstance(p,str) and p.strip() and len(p)<=300 and not FAULT_WORDS.search(p)]
    if reviewed_db and len(reviewed_db)==len(raw_db) and revision != LEGACY_PROMPT_REVISIONS.get(slug):
        # Neutral prompts edited by Admin take precedence over the shipped legacy revision.
        subjects = reviewed_db
    elif slug in OVERRIDES:
        subjects = OVERRIDES[slug]
    else:
        db = meta.get('aiPrompts') or meta.get('prompts') or []
        subjects = [p for p in db if isinstance(p, str) and p.strip() and len(p) <= 300
                    and not FAULT_WORDS.search(p) and 'home appliance device' not in p]
        if not subjects:
            subjects = [p for p in TARGET_PROMPTS.get(slug, {}).get('prompts', []) if not FAULT_WORDS.search(p)]
        subjects = subjects or [f"the object called {meta.get('name', slug)}"]
    result = []
    for subject in subjects:
        subject = re.sub(r'^(?:a (?:close-up )?photo of |a close-up view of )(?:a |an )?', '', subject).strip()
        # Remove task-oriented legacy endings; not a learned recognition result.
        subject = re.sub(r'\s+(?:needing|requiring)\b.*', '', subject)
        subject = re.sub(r'\b(greasy|dirty|dusty|overgrown|tripped)\s*', '', subject)
        for template in ('a photo of {}', 'a close-up view of {}'):
            result.append(template.format(subject))
    return list(dict.fromkeys(result))


def target_kind(slug, category):
    if slug in NON_VISUAL: return 'non_visual_system_or_task'
    if category == 'giup-viec': return 'space_or_area'
    if any(x in slug for x in ('he-thong', 'dien-mat-troi', 'tuoi')): return 'technical_system'
    if any(x in slug for x in ('-hoac-', 'may-xay-may-ep', 'sofa-nem', 'bon-nuoc-may-bom')): return 'device_group'
    return 'physical_object_or_group'
