"""Bounded, non-destructive archive import for the Colab handover."""
import hashlib
import shutil
import stat
import zipfile
from pathlib import Path, PurePosixPath


def digest(path):
    with Path(path).open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest()


def safe_extract(archive, destination, expected_sha, exclude_prefixes=()):
    if digest(archive) != expected_sha:
        raise ValueError('ARCHIVE_CHECKSUM_MISMATCH')
    destination = Path(destination).resolve()
    destination.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(archive) as bundle:
        members = bundle.infolist()
        selected = [m for m in members if not any(m.filename.startswith(p) for p in exclude_prefixes)]
        if len(members) > 10000 or sum(m.file_size for m in members) > 2 * 1024**3:
            raise ValueError('ARCHIVE_BUDGET_EXCEEDED')
        if shutil.disk_usage(destination).free < 6 * 1024**3 + sum(m.file_size for m in selected):
            raise ValueError('DISK_RESERVE_REQUIRED')
        seen = set()
        for member in selected:
            relative = PurePosixPath(member.filename)
            target = (destination / member.filename).resolve()
            if (relative.is_absolute() or '..' in relative.parts or '\\' in member.filename
                    or not target.is_relative_to(destination) or target in seen
                    or stat.S_ISLNK(member.external_attr >> 16)):
                raise ValueError('UNSAFE_ARCHIVE_MEMBER')
            seen.add(target)
        for member in selected:
            target = destination / member.filename
            if member.is_dir():
                target.mkdir(parents=True, exist_ok=True)
                continue
            target.parent.mkdir(parents=True, exist_ok=True)
            with bundle.open(member) as source:
                if target.exists():
                    if digest(target) != hashlib.file_digest(source, 'sha256').hexdigest():
                        raise ValueError('EXISTING_FILE_CHANGED')
                else:
                    with target.open('xb') as output:
                        shutil.copyfileobj(source, output)
    return [m.filename for m in members if m not in selected]


def verify_files(root):
    root = Path(root).resolve()
    lines = (root / 'checksums.sha256').read_text().splitlines()
    for line in lines:
        expected, relative = line.split('  ', 1)
        target = (root / relative).resolve()
        if not target.is_relative_to(root) or digest(target) != expected:
            raise ValueError('FILE_CHECKSUM_MISMATCH: ' + relative)
    return len(lines)
