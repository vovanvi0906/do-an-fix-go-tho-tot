"""Consistent multi-target business metrics; human confirmation is never fabricated."""
import statistics


def business_summary(rows, services_by_target):
    positive = [r for r in rows if r['expectedTargetIds']]
    negative = [r for r in rows if not r['expectedTargetIds']]
    suggestions = [(t, r) for r in rows for t in r['candidateTargetIds']]
    correct_services = lambda r: any(t in r['expectedTargetIds'] and services_by_target.get(t)
                                     for t in r['candidateTargetIds'])
    divide = lambda n, d: n / d if d else None
    latency = sorted(r['latencyMs'] for r in rows)
    return {'images': len(rows), 'positiveImages': len(positive), 'negativeImages': len(negative),
            'targetTop1Accuracy': divide(sum(bool(r['candidateTargetIds']) and r['candidateTargetIds'][0]
                                            in r['expectedTargetIds'] for r in positive), len(positive)),
            'targetTop3Accuracy': divide(sum(bool(set(r['candidateTargetIds'][:3]) & set(r['expectedTargetIds']))
                                            for r in positive), len(positive)),
            'correctTargetAvailability': divide(sum(bool(set(r['candidateTargetIds']) & set(r['expectedTargetIds']))
                                                    for r in positive), len(positive)),
            'allExpectedTargetsAvailable': divide(sum(set(r['expectedTargetIds']) <= set(r['candidateTargetIds'])
                                                     for r in positive), len(positive)),
            'falseTargetSuggestionImageRate': divide(sum(bool(set(r['candidateTargetIds']) - set(r['expectedTargetIds']))
                                                        for r in rows), len(rows)),
            'falseTargetSuggestionRate': divide(sum(t not in r['expectedTargetIds'] for t, r in suggestions), len(suggestions)),
            'unknownRejection': divide(sum(not r['candidateTargetIds'] for r in negative), len(negative)),
            'targetToDatabaseMappingAccuracy': divide(sum(t in services_by_target for t, _ in suggestions), len(suggestions)),
            'correctServiceListAvailability': divide(sum(correct_services(r) for r in positive), len(positive)),
            'manualConfirmationRate': None, 'confirmationMeasurementStatus': 'NO_HUMAN_INTERACTION_MEASURED',
            'confirmationRequiredForEverySuggestion': True,
            'offlineWallLatencyMeanMs': statistics.mean(latency) if latency else None,
            'offlineWallLatencyP95Ms': latency[min(len(latency)-1, int(.95*len(latency)))] if latency else None,
            'liveEndToEndInferenceLatencyMs': None}
