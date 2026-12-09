"""Bounded authenticated diagnostics; never persist raw errors, keys, or request URLs."""
import getpass
import json
import os
from pathlib import Path
import requests
from roboflow.config import API_URL


def probe(output):
    key = os.environ.get('ROBOFLOW_API_KEY') or getpass.getpass('Roboflow key (hidden): ')
    results = []
    for kind in [None, 'dataset', 'object-detection']:
        params = {'q':'cat', 'limit':1, 'api_key':key}
        if kind:
            params['type'] = kind
        try:
            response = requests.get(API_URL+'/universe/search', params=params, timeout=20)
            try:
                body = response.json()
            except ValueError:
                body = None
            results.append({'type':kind, 'status':response.status_code,
                            'topKeys':list(body) if isinstance(body,dict) else None,
                            'listLengths':{k:len(v) for k,v in body.items() if isinstance(v,list)} if isinstance(body,dict) else None,
                            'resultType':type(body.get('results')).__name__ if isinstance(body,dict) else None,
                            'errorCategory': 'AUTH' if response.status_code==401 else 'PERMISSION' if response.status_code==403 else 'RATE_LIMIT' if response.status_code==429 else 'HTTP_ERROR' if response.status_code>=400 else None})
        except requests.RequestException as error:
            results.append({'type':kind,'errorType':type(error).__name__})
    Path(output).write_text(json.dumps(results,indent=2))
    print(json.dumps(results))


if __name__ == '__main__':
    probe('../docs/ai-object-detection-implementation/recovery/evidence/search-probes-authenticated.json')
