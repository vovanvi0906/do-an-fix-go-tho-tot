"""Bounded official metadata queries; results are candidates, never approvals."""
import argparse
import getpass
import json
import os
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from .discovery import search
from .records import write_json


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--ontology', type=Path, required=True)
    p.add_argument('--output', type=Path, required=True)
    a = p.parse_args()
    if not os.environ.get('ROBOFLOW_API_KEY'):
        os.environ['ROBOFLOW_API_KEY'] = getpass.getpass('Roboflow key (hidden): ')
    ontology = json.loads(a.ontology.read_text())
    a.output.mkdir(parents=True, exist_ok=True)
    def query(row):
        path = a.output / (row['name']+'.json')
        if path.exists():
            return json.loads(path.read_text())
        result = {'className': row['name'], 'query': row['englishName'], **search(row['englishName'], 3)}
        write_json(path, result)
        return result
    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(query, ontology['classes']))
    write_json(a.output/'summary.json', {'queries': len(results), 'results': results})
    print(json.dumps({'queries': len(results), 'finished': True}))


if __name__ == '__main__': main()
