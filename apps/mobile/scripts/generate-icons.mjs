import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const assetsDir = path.resolve(import.meta.dirname, '..', 'assets');

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgbaBuffer) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0;
    rgbaBuffer.copy(raw, rowStart + 1, y * stride, (y + 1) * stride);
  }

  const compressed = zlib.deflateSync(raw, { level: 6 });
  return Buffer.concat([
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function sdRoundedRect(px, py, bx, by, r) {
  const qx = Math.abs(px) - bx + r;
  const qy = Math.abs(py) - by + r;
  return (
    Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) +
    Math.min(Math.max(qx, qy), 0) -
    r
  );
}

function isInsideCameraLogo(nx, ny) {
  // Rounded camera body shifted slightly left
  const bodyDist = sdRoundedRect(nx + 0.14, ny, 0.44, 0.36, 0.14);
  const onBodyRing = bodyDist <= 0 && bodyDist >= -0.14;

  // Camera lens trapezoid on the right
  const inLensX = nx >= 0.36 && nx <= 0.72;
  const lensHalfH = lerp(0.11, 0.27, clamp01((nx - 0.36) / 0.36));
  const onLens = inLensX && Math.abs(ny) <= lensHalfH;

  // Smile arc inside
  const smileY = 0.06 + (nx + 0.14) * (nx + 0.14) * 1.1;
  const onSmile =
    Math.abs(nx + 0.14) <= 0.18 && Math.abs(ny - smileY) <= 0.042;

  return { onLogo: onBodyRing || onLens, onSmile };
}

function renderIcon({ size, transparentBg = false, monochrome = false, bgOnly = false }) {
  const buf = Buffer.alloc(size * size * 4);
  const cx = size / 2;
  const cy = size / 2;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const nx = (x - cx) / (size * 0.44);
      const ny = (y - cy) / (size * 0.44);
      const dist = Math.hypot(nx, ny);

      const glow = clamp01(1 - dist * 0.75);
      let r = Math.round(lerp(13, 36, glow * 0.6));
      let g = Math.round(lerp(11, 20, glow * 0.6));
      let b = Math.round(lerp(18, 48, glow * 0.6));
      let a = transparentBg ? 0 : 255;

      if (!bgOnly) {
        const { onLogo, onSmile } = isInsideCameraLogo(nx, ny);
        if (onLogo) {
          const gradT = clamp01((nx + ny + 1.1) / 2.2);
          if (monochrome) {
            r = 255;
            g = 255;
            b = 255;
          } else {
            // #8B5CF6 -> #FF4D9D
            r = Math.round(lerp(139, 255, gradT));
            g = Math.round(lerp(92, 77, gradT));
            b = Math.round(lerp(246, 157, gradT));
          }
          a = 255;
        } else if (onSmile) {
          r = 255;
          g = 255;
          b = 255;
          a = 255;
        }
      }

      buf[idx] = r;
      buf[idx + 1] = g;
      buf[idx + 2] = b;
      buf[idx + 3] = a;
    }
  }

  return encodePng(size, size, buf);
}

fs.mkdirSync(assetsDir, { recursive: true });
fs.writeFileSync(path.join(assetsDir, 'icon.png'), renderIcon({ size: 512 }));
fs.writeFileSync(path.join(assetsDir, 'splash-icon.png'), renderIcon({ size: 512, transparentBg: true }));
fs.writeFileSync(path.join(assetsDir, 'android-icon-foreground.png'), renderIcon({ size: 512, transparentBg: true }));
fs.writeFileSync(path.join(assetsDir, 'android-icon-background.png'), renderIcon({ size: 512, bgOnly: true }));
fs.writeFileSync(path.join(assetsDir, 'android-icon-monochrome.png'), renderIcon({ size: 512, transparentBg: true, monochrome: true }));
fs.writeFileSync(path.join(assetsDir, 'favicon.png'), renderIcon({ size: 64 }));
console.log('Generated ISHQYA branded PNG assets in', assetsDir);
