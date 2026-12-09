"""Seekable bounded range reader for public annotation ZIP metadata."""
from collections import OrderedDict
import io
import boto3
from botocore import UNSIGNED
from botocore.config import Config


class S3RangeReader(io.RawIOBase):
    def __init__(self, bucket, key, block_size=262144):
        self.client = boto3.client('s3', config=Config(signature_version=UNSIGNED,
                                   connect_timeout=10, read_timeout=20, retries={'max_attempts': 1}))
        self.bucket, self.key, self.block_size = bucket, key, block_size
        self.metadata = self.client.head_object(Bucket=bucket, Key=key)
        self.size, self.position = self.metadata['ContentLength'], 0
        self.cache, self.transferred = OrderedDict(), 0

    def seekable(self):
        return True

    def readable(self):
        return True

    def tell(self):
        return self.position

    def seek(self, offset, whence=0):
        if whence not in [0, 1, 2]:
            raise ValueError('INVALID_SEEK_ORIGIN')
        self.position = offset + [0, self.position, self.size][whence]
        if self.position < 0:
            raise ValueError('NEGATIVE_SEEK')
        return self.position

    def block(self, index):
        if index not in self.cache:
            start = index * self.block_size
            end = min(self.size - 1, start + self.block_size - 1)
            response = self.client.get_object(Bucket=self.bucket, Key=self.key, Range=f'bytes={start}-{end}')
            self.cache[index] = response['Body'].read()
            self.transferred += len(self.cache[index])
            while len(self.cache) > 8:
                self.cache.popitem(last=False)
        return self.cache[index]

    def read(self, size=-1):
        size = self.size - self.position if size < 0 else min(size, self.size - self.position)
        chunks = []
        while size > 0:
            data = self.block(self.position // self.block_size)
            offset = self.position % self.block_size
            chunk = data[offset:offset + size]
            if not chunk:
                raise OSError('TRUNCATED_RANGE_RESPONSE')
            chunks.append(chunk)
            self.position += len(chunk)
            size -= len(chunk)
        return b''.join(chunks)
