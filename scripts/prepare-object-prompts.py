#!/usr/bin/env python3
"""Prepare a reviewable proposal only. This script has no database write capability."""
import sys,json,urllib.request
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'ai-service'))
from recommendation.object_prompts import prompts_for,NON_VISUAL,target_kind

def main():
    targets=json.load(urllib.request.urlopen('http://127.0.0.1:3000/api/service-targets',timeout=8))
    rows=[{'targetId':t['id'],'slug':t['slug'],'categoryId':t['categoryId'],'kind':target_kind(t['slug'],t['category']['slug']),
           'eligible':t['slug'] not in NON_VISUAL,'previousPrompts':t['aiPrompts'],'proposedPrompts':prompts_for(t['slug'],t)} for t in targets]
    out=ROOT/'docs/ai-object-recognition/evidence/prompt-update-proposal.json'
    out.write_text(json.dumps({'status':'REVIEW_REQUIRED_NOT_APPLIED','targets':rows},ensure_ascii=False,indent=2))
    print({'targets':len(rows),'visualEligible':sum(r['eligible'] for r in rows),'dbWrites':0})
if __name__=='__main__':main()
