"""Publish full ontology survey with exact API evidence and explicit semantic limits."""
import json
from pathlib import Path
from collections import Counter
from .coverage_review import classify_candidate, AMBIGUOUS, INCOMPLETE, ALIASES
from .records import write_json

OI={'blender':'Blender','ceiling_fan':'Ceiling fan','coffee_machine':'Coffeemaker',
    'faucet':'Tap','light_bulb':'Light bulb','light_switch':'Light switch',
    'microwave':'Microwave oven','oven':'Oven','potted_plant':'Houseplant',
    'power_outlet':'Power plugs and sockets','refrigerator':'Refrigerator',
    'sink':'Sink','toilet':'Toilet','washing_machine':'Washing machine'}


def build(root):
    ontology=json.loads((root.parent/'detector-ontology.json').read_text())
    searches={r['className']:r for r in json.loads((root/'evidence/discovery/summary.json').read_text())}
    aliases={r['className']:r for r in json.loads((root/'evidence/alias-search/summary.json').read_text())}
    oi=json.loads((root/'evidence/openimages-class-availability.json').read_text())
    extra=json.loads((root/'additional-source-metadata.json').read_text())[0]
    rows=[]
    for concept in ontology['classes']:
        name=concept['name'];search=searches[name]; candidates=[]
        for candidate in search['candidates']+aliases.get(name,{}).get('candidates',[]):
            candidates.append(dict(candidate,semanticMatch=classify_candidate(concept,candidate),
                versionVerification='Latest version reported by search; SDK export not attempted',
                uniqueImages=None,downloadAvailability='PUBLIC_METADATA_ONLY_NOT_DOWNLOAD_VERIFIED'))
        if any(a in extra['classes'] for a in [concept['englishName'],*ALIASES.get(name,[])]):
            candidates.append({'name':'household appliances','url':'https://universe.roboflow.com/household-appliances/household-appliances-3zh8e',
              'latestVersion':4,'license':'CC BY 4.0','type':'object-detection','semanticMatch':True,
              'versionVerification':'SDK enumerated versions 1..4','uniqueImages':None,
              'downloadAvailability':'SDK_METADATA_VERIFIED_EXPORT_NOT_ATTEMPTED'})
        if name in OI:
            meta=oi.get(OI[name],{})
            candidates.append({'name':'Open Images V7 '+OI[name], 'url':'https://storage.googleapis.com/openimages/web/download_v7.html',
              'latestVersion':'V7 (V6 boxes)','license':'Images CC BY 2.0; annotations CC BY 4.0',
              'type':'object-detection','semanticMatch':True,'uniqueImages':151 if name=='sink' else None,
              'annotatedValidationImageIDs':meta.get('positiveImages'),
              'downloadAvailability':'DOWNLOADED_AND_REVIEWED_SUBSET' if name=='sink' else 'OFFICIAL_METADATA_DOWNLOADED_IMAGES_NOT_FETCHED'})
        suitable=[c for c in candidates if c['semanticMatch']]
        status='READY_FOR_REVIEW' if suitable else 'NO_DATA_FOUND'
        blocker='Candidate labels/completeness/lineage and per-image quality not approved' if suitable else 'No semantically verified match in bounded survey; raw search hits are not evidence of absence'
        if name in AMBIGUOUS and suitable: status='ONTOLOGY_AMBIGUOUS';blocker='Source subtype/extent differs from canonical object; mapping review required'
        if name in INCOMPLETE and not suitable: status='ANNOTATION_INCOMPLETE';blocker='Retrieved labels cover parts/contents or numeric categories, not verified whole object'
        if name=='sink': status='PARTIAL_DATA';blocker='151 reviewed positives support main trial; below 500-image goal, independent evaluation failed; EXPERIMENTAL only'
        rows.append({'visualClass':name,'relatedServiceTargets':concept['relatedTargets'],
                     'searchKeywords':[concept['englishName'],*concept['aliases'],*ALIASES.get(name,[]),search['query'],aliases.get(name,{}).get('query')],
                     'candidates':candidates,'coverageStatus':status,'blocker':blocker,
                     'approvedForTraining':name=='sink','surveyScope':'Bounded canonical/alias/public-web plus shared multi-class/OI metadata'})
    return rows


def main():
    root=Path('docs/ai-object-detection-implementation/recovery');rows=build(root)
    write_json(root/'coverage-matrix.json',rows)
    summary={'classesSurveyed':len(rows),'searchQueriesWithHits':76,'additionalAliasQueries':15,
             'classesWithSemanticallyMatchedCandidate':sum(any(c['semanticMatch'] for c in r['candidates']) for r in rows),
             'statuses':dict(Counter(r['coverageStatus'] for r in rows))}
    write_json(root/'coverage-summary.json',summary)
    lines=['# Coverage matrix — 76 classes','', 'Raw search hits are retained even when rejected. Unique content counts are unknown until images are reviewed; project image totals are not class-specific unique counts. See JSON for URLs, versions, licenses, annotations and download evidence.','',
           '| Class | Related targets | Search | Relevant candidates | Unique reviewed | Status | Blocker |','|---|---|---|---|---|---|---|']
    for row in rows:
        sources='; '.join('['+c['name']+']('+c['url']+') v'+str(c.get('latestVersion','?'))+' '+str(c.get('license','UNKNOWN')) for c in row['candidates'] if c['semanticMatch'])
        lines.append('| '+' | '.join([row['visualClass'],','.join(t['slug'] for t in row['relatedServiceTargets']),row['searchKeywords'][0],sources or 'None verified','151' if row['visualClass']=='sink' else 'unknown',row['coverageStatus'],row['blocker']])+' |')
    (root/'COVERAGE-MATRIX.md').write_text('\n'.join(lines)+'\n')
    print(json.dumps(summary))


if __name__=='__main__':main()
