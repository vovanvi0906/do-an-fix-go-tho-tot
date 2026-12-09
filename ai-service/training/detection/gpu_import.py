"""Inspect, verify and isolate GPU exports without touching serving artifacts."""
import argparse
import json
import zipfile
from pathlib import Path
from .colab_integrity import safe_extract, digest
from .gpu_provenance import verify_provenance
from .gpu_checkpoint import inspect_checkpoint


def verify_inventory(archive):
    with zipfile.ZipFile(archive) as bundle:
        entries = bundle.infolist()
        if len(entries) > 10000 or sum(e.file_size for e in entries) > 2 * 1024**3:
            raise ValueError('EXPORT_BUDGET_EXCEEDED')
        if len({e.filename for e in entries}) != len(entries):
            raise ValueError('DUPLICATE_ARCHIVE_MEMBER')
        if bundle.testzip() is not None:
            raise ValueError('EXPORT_CRC_FAILED')
        info = bundle.getinfo('export-manifest.json')
        if info.file_size > 10 * 1024**2:
            raise ValueError('EXPORT_MANIFEST_BUDGET')
        manifest = json.loads(bundle.read(info))
        actual = {e.filename for e in entries if not e.is_dir()} - {'export-manifest.json'}
        if actual != set(manifest['files']):
            raise ValueError('EXPORT_INVENTORY_INCOMPLETE')
        for name, checksum in manifest['files'].items():
            with bundle.open(name) as stream:
                import hashlib
                if hashlib.file_digest(stream, 'sha256').hexdigest() != checksum:
                    raise ValueError('EXPORT_FILE_CHANGED: ' + name)
    return manifest


def import_export(archive, recovery, destination, expected_sha=None, load_model=True):
    archive, recovery, destination = Path(archive), Path(recovery), Path(destination)
    checksum = digest(archive)
    if expected_sha is not None and checksum != expected_sha:
        raise ValueError('EXPORT_SHA_MISMATCH')
    inventory = verify_inventory(archive)
    output = destination / checksum
    safe_extract(archive, output, checksum)
    provenance = verify_provenance(output, recovery, inventory)
    result = {'status': 'VERIFIED_EXPERIMENTAL_IMPORT' if load_model else 'VERIFIED_METADATA_ONLY', 'archiveSha256': checksum,
              'archivePath': str(archive.resolve()), 'importDirectory': str(output.resolve()),
              'provenance': provenance, 'activated': False, 'finalEvaluationPerformed': False}
    if load_model:
        baseline = Path(json.loads((recovery / 'checkpoint.json').read_text())['verifiedCheckpoints']['stage2BestPt'])
        result['models'] = {name: inspect_checkpoint(output / 'run/weights' / name,
                           baseline, provenance['classes']) for name in ['best.pt', 'last.pt']}
        expected = json.loads((output / 'gpu-config.json').read_text())
        for model in result['models'].values():
            if any(model['trainingArguments'].get(k) != v for k, v in expected.items()):
                raise ValueError('CHECKPOINT_TRAINING_ARGUMENTS_MISMATCH')
    report = output / 'import-verification.json'
    report.write_text(json.dumps(result, indent=2) + '\n')
    return result


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('archive', type=Path)
    parser.add_argument('--sha256')
    parser.add_argument('--inspect-only', action='store_true')
    parser.add_argument('--destination', type=Path, default=Path('.detector-data/gpu-imports'))
    args = parser.parse_args()
    result = import_export(args.archive, Path('docs/ai-object-detection-implementation/recovery'),
                           args.destination, args.sha256, not args.inspect_only)
    print(json.dumps(result, indent=2))


if __name__ == '__main__':
    main()
