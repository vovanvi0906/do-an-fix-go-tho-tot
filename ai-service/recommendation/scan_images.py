"""Bounded image input for public object scan. Other AI functions keep their decoder."""
import io
import time
import ipaddress
import os
import socket
import ssl
import http.client
from urllib.parse import urlsplit, urljoin
import cv2
import numpy as np
from PIL import Image, ImageOps, UnidentifiedImageError

MAX_BYTES=10*1024*1024
MAX_PIXELS=16_000_000
ALLOWED_FORMATS={'JPEG','PNG','WEBP'}
class ScanImageError(ValueError): pass

def validate_url(url):
    try:
        u=urlsplit(url)
        allowed={h.strip().lower() for h in os.environ.get('AI_IMAGE_ALLOWED_HOSTS','res.cloudinary.com').split(',') if h.strip()}
        if u.scheme!='https' or not u.hostname or u.username or u.password or u.port not in (None,443) or u.hostname.lower() not in allowed:
            raise ScanImageError('IMAGE_URL_NOT_ALLOWED')
        addresses=socket.getaddrinfo(u.hostname,443,type=socket.SOCK_STREAM)
        if not addresses or any(not ipaddress.ip_address(a[4][0]).is_global for a in addresses):
            raise ScanImageError('IMAGE_URL_NOT_PUBLIC')
        return u,addresses[0][4][0]
    except (ValueError,OSError) as exc:
        if isinstance(exc,ScanImageError):raise
        raise ScanImageError('IMAGE_URL_INVALID') from None

def fetch_image(url):
    for _ in range(4):
        u,ip=validate_url(url)
        # Connect to the already validated IP; TLS still verifies the original hostname.
        conn=http.client.HTTPSConnection(u.hostname,443,timeout=8)
        sock=socket.create_connection((ip,443),timeout=8)
        conn.sock=ssl.create_default_context().wrap_socket(sock,server_hostname=u.hostname)
        try:
            conn.request('GET',u.path+('?' + u.query if u.query else ''),headers={'User-Agent':'FixGo-ObjectScan/1'})
            response=conn.getresponse()
            if response.status in (301,302,303,307,308):
                url=urljoin(url,response.getheader('Location',''));continue
            if response.status!=200:raise ScanImageError('IMAGE_FETCH_FAILED')
            if response.getheader('Content-Length') and int(response.getheader('Content-Length'))>MAX_BYTES:raise ScanImageError('IMAGE_TOO_LARGE')
            if response.getheader('Content-Type','').split(';')[0].lower() not in {'image/jpeg','image/png','image/webp'}:raise ScanImageError('IMAGE_FORMAT_INVALID')
            deadline=time.monotonic()+8
            chunks=[];size=0
            while True:
                if time.monotonic()>deadline:raise ScanImageError('IMAGE_FETCH_TIMEOUT')
                chunk=response.read1(min(65536,MAX_BYTES+1-size))
                if not chunk:break
                size+=len(chunk)
                if size>MAX_BYTES:raise ScanImageError('IMAGE_TOO_LARGE')
                chunks.append(chunk)
            return b''.join(chunks)
        finally: conn.close()
    raise ScanImageError('IMAGE_REDIRECT_LIMIT')

def decode_scan_image(value, content_type=None):
    try:
        raw=value if isinstance(value,bytes) else fetch_image(value) if isinstance(value,str) else None
        if not raw or len(raw)>MAX_BYTES:raise ScanImageError('IMAGE_SIZE_INVALID')
        with Image.open(io.BytesIO(raw)) as image:
            if image.format not in ALLOWED_FORMATS:raise ScanImageError('IMAGE_FORMAT_INVALID')
            if content_type and {'JPEG':'image/jpeg','PNG':'image/png','WEBP':'image/webp'}[image.format] != content_type:
                raise ScanImageError('IMAGE_MIME_MISMATCH')
            if image.width*image.height>MAX_PIXELS or min(image.size)<32:raise ScanImageError('IMAGE_DIMENSIONS_INVALID')
            image=ImageOps.exif_transpose(image).convert('RGB')
            # Bound compute while retaining aspect ratio before CLIP's own transform.
            image.thumbnail((1600,1600))
            rgb=np.array(image)
        gray=cv2.cvtColor(rgb,cv2.COLOR_RGB2GRAY)
        if float(gray.mean())<12:raise ScanImageError('IMAGE_TOO_DARK')
        if float(cv2.Laplacian(gray,cv2.CV_64F).var())<2:raise ScanImageError('IMAGE_TOO_BLURRY')
        return cv2.cvtColor(rgb,cv2.COLOR_RGB2BGR)
    except ScanImageError:raise
    except Exception:raise ScanImageError('IMAGE_INVALID') from None
