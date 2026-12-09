"""Run with python -m training.detection.cli from ai-service/."""
import argparse
import json
from pathlib import Path
from .records import write_json


def load(path):
    return json.loads(Path(path).read_text())


def parser():
    cli = argparse.ArgumentParser()
    sub = cli.add_subparsers(dest='stage', required=True)
    ontology = sub.add_parser('ontology')
    ontology.add_argument('--catalog', required=True, type=Path)
    ontology.add_argument('--output', required=True, type=Path)
    discover = sub.add_parser('discover')
    discover.add_argument('--ontology', required=True, type=Path)
    discover.add_argument('--output', required=True, type=Path)
    download = sub.add_parser('download')
    download.add_argument('--sources', required=True, type=Path)
    download.add_argument('--root', required=True, type=Path)
    prepare = sub.add_parser('prepare')
    prepare.add_argument('--sources', required=True, type=Path)
    prepare.add_argument('--raw', required=True, type=Path)
    prepare.add_argument('--ontology', required=True, type=Path)
    prepare.add_argument('--output', required=True, type=Path)
    export = sub.add_parser('export')
    export.add_argument('--manifest', required=True, type=Path)
    export.add_argument('--output', required=True, type=Path)
    for stage in ['train', 'evaluate', 'register', 'resume']:
        item = sub.add_parser(stage)
        item.add_argument('--request', required=True, type=Path)
    return cli


def main():
    args = parser().parse_args()
    if args.stage == 'ontology':
        from .ontology import build
        args.output.mkdir(parents=True, exist_ok=True)
        return build(load(args.catalog), args.output)
    if args.stage == 'discover':
        from .discovery import discover
        args.output.mkdir(parents=True, exist_ok=True)
        return discover(load(args.ontology), args.output)
    if args.stage == 'download':
        from .download import download
        return [download(source, args.root) for source in load(args.sources)['sources'] if source['approved']]
    if args.stage == 'export':
        from .export_dataset import export_dataset
        return export_dataset(load(args.manifest), args.output)
    if args.stage == 'prepare':
        from .prepare import prepare
        return prepare(load(args.sources)['sources'], args.raw, load(args.ontology), args.output)
    from .execute_request import execute_request
    return execute_request(args.stage, load(args.request))


if __name__ == '__main__':
    try:
        main()
    except (ValueError, OSError, KeyError) as error:
        print(json.dumps({'status': 'BLOCKED', 'errorType': type(error).__name__,
                          'reason': str(error) if isinstance(error, ValueError) else 'INPUT_OR_ENVIRONMENT_ERROR'}))
        raise SystemExit(2)
