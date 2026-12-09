import { spawn } from 'node:child_process';

const CROP_SCRIPT = `
import io, json, sys
from PIL import Image, ImageOps

box = json.loads(sys.argv[1])
mime = sys.argv[2]
raw = sys.stdin.buffer.read()
img = Image.open(io.BytesIO(raw))
if img.width * img.height > 16000000:
    raise ValueError("IMAGE_DIMENSIONS_INVALID")
img = ImageOps.exif_transpose(img)
w, h = img.size
x0 = max(0, min(w - 1, int(round(box['x'] * w))))
y0 = max(0, min(h - 1, int(round(box['y'] * h))))
cw = max(16, int(round(box['w'] * w)))
ch = max(16, int(round(box['h'] * h)))
x1 = max(x0 + 1, min(w, x0 + cw))
y1 = max(y0 + 1, min(h, y0 + ch))
cropped = img.crop((x0, y0, x1, y1))
fmt = 'PNG' if mime == 'image/png' else ('WEBP' if mime == 'image/webp' else 'JPEG')
if fmt == 'JPEG' and cropped.mode in ('RGBA', 'LA', 'P'):
    cropped = cropped.convert('RGB')
out = io.BytesIO()
cropped.save(out, format=fmt, quality=92)
sys.stdout.buffer.write(out.getvalue())
`;

export function parseFocusBox(raw) {
  if (!raw) return null;
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    const x = Number(parsed?.x);
    const y = Number(parsed?.y);
    const w = Number(parsed?.w ?? parsed?.width);
    const h = Number(parsed?.h ?? parsed?.height);
    if (![x, y, w, h].every(Number.isFinite)) return null;
    if (w <= 0.05 || h <= 0.05 || (w >= 0.99 && h >= 0.99)) return null;
    return {
      x: Math.max(0, Math.min(0.95, x)),
      y: Math.max(0, Math.min(0.95, y)),
      w: Math.max(0.05, Math.min(1, w)),
      h: Math.max(0.05, Math.min(1, h)),
    };
  } catch {
    return null;
  }
}

export function cropBufferToFocus(buffer, mime, rawFocusBox) {
  const box = parseFocusBox(rawFocusBox);
  if (!box) return Promise.resolve(buffer);
  return new Promise((resolve) => {
    const child = spawn('python3', ['-c', CROP_SCRIPT, JSON.stringify(box), mime]);
    const timeout = setTimeout(() => child.kill('SIGKILL'), 5000);
    const chunks = [];
    child.stdout.on('data', (c) => chunks.push(c));
    child.on('error', () => { clearTimeout(timeout); resolve(buffer); });
    child.on('close', (code) => {
      clearTimeout(timeout);
      const out = code === 0 ? Buffer.concat(chunks) : null;
      resolve(out?.length ? out : buffer);
    });
    child.stdin.on('error', () => resolve(buffer));
    child.stdin.end(buffer);
  });
}
