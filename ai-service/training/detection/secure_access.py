"""Interactive key stays process-local. No key in argv or result files."""
import argparse
import contextlib
import getpass
import io
import json
import os
from pathlib import Path
from .discovery import search
from .records import write_json


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args()
    if not os.environ.get('ROBOFLOW_API_KEY'):
        os.environ['ROBOFLOW_API_KEY'] = getpass.getpass('Roboflow key (hidden): ')
    result = {'keyPresent': bool(os.environ.get('ROBOFLOW_API_KEY')),
              'search': search('air conditioner', 1)}
    try:
        from roboflow import Roboflow
        with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
            api = Roboflow(api_key=os.environ['ROBOFLOW_API_KEY'])
            project = api.workspace('sut-nzvsb').project('air-conditioner-q7pxp')
            ver = project.version(1)
        result['metadataAccess'] = 'PASS'
        result['version'] = 1
        result['classes'] = project.classes
    except Exception as error:
        result['metadataAccess'] = 'BLOCKED'
        result['errorType'] = type(error).__name__
        if isinstance(error, ModuleNotFoundError):
            result['missingModule'] = error.name
    write_json(args.output, result)
    print(json.dumps({'metadataAccess': result['metadataAccess'], 'searchStatus': result['search']['status']}))


if __name__ == '__main__':
    main()
