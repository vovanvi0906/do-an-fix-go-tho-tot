"""Use the supported CLI, never log raw auth failures or signed URLs."""
import json
import os
import subprocess
from pathlib import Path
from .records import write_json


def search(query, limit=3):
    import sys
    executable = str(Path(sys.executable).with_name('roboflow'))
    try:
        run = subprocess.run([executable, '--json', 'universe', 'search', query,
                              '--type', 'object-detection', '--limit', str(limit)],
                             capture_output=True, text=True, timeout=25)
        if run.returncode:
            return {'status': 'CLI_FAILURE_DETAILS_REDACTED', 'returnCode': run.returncode,
                    'diagnostics': 'Use recover_discovery for typed HTTP diagnostics; raw stderr is never persisted'}
        raw = json.loads(run.stdout)
        return {'status': 'METADATA_FOUND' if raw else 'EMPTY_RESULT', 'data': raw}
    except (OSError, ValueError, subprocess.TimeoutExpired) as error:
        return {'status': 'SEARCH_UNAVAILABLE', 'errorType': type(error).__name__}


def discover(ontology, output):
    result = []
    for row in ontology['classes']:
        result.append({'classId': row['classId'], 'className': row['name'],
                       'query': row['searchKeywords'][0], **search(row['searchKeywords'][0])})
        write_json(output / (row['name']+'.json'), result[-1])
    return result
