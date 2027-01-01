// アプリのアイコンを描いてPNGにする。使い方： node _tools/make-icons.js
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const inPoly = (x, y, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
const S = []; // うしろから順に：[形, 色]。場所は0〜100
const rect = (x, y, w, h, c) => S.push([(a, b) => a >= x && a < x + w && b >= y && b < y + h, c]), poly = (P, c) => S.push([(a, b) => inPoly(a, b, P), c]), disc = (x, y, r, c) => S.push([(a, b) => (a - x) ** 2 + (b - y) ** 2 < r * r, c]);
const Y = [242, 183, 31], Y2 = [216, 154, 16], SKIN = [243, 201, 160], INK = [32, 48, 79];
rect(0, 72, 100, 28, [143, 90, 58]); rect(0, 66, 100, 10, [127, 176, 74]);                       // 土と草
for (let k = 0; k < 10; k++) { rect(k * 10, 76, 10, [3, 6, 2, 5, 3, 7, 2, 4, 6, 3][k], [116, 164, 67]); rect(k * 10 + (k % 3) * 3, 84 + (k % 2) * 7, 5, 4, [165, 108, 72]); }
rect(29, 58, 42, 12, Y); rect(28, 56, 44, 4, [217, 80, 63]);                                       // 体とえり
rect(25, 20, 50, 37, Y); rect(23, 20, 54, 6, Y2); rect(31, 30, 38, 25, SKIN);                      // フードと顔
rect(38, 36, 6, 11, INK); rect(56, 36, 6, 11, INK);                                               // 目
const BG = [169, 216, 230];
function icon(n, round) {
  const raw = Buffer.alloc(n * (n * 4 + 1)), q = 4;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let r = 0, g = 0, b = 0, a = 0;
    for (let i = 0; i < q * q; i++) {
      const u = (x + (i % q + .5) / q) / n * 100, v = (y + (Math.floor(i / q) + .5) / q) / n * 100;
      if (round) { const R = 22, dx = Math.max(R - u, u - 100 + R, 0), dy = Math.max(R - v, v - 100 + R, 0); if (dx * dx + dy * dy > R * R) continue; }
      let c = BG; for (const [f, k] of S) if (f(u, v)) c = k;
      r += c[0]; g += c[1]; b += c[2]; a++;
    }
    const o = y * (n * 4 + 1) + 1 + x * 4; if (a) { raw[o] = r / a; raw[o + 1] = g / a; raw[o + 2] = b / a; raw[o + 3] = a / (q * q) * 255; }
  }
  const chunk = (t, d) => { const h = Buffer.alloc(8), c = Buffer.alloc(4), td = Buffer.concat([Buffer.from(t), d]); h.writeUInt32BE(d.length); h.write(t, 4); c.writeUInt32BE(zlib.crc32(td)); return Buffer.concat([h, d, c]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(n, 0); ih.writeUInt32BE(n, 4); ih[8] = 8; ih[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
const dir = path.resolve(__dirname, '..', 'icons');
for (const [f, n, r] of [['icon-192.png', 192, 1], ['icon-512.png', 512, 1], ['mask-512.png', 512, 0], ['apple-180.png', 180, 0]]) { const d = icon(n, r); fs.writeFileSync(path.join(dir, f), d); console.log(f, d.length); }
