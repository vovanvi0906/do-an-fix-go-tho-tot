"""Pin reusable discovery sources; approval never inferred from image counts."""
import os
from urllib.parse import urlsplit
from .records import version


def source_records(discovery):
    result = []
    for source in discovery['sources']:
        parts = urlsplit(source['url']).path.strip('/').split('/')
        result.append({'id': source['key'], 'url': source['url'], 'workspace': parts[0],
                       'project': parts[1], 'datasetVersion': int(parts[3]) if len(parts) == 4 else None,
                       'publishedLicense': source['license'], 'reportedImageCount': source['imageCount'],
                       'annotationType': source['annotationType'], 'sourceClasses': source.get('classes'),
                       'classMapping': {}, 'licenseReviewed': False, 'mappingReviewed': False,
                       'annotationCompletenessReviewed': False, 'approved': False,
                       'downloadedImageCount': None, 'validUniqueImageCount': None,
                       'sourceChecksum': None, 'downloadDate': None, 'knownAugmentation': source['notes'],
                       'status': 'BLOCKED_VERSION_OR_REVIEW', 'provenanceNotes': 'Metadata only; not training ready'})
    return {'schema': 'fixgo.detector.sources.v1', 'sources': result}


def validate_source(source):
    if (not source.get('approved') or not source.get('licenseReviewed')
            or not source.get('mappingReviewed') or not source.get('publishedLicense')):
        raise ValueError('SOURCE_APPROVAL_REQUIRED')
    if source.get('annotationType') != 'Object Detection' or type(source.get('datasetVersion')) is not int:
        raise ValueError('VERSION_PIN_REQUIRED')
    for key in ['workspace', 'project']:
        if not source.get(key) or any(c not in 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_' for c in source[key]):
            raise ValueError('INVALID_SOURCE_ID')
    return version(source)


def export_link(source):
    validate_source(source)
    key = os.environ.get('ROBOFLOW_API_KEY')
    if not key:
        raise ValueError('ROBOFLOW_API_KEY_MISSING')
    from roboflow.adapters import rfapi
    # Official SDK adapter, version-pinned export. Never log exceptions or signed URL.
    try:
        data = rfapi.get_version_export(api_key=key, workspace_url=source['workspace'],
                                        project_url=source['project'], version=source['datasetVersion'], format='yolov8')
    except Exception:
        raise ValueError('SOURCE_API_UNAVAILABLE_OR_PERMISSION_DENIED') from None
    if data.get('ready') is False or 'export' not in data:
        raise ValueError('EXPORT_NOT_READY')
    return data['export']['link']
