"""Typed diagnostics for official Universe search; no raw secret-bearing errors."""

def classify(status, payload):
    if status != 200:
        return {401:'AUTHENTICATION_FAILURE',403:'PERMISSION_FAILURE',429:'RATE_LIMIT'}.get(status, 'HTTP_ERROR')
    if not isinstance(payload, dict) or not isinstance(payload.get('results'), list):
        return 'RESPONSE_SCHEMA_ERROR'
    return 'RESULTS' if payload['results'] else 'EMPTY_CONFIRMED'


def public_results(payload):
    allowed = {'name','url','id','type','classes','classCount','images','license','latestVersion','description'}
    return [{k:v for k,v in row.items() if k in allowed} for row in payload.get('results', []) if isinstance(row,dict)]
