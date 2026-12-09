"""Discover new exports and verify them; selection/final inference use separate locked stages."""
import argparse
import json
import pickle
import zipfile
from pathlib import Path
from .gpu_import import import_export


def discover_exports(roots):
    result = set()
    for root in roots:
        root = Path(root)
        if root.is_file() and root.suffix == '.zip':
            result.add(root.resolve())
        elif root.is_dir():
            result.update(p.resolve() for p in root.glob('fixgo-mc10-gpu-export*.zip'))
    return sorted(result)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('paths', type=Path, nargs='*')
    parser.add_argument('--inspect-only', action='store_true')
    parser.add_argument('--report', type=Path, required=True)
    args = parser.parse_args()
    roots = args.paths or [Path.home() / 'Downloads', Path('.'), Path('.detector-data')]
    archives = discover_exports(roots)
    results = []
    for archive in archives:
        try:
            result = import_export(archive, Path('docs/ai-object-detection-implementation/recovery'),
                                   Path('.detector-data/gpu-imports'), load_model=not args.inspect_only)
            results.append(result)
        except (ValueError, KeyError, TypeError, OSError, RuntimeError, EOFError,
                zipfile.BadZipFile, pickle.UnpicklingError) as exc:
            results.append({'archive': str(archive), 'status': 'REJECTED', 'error': str(exc)})
    report = {'status': 'IMPORTS_INSPECTED' if archives else 'NO_GPU_EXPORT_FOUND',
              'searchRoots': [str(p) for p in roots], 'results': results,
              'trainingExecuted': False, 'servingModelModified': False, 'finalEvaluationPerformed': False}
    args.report.parent.mkdir(parents=True, exist_ok=True)
    args.report.write_text(json.dumps(report, indent=2) + '\n')
    print(json.dumps({'status': report['status'], 'archives': len(archives)}, indent=2))


if __name__ == '__main__':
    main()
