import { Readable, Writable } from 'node:stream';
import { avatarStorage, workerFaceStorage, incidentStorage, cloudinary } from './cloudinary.config';

jest.mock('dotenv/config', () => ({}));
afterEach(() => jest.restoreAllMocks());

test.each([[avatarStorage, 'fixgo/avatars', 500], [workerFaceStorage, 'fixgo/worker-faces', 800],
  [incidentStorage, 'fixgo/incidents', 1200]])('Cloudinary storage keeps Multer metadata and transform contract', async (storage, folder, width) => {
  const uploaded = { secure_url: 'https://res.cloudinary.com/qa/image/upload/qa.png', public_id: 'qa/model-free-file', bytes: 13 };
  const upload = jest.spyOn(cloudinary.uploader, 'upload_stream').mockImplementation((options, callback) => new Writable({
    write(_chunk, _encoding, done) { done(); },
    final(done) { callback(null, uploaded); done(); },
  }));
  const result = await new Promise((resolve, reject) => storage._handleFile({}, { stream: Readable.from(Buffer.from('synthetic-qa')) },
    (error, file) => error ? reject(error) : resolve(file)));
  expect(upload).toHaveBeenCalledWith(expect.objectContaining({ folder, allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
    transformation: [expect.objectContaining({ width, height: width })] }), expect.any(Function));
  expect(result).toEqual({ path: uploaded.secure_url, filename: uploaded.public_id, size: uploaded.bytes });
});

test('Cloudinary storage propagates provider errors and removes the same public ID', async () => {
  const failure = new Error('synthetic-provider-failure');
  jest.spyOn(cloudinary.uploader, 'upload_stream').mockImplementation((_options, callback) => new Writable({
    write(_chunk, _encoding, done) { done(); }, final(done) { callback(failure); done(); },
  }));
  await expect(new Promise((resolve, reject) => incidentStorage._handleFile({}, { stream: Readable.from('synthetic') },
    (error, file) => error ? reject(error) : resolve(file)))).rejects.toThrow('synthetic-provider-failure');
  const destroy = jest.spyOn(cloudinary.uploader, 'destroy').mockImplementation((_name, _options, callback) => callback(null));
  await new Promise((resolve, reject) => incidentStorage._removeFile({}, { filename: 'qa/upload-id' }, error => error ? reject(error) : resolve()));
  expect(destroy).toHaveBeenCalledWith('qa/upload-id', expect.any(Object), expect.any(Function));
});
