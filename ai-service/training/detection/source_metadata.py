"""Read public candidate project/version metadata through authenticated SDK."""
import argparse
import contextlib
import getpass
import io
import json
import os
from pathlib import Path
from .records import write_json


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--sources', type=Path, required=True)
    p.add_argument('--output', type=Path, required=True)
    args = p.parse_args()
    if not os.environ.get('ROBOFLOW_API_KEY'):
        os.environ['ROBOFLOW_API_KEY'] = getpass.getpass('Roboflow key (hidden): ')
    results = []
    for source in json.loads(args.sources.read_text())['sources']:
        try:
            from roboflow import Roboflow
            with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
                api = Roboflow(api_key=os.environ['ROBOFLOW_API_KEY'])
                project = api.workspace(source['workspace']).project(source['project'])
                versions = project.versions()
            results.append({'id':source['id'], 'status':'METADATA_VERIFIED', 'classes':project.classes,
                            'versions':[{'version':v.version, 'id':v.id} for v in versions]})
        except Exception as error:
            results.append({'id':source['id'], 'status':'BLOCKED', 'errorType':type(error).__name__})
    write_json(args.output, results)
    print(json.dumps({'sourcesChecked': len(results), 'verified': sum(r['status']=='METADATA_VERIFIED' for r in results)}))


if __name__ == '__main__': main()
