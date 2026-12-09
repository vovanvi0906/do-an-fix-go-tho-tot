"""Version-pinned download, bounded retry/resume; raw data is immutable."""
import time
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit
import requests
from .archive import extract_archive
from .records import digest, write_json, resources
from .sources import export_link, validate_source


def transfer(url, partial, max_bytes, session=None):
    if urlsplit(url).scheme != 'https':
        raise ValueError('HTTPS_REQUIRED')
    session = session or requests.Session()
    offset = partial.stat().st_size if partial.exists() else 0
    headers = {'Range': f'bytes={offset}-'} if offset else {}
    with session.get(url, headers=headers, stream=True, timeout=(10, 30)) as response:
        response.raise_for_status()
        if any(urlsplit(r.url).scheme != 'https' for r in [*response.history, response]):
            raise ValueError('DOWNLOAD_REDIRECT_NOT_HTTPS')
        resumed = offset and response.status_code == 206
        if resumed and not response.headers.get('Content-Range', '').startswith(f'bytes {offset}-'):
            raise ValueError('INVALID_RESUME_RANGE')
        size = offset if resumed else 0
        if size + int(response.headers.get('Content-Length', 0)) > max_bytes:
            raise ValueError('DOWNLOAD_BUDGET_EXCEEDED')
        with partial.open('ab' if resumed else 'wb') as stream:
            for chunk in response.iter_content(1024 * 1024):
                size += len(chunk)
                if size > max_bytes:
                    raise ValueError('DOWNLOAD_BUDGET_EXCEEDED')
                resources(partial.parent, len(chunk))
                stream.write(chunk)
    return size


def download(source, root, max_bytes=512 * 1024**2):
    pin = validate_source(source)
    root = Path(root)
    root.mkdir(parents=True, exist_ok=True)
    from .source_cache import cached_source, verify_cache
    cached = cached_source(root, source)
    if cached:
        verify_cache(*cached)
        return cached[1]
    folder = root / pin
    report = root / (pin + '.json')
    if folder.exists() or report.exists():
        raise ValueError('PARTIAL_EXTRACTION_NEEDS_REVIEW')
    resources(root, max_bytes * 3)
    partial = root / (pin + '.zip.partial')
    for attempt in range(3):
        try:
            transfer(export_link(source), partial, max_bytes)
            break
        except requests.RequestException as error:
            if getattr(error.response, 'status_code', None) in (401, 403) or attempt == 2:
                raise ValueError('SOURCE_ACCESS_OR_NETWORK_BLOCKED') from None
            time.sleep(2 ** attempt)
    checksum = digest(partial)
    if source.get('expectedArchiveSha256') and source['expectedArchiveSha256'] != checksum:
        raise ValueError('ARCHIVE_CHECKSUM_MISMATCH')
    extract_archive(partial, folder)
    archive = partial.with_suffix('')
    partial.rename(archive)
    result = {'source': source, 'sourceVersion': pin, 'archiveSha256': checksum,
              'downloadDate': datetime.now(timezone.utc).isoformat(),
              'files': {str(p.relative_to(folder)): digest(p) for p in folder.rglob('*') if p.is_file()}}
    write_json(report, result)
    return result
