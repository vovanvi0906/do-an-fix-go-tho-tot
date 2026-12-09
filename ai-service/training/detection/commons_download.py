"""Bounded Commons image transfer; preserve originals and stop on HTTP quota failures."""
import requests
from .records import digest


def download_image(row, destination, user_agent):
    if destination.exists():
        return digest(destination)
    with requests.get(row['downloadUrl'], headers={'User-Agent': user_agent},
                      stream=True, timeout=30) as response:
        response.raise_for_status()
        if int(response.headers.get('Content-Length', 0)) > 5 * 1024**2:
            raise ValueError('IMAGE_BYTE_BUDGET')
        partial = destination.with_suffix('.partial')
        size = 0
        with partial.open('wb') as stream:
            for chunk in response.iter_content(64 * 1024):
                size += len(chunk)
                if size > 5 * 1024**2:
                    raise ValueError('IMAGE_BYTE_BUDGET')
                stream.write(chunk)
        partial.rename(destination)
    return digest(destination)
