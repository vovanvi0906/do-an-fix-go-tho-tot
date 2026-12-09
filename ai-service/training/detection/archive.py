"""Bounded ZIP extraction, including identical repeated metadata members."""
import hashlib
import shutil
import stat
import zipfile
from pathlib import Path
from .records import within, resources


def members(package, output, max_bytes, max_files):
    entries = package.infolist()
    total = sum(e.file_size for e in entries)
    if len(entries) > max_files or total > max_bytes:
        raise ValueError('ARCHIVE_BUDGET_EXCEEDED')
    selected = {}
    for entry in entries:
        within(output, entry.filename)
        mode = entry.external_attr >> 16
        if ('\\' in entry.filename or entry.flag_bits & 1 or stat.S_ISLNK(mode)
                or entry.file_size > 64 * 1024**2
                or entry.file_size > max(1, entry.compress_size) * 200):
            raise ValueError('UNSAFE_ARCHIVE_MEMBER')
        if entry.filename in selected:
            first = selected[entry.filename]
            if entry.file_size != first.file_size or package.read(entry) != package.read(first):
                raise ValueError('CONFLICTING_ARCHIVE_MEMBERS')
        selected[entry.filename] = entry
    return list(selected.values()), total


def extract_archive(archive, output, max_bytes=2 * 1024**3, max_files=30000):
    output = Path(output)
    if output.exists():
        raise ValueError('IMMUTABLE_OUTPUT_EXISTS')
    with zipfile.ZipFile(archive) as package:
        entries, total = members(package, output, max_bytes, max_files)
        resources(output.parent, total)
        output.mkdir()
        for entry in entries:
            destination = within(output, entry.filename)
            if entry.is_dir():
                destination.mkdir(parents=True, exist_ok=True)
            else:
                destination.parent.mkdir(parents=True, exist_ok=True)
                with package.open(entry) as incoming, destination.open('xb') as target:
                    shutil.copyfileobj(incoming, target, 1024 * 1024)
    return total
