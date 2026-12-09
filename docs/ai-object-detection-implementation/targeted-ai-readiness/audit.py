"""Descriptive audit of disclosed predictions; never performs test inference or tuning."""
from common import *
from collections import Counter

def rate(n,d): return n/d if d else None

def business(pred, mode, valid_ids):
    # A is first accepted candidate; B is at most three already accepted candidates.
    chosen=[dict(r, suggestions=r['candidates'][:1 if mode=='A' else 3]) for r in pred]
    pos=[r for r in chosen if not r['negative']];ood=[r for r in chosen if r['negative']]
    accepted=[r for r in chosen if r['suggestions']]
    hit=sum(r['expectedTargetId'] in r['suggestions'] for r in pos)
    return {'positiveImages':len(pos),'oodImages':len(ood),'acceptedImages':len(accepted),
      'acceptedTop1Precision':rate(sum(r['suggestions'][0]==r['expectedTargetId'] for r in accepted),len(accepted)),
      'acceptedTop3HitRate':rate(hit,len(accepted)),
      'acceptedTop3HitRatePositiveOnly':rate(hit,sum(bool(r['suggestions']) for r in pos)),
      'coverage':rate(sum(bool(r['suggestions']) for r in pos),len(pos)),
      'correctTargetAvailability':rate(hit,len(pos)),
      'oodFpr':rate(sum(bool(r['suggestions']) for r in ood),len(ood)),
      'falseSuggestionPrimaryImageRate':rate(sum(any(t!=r['expectedTargetId'] for t in r['suggestions']) for r in chosen),len(chosen)),
      'fullFrameFalseSuggestionRate':None,'confirmationRequired':True,'mappingCorrectness':rate(sum(all(t in valid_ids for t in r['suggestions']) for r in accepted),len(accepted)),
      'cpuLatency':'reuse frozen inference; slicing adds no measured latency','endToEndLatencyMs':None}

def main():
    ont=read(PRIOR/'visual-ontology.json')['targets'];byid={t['targetId']:t for t in ont}
    records=read(PRIOR/'evidence/library-manifest.json')['records']
    supplemental=read(OUT/'evidence/reference-supplement.json') if (OUT/'evidence/reference-supplement.json').exists() else []
    records=records+[r for r in supplemental if r['reviewStatus']=='APPROVED_RESEARCH_REFERENCE']
    byrow={r['id']:r for r in records}
    final=read(PRIOR/'evidence/final-results.json');sel=read(PRIOR/'evidence/selection-lock.json')
    pred=final['pipelines'][sel['selectedResearchCandidate']]['predictions']
    gate=read(PRIOR/'protocol.json')['acceptanceEvidenceRequired']
    quarantine=read(PRIOR/'evidence/quarantine.json');downloads=read(PRIOR/'evidence/downloaded-candidates.json')
    targets=[];missing=[]
    for t in ont:
        tid=t['targetId'];rs=[r for r in records if r['targetId']==tid];p=[r for r in pred if r['expectedTargetId']==tid]
        counts={role:sum(r['role']==role for r in rs) for role in ['reference','calibration','test']}
        correct=sum(r['rawCandidates'][:1]==[tid] for r in p)
        acc=[r for r in p if r['candidates']];correct_acc=sum(r['candidates'][:1]==[tid] for r in acc)
        conf=Counter(r['rawCandidates'][0] for r in p if r['rawCandidates'][:1]!=[tid])
        subs={s['id'] for s in t['visualSubtypes'] if not s.get('genericUnspecified')}
        observed={r['subtypeId'] for r in rs}
        manual=t['recognitionKind']=='NON_VISUAL'
        decision='MANUAL_ONLY' if manual else 'SCENE_RECOGNITION' if t['recognitionKind']=='CONTEXT' else 'NEED_REFERENCE_DATA' if not counts['reference'] else 'NEED_MORE_EVIDENCE'
        metrics={'rawTop1':rate(correct,len(p)),'acceptedTop1Availability':rate(correct_acc,len(p)),
          'coverage':rate(len(acc),len(p)),'conditionalPositivePrecision':rate(correct_acc,len(acc)),
          'emittedTop1Precision':rate(sum(r['expectedTargetId']==tid for r in pred if r['candidates'][:1]==[tid]),sum(r['candidates'][:1]==[tid] for r in pred)),
          'acceptedTop3Availability':rate(sum(tid in r['candidates'] for r in p),len(p))}
        failed=[]
        for metric,threshold in [('acceptedTop1Availability',gate['top1']),('coverage',gate['positiveCoverage']),('emittedTop1Precision',gate['acceptedTop1Precision']),('acceptedTop3Availability',gate['acceptedTop3Availability'])]:
            if metrics[metric] is not None and metrics[metric]<threshold:failed.append(metric)
        qr=[r for r in quarantine if r['targetId']==tid]
        item={'targetId':tid,'slug':t['slug'],'nameVi':t['nameVi'],'kind':t['recognitionKind'],'serviceCount':t['serviceCount'],
          'counts':counts,'testDeficit':max(0,30-counts['test']) if not manual else 0,
          'gateStatus':'MANUAL_ONLY' if manual else 'INSUFFICIENT_EVIDENCE' if len(p)<30 else 'FAILED' if failed else 'NEEDS_GATE_REVIEW',
          'observedBelowGateMetrics':failed,'metrics':metrics,
          'rawConfusions':[{'targetId':c,'nameVi':byid[c]['nameVi'],'count':n} for c,n in conf.most_common()],
          'falseRejectionIds':[r['id'] for r in p if not r['candidates'] and r['rawCandidates'][:1]==[tid]],
          'missingSubtypeIds':sorted(subs-observed),'decision':decision,
          'decisionEvidence':f"reference={counts['reference']}, calibration={counts['calibration']}, independent test={len(p)}/30; kind={t['recognitionKind']}; no localization/classification ablation establishes training necessity",
          'trainingClass':None,'trainingDataDeficit':None,'trainingObjective':None,
          'evidenceCollectionTestDeficit':max(0,30-len(p)) if not manual else 0,
          'quarantineReasons':dict(Counter(r.get('reviewReason',r['reviewStatus']) for r in qr)),
          'candidateSourceCount':sum(r['targetId']==tid for r in downloads)}
        targets.append(item)
        if not manual and not p:
            labels=['SCENE_CONTEXT' if t['recognitionKind']=='CONTEXT' else 'CONCRETE_OBJECT','MISSING_INDEPENDENT_TEST']
            if not item['candidateSourceCount']:labels.append('NO_ELIGIBLE_SOURCE_IN_PRIOR_QUERIES')
            if item['missingSubtypeIds']:labels.append('MISSING_SUBTYPE')
            if any(s in t['slug'] for s in ['thong-minh','tiep-dia','cua-cuon','phan-dien']):labels.append('FUNCTION_DIFFICULT_FROM_IMAGE_HYPOTHESIS')
            missing.append(item|{'categories':labels})
    rejected=[r for r in pred if not r['negative'] and not r['candidates']]
    failures={'scope':'DESCRIPTIVE_DISCLOSED_TEST_ONLY','targets':targets,
      'oodFalseAccepts':[r|{'source':byrow[r['id']]['landingURL']} for r in pred if r['negative'] and r['candidates']],
      'positiveRejections':len(rejected),'correctRawTop1Rejected':sum(r['rawCandidates'][:1]==[r['expectedTargetId']] for r in rejected),
      'rejectionReasons':dict(Counter('negative_prompt' if r['negativePromptRejected'] else 'below_threshold' if r['bestScore']<sel['policies'][sel['selectedResearchCandidate']]['threshold'] else 'margin' for r in rejected)),
      'qualityEvidence':dict(Counter(r.get('reviewReason',r['reviewStatus']) for r in quarantine)),
      'hypotheses':['Native center crop can omit off-center objects; test only on development/calibration', 'Blur/low-light causal attribution is unproven: no adjudicated quality labels on published test','Primary-label confusion is not exhaustive full-frame hallucination evidence']}
    save('evidence/failure-analysis.json',failures)
    save('evidence/missing-19.json',sorted(missing,key=lambda t:-t['serviceCount']))
    save('evidence/target-decisions.json',targets)
    save('evidence/business-metrics.json',{'source':'unchanged full-catalog frozen predictions, no inference',
      'A_single_accepted_confirmation':business(pred,'A',set(byid)),'B_up_to_three_accepted_confirmation':business(pred,'B',set(byid)),
      'C_manual':{'images':len(pred),'aiCoverage':0,'humanSelectionRequired':True,'humanAccuracy':None,'catalogTargets':70},
      'rawTop3IsNotAccepted':True,'latencyP95Ms':final['pipelines'][sel['selectedResearchCandidate']]['metrics']['latencyP95Ms']})
    lines=['# Coverage và quyết định 70 targets','','RESEARCH_ONLY. Số mẫu là ảnh đã lọc author/hash/series, chưa xác minh mọi device instance. Không có target được duyệt mới.','',
      '| UUID | Target | Dịch vụ | Ref | Cal | Test /30 | Gate | Quyết định | Top1 raw | Coverage |','|---|---|---:|---:|---:|---:|---|---|---:|---:|']
    fmt=lambda x:'—' if x is None else f'{100*x:.1f}%'
    for t in targets:
        c=t['counts'];m=t['metrics'];lines.append(f"| {t['targetId']} | {t['nameVi']} | {t['serviceCount']} | {c['reference']} | {c['calibration']} | {c['test']} | {t['gateStatus']} | {t['decision']} | {fmt(m['rawTop1'])} | {fmt(m['coverage'])} |")
    (OUT/'TARGET-COVERAGE-MATRIX.md').write_text('\n'.join(lines)+'\n')
    assert len(missing)==19 and len(targets)==70
    print(json.dumps({'targets':70,'missingTest':19,'decisions':dict(Counter(t['decision'] for t in targets)),
      'visualWithAnyEvidence':sum(any(t['counts'].values()) for t in targets if t['kind']!='NON_VISUAL'),
      'visualNoEvidence':[t['slug'] for t in targets if t['kind']!='NON_VISUAL' and not any(t['counts'].values())]},indent=2))
if __name__=='__main__':main()
