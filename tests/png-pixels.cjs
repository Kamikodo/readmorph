'use strict';
// Minimal PNG reader for test screenshots (8-bit RGB/RGBA, not interlaced): returns {width,height,at(x,y)->[r,g,b,a]}.
const zlib = require('node:zlib');
function readPNG(buf) {
  let o = 8, width, height, depth, type; const idat = [];
  while (o < buf.length) { const len = buf.readUInt32BE(o), kind = buf.toString('latin1', o + 4, o + 8), data = buf.subarray(o + 8, o + 8 + len);
    if (kind === 'IHDR') { width = data.readUInt32BE(0); height = data.readUInt32BE(4); depth = data[8]; type = data[9]; if (data[12]) throw Error('interlaced PNG'); }
    else if (kind === 'IDAT') idat.push(data); else if (kind === 'IEND') break; o += 12 + len; }
  if (depth !== 8 || (type !== 2 && type !== 6)) throw Error('unsupported PNG ' + depth + '/' + type);
  const bpp = type === 6 ? 4 : 3, stride = width * bpp, raw = zlib.inflateSync(Buffer.concat(idat)), px = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) { const f = raw[y * (stride + 1)], line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)), out = px.subarray(y * stride, (y + 1) * stride), up = y ? px.subarray((y - 1) * stride, y * stride) : null;
    for (let x = 0; x < stride; x++) { const a = x >= bpp ? out[x - bpp] : 0, b = up ? up[x] : 0, c = up && x >= bpp ? up[x - bpp] : 0; let v = line[x];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1; else if (f === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      out[x] = v & 255; } }
  return { width, height, at: (x, y) => { const i = y * stride + x * bpp; return [px[i], px[i + 1], px[i + 2], bpp === 4 ? px[i + 3] : 255]; } };
}
const dist = (a, b) => Math.max(...[0, 1, 2].map(i => Math.abs(a[i] - b[i])));
module.exports = { readPNG, dist };
