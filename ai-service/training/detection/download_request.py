"""Interactive convenience for bounded approved source downloads, key never saved."""
import argparse
import getpass
import json
import os
from pathlib import Path
from .download import download
from .records import write_json


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--source', type=Path, required=True)
    p.add_argument('--root', type=Path, required=True)
    p.add_argument('--report', type=Path, required=True)
    p.add_argument('--max-mib', type=int, default=128, choices=range(1, 513))
    args = p.parse_args()
    if not os.environ.get('ROBOFLOW_API_KEY'):
        os.environ['ROBOFLOW_API_KEY'] = getpass.getpass('Roboflow key (hidden): ')
    try:
        result = download(json.loads(args.source.read_text()), args.root, args.max_mib*1024**2)
        summary = {'status': 'DOWNLOADED', 'archiveSha256': result['archiveSha256'], 'files': len(result['files'])}
    except Exception as error:
        summary = {'status': 'BLOCKED', 'errorType': type(error).__name__,
                   'reason': str(error) if type(error) is ValueError else 'SOURCE_OR_EXPORT_ERROR'}
    write_json(args.report, summary)
    print(json.dumps(summary))


if __name__ == '__main__': main()
