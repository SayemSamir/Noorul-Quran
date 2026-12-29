import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

const CRC32_TABLE = (() => {
  let c;
  const table = [];
  for (let n = 0; n < 256; n++) {
    c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC32_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 1);
  }
  return ~c >>> 0;
}

function createChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  const typeAndData = Buffer.concat([typeBuf, data]);
  crcBuf.writeUInt32BE(crc32(typeAndData), 0);
  return Buffer.concat([len, typeAndData, crcBuf]);
}

function writePng(filePath, width, height, pixelFn) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8; // bit depth
  ihdrData[9] = 6; // RGBA
  ihdrData[10] = 0;
  ihdrData[11] = 0;
  ihdrData[12] = 0;
  const ihdrChunk = createChunk('IHDR', ihdrData);

  const rowSize = width * 4 + 1;
  const rawData = Buffer.alloc(height * rowSize);
  for (let y = 0; y < height; y++) {
    rawData[y * rowSize] = 0; // filter none
    for (let x = 0; x < width; x++) {
      const idx = y * rowSize + 1 + x * 4;
      const [r, g, b, a] = pixelFn(x, y, width, height);
      rawData[idx] = r;
      rawData[idx + 1] = g;
      rawData[idx + 2] = b;
      rawData[idx + 3] = a;
    }
  }
  const compressed = zlib.deflateSync(rawData);
  const idatChunk = createChunk('IDAT', compressed);
  const iendChunk = createChunk('IEND', Buffer.alloc(0));

  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]));
}

// Colors
// Emerald Green: #052e24 -> [5, 46, 36]
// Gold: #d6b36a -> [214, 179, 106]
// Light Gold: #f3e5ab -> [243, 229, 171]
// Dark Emerald: #021a14 -> [2, 26, 20]

function renderIcon(type, x, y, size) {
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2;
  const dx = x - cx;
  const dy = y - cy;
  const dist = Math.sqrt(dx * dx + dy * dy);

  // Background
  if (type === 'background') {
    return [5, 46, 36, 255];
  }

  // Check if inside circle for round or square with rounded corners
  const isRound = type === 'round';
  if (isRound && dist > r - 1) {
    return [0, 0, 0, 0]; // Transparent outside circle
  }

  // Base background for square/round
  let baseColor = [5, 46, 36, 255]; // Emerald
  if (isRound || type === 'square') {
    // Subtle radial gradient or border ring
    if (dist > r * 0.88 && dist <= r) {
      return [214, 179, 106, 255]; // Gold outer border ring
    }
    if (dist > r * 0.85 && dist <= r * 0.88) {
      return [2, 26, 20, 255]; // Dark inner ring
    }
  }

  // Foreground emblem (Rehal / Open Quran Book / Star motif)
  // Scaled to fit within 66% safe zone so Android masks never clip it
  const emblemRadius = r * 0.58;
  
  // Outer glowing circle for emblem
  if (dist <= emblemRadius && dist > emblemRadius - size * 0.02) {
    return [214, 179, 106, 255]; // Gold ring
  }

  // Rehal X shape (two crossing book stand legs)
  const normX = dx / emblemRadius;
  const normY = dy / emblemRadius;
  
  // Diagonal lines for Rehal X
  const lineThick = 0.18;
  const onDiag1 = Math.abs(normX - normY) < lineThick && Math.abs(normX + normY) < 0.8;
  const onDiag2 = Math.abs(normX + normY) < lineThick && Math.abs(normX - normY) < 0.8;

  // Open Quran book pages in center (diamond/shield shape)
  const inBookCenter = Math.abs(normX) < 0.45 && Math.abs(normY) < 0.35;
  const bookCenterLine = Math.abs(normX) < 0.04;

  if (inBookCenter) {
    if (bookCenterLine) {
      return [5, 46, 36, 255]; // Spine binding in emerald
    }
    return [243, 229, 171, 255]; // Light gold pages
  }

  if (onDiag1 || onDiag2) {
    if (dist < emblemRadius * 0.85) {
      return [214, 179, 106, 255]; // Gold Rehal legs
    }
  }

  // Center star / crescent dot
  if (dist < size * 0.06) {
    return [214, 179, 106, 255];
  }

  // If foreground-only, return transparent outside emblem/background elements
  if (type === 'foreground') {
    if (dist <= emblemRadius || (Math.abs(normX - normY) < lineThick && Math.abs(normX + normY) < 0.8) || (Math.abs(normX + normY) < lineThick && Math.abs(normX - normY) < 0.8) || (Math.abs(normX) < 0.45 && Math.abs(normY) < 0.35)) {
      if (inBookCenter) return [243, 229, 171, 255];
      return [214, 179, 106, 255];
    }
    return [0, 0, 0, 0];
  }

  return baseColor;
}

const densities = [
  { name: 'mdpi', size: 48, adaptiveSize: 108 },
  { name: 'hdpi', size: 72, adaptiveSize: 162 },
  { name: 'xhdpi', size: 96, adaptiveSize: 216 },
  { name: 'xxhdpi', size: 144, adaptiveSize: 324 },
  { name: 'xxxhdpi', size: 192, adaptiveSize: 432 },
];

densities.forEach(d => {
  const dir = path.join('icons', `mipmap-${d.name}`);
  
  // 1. ic_launcher.png (Square with rounded appearance)
  writePng(path.join(dir, 'ic_launcher.png'), d.size, d.size, (x, y, w, h) => renderIcon('square', x, y, w));
  
  // 2. ic_launcher_round.png (Circular masked)
  writePng(path.join(dir, 'ic_launcher_round.png'), d.size, d.size, (x, y, w, h) => renderIcon('round', x, y, w));
  
  // 3. ic_launcher_foreground.png (Adaptive foreground)
  writePng(path.join(dir, 'ic_launcher_foreground.png'), d.adaptiveSize, d.adaptiveSize, (x, y, w, h) => renderIcon('foreground', x, y, w));
  
  // 4. ic_launcher_background.png (Adaptive background)
  writePng(path.join(dir, 'ic_launcher_background.png'), d.adaptiveSize, d.adaptiveSize, (x, y, w, h) => renderIcon('background', x, y, w));

  console.log(`Generated crystal-clear icons for ${d.name}`);
});

console.log('All launcher icons generated successfully!');
