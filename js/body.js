// 主人公の形。1人ぶんを、箱を組み合わせて作る。前は +x、カメラの側は +z
import * as T from 'three';
import { PARTS } from './chara.js';

const shapes = new Map(), shape = (w, h, d) => { const k = `${w},${h},${d}`; if (!shapes.has(k)) shapes.set(k, new T.BoxGeometry(w, h, d)); return shapes.get(k); };
const PX = 0.042, EYES = new T.PlaneGeometry(9 * PX, 4 * PX), MOUTH = new T.PlaneGeometry(9 * PX, 3 * PX);
const INK = { k: '#20304f', w: '#ffffff', r: '#d9503f', b: '#6fc3f5', p: '#f08fb0', n: '#6b4423', y: '#f2b71f' };
// 顔のドット絵（4番から）。上の4行が目、下の3行が口
const FACES = {
  4: '.www.www./.wkw.wkw./.www.www./........./...rrr.../...rkr.../...rrr...',
  5: '........./........./.kkk.kkk./........./...kkkk.b/........b/.........',
  6: 'kkkkkkkkk/.kwk.kwk./.kkk.kkk./........./........./..kkkkk../.........',
  7: '..k...k../.k.k.k.k./........./........./..kkkkk../....rr.../....rr...',
  8: '.nn...nn./kkkkkkkkk/kwkpppkwk/kkkpppkkk/..nnpnn../.nnnnnnn./.........',
  9: '..wwwww../..wbkbw../..wbkbw../..wwwww../........./...kkk.../.........',
  10: 'kkkk.kkkk/k..k.k..k/k.kk.k.kk/k....k.../........./.k.k.k.k./k.k.k.k.k',
  11: '........./..k...k../..k...k../........./...nnn.../...nnn.../.........',
  12: '........./..k...k../..k...k../........./n..n.n..n/nnnnnnnnn/.nnn.nnn.',
  13: 'kk.....kk/.kkk.kkk./........./.kk...kk./........./..kkkkk../.kk...kk.',
  14: 'kkkk.kkkk/kwbk.kwbk/kbbk.kbbk/kbwk.kbwk/p.......p/...kkk.../.........',
  15: '........./.kk...kk./.kk...kk./........./.kkkkkkk./...wkw.../...wkw...',
  16: '........./.kkk.kkk./..b...b../..b...b../b.rrrrr.b/b.r...r.b/.........',
  17: '........./..k...k../..k...k../........./....p..../.k..k..k./..kk.kk..',
  18: '...www.../...wkw.../.ww...ww./.wk...wk./........./..kkkkk../.........',
  19: 'kkkk.kkkk/kkkk.kkkk/........./..k...k../........./...kkk.../.........',
  20: '........./.k.....k./.k....kkk/........./....rr.../....r..../....rr...',
};
const FORM = [[1, 1, 1, 1], [0.94, 0.94, 0.94, 1.42], [0.78, 1.26, 0.8, 1], [1.3, 0.62, 1.3, 1], [1.28, 0.94, 1.34, 1], [0.66, 0.66, 0.66, 1.1]];

/** c は chara と同じ形。できた物と、動かす部品を返す */
export function build(c) {
  const mats = new Map(), m = (col, glow) => { const k = col + (glow || ''); if (!mats.has(k)) mats.set(k, new T.MeshLambertMaterial(glow ? { color: col, emissive: glow } : { color: col })); return mats.get(k); };
  const rain = PARTS.coat.colors[c.coat] === 'rainbow', main = rain ? '#ff8ab0' : PARTS.coat.colors[c.coat], own = (col, v = 1) => { const q = new T.MeshLambertMaterial({ color: new T.Color(col).multiplyScalar(v) }); q.userData.base = q.color.clone(); q.userData.v = v; return q; };
  const C = own(main), C2 = own(main, 0.8), P = m(PARTS.pants.colors[c.pants]), S = m(PARTS.skin.colors[c.skin]), K = m('#20304f'), W = m('#fdf6e6'), R = m('#d9503f'), Y = m('#f2b71f'), N = m('#7d5226'), G = m('#5fa84a'), I = m('#8b95ad'), PK = m('#f08fb0');
  const box = (w, h, d, q, x = 0, y = 0, z = 0) => { const b = new T.Mesh(shape(w, h, d), q); b.position.set(x, y, z); b.castShadow = true; return b; };
  const grp = (x = 0, y = 0, z = 0, ...a) => { const g = new T.Group(); g.position.set(x, y, z); if (a.length) g.add(...a); return g; };
  const ball = (w, h, d, q, x = 0, y = 0, z = 0) => [box(w, h * 0.66, d * 0.66, q, x, y, z), box(w * 0.66, h, d * 0.66, q, x, y, z), box(w * 0.66, h * 0.66, d, q, x, y, z), box(w * 0.88, h * 0.88, d * 0.88, q, x, y, z)]; // 角のとれた玉
  const h = new T.Group(), body = grp(), head = grp(), spin = []; h.add(body); body.add(head);
  // s：顔をはる面（hx＝前、hz＝横、cx＝横の面での顔の中心、fy＝高さ）、頭のてっぺん top、せなか bx,by、腕 ay,az、足 leg
  const s = { hx: 0.3, hz: 0.275, cx: 0.115, fy: 0, top: 0.45, tx: 0, bx: -0.18, by: 0.36, ay: 0.47, az: 0.23, leg: 0.2, lz: 0.1, arm: C2, one: false };
  const torso = (a, trim) => body.add(box(0.44, 0.3, 0.34, a, 0, 0.34, 0), box(0.46, 0.07, 0.36, trim, 0, 0.485, 0));
  const person = (a, b, skin, trim) => { head.position.y = 0.52; torso(a, trim); head.add(box(0.56, 0.44, 0.5, a, -0.02, 0.21, 0), box(0.06, 0.32, 0.4, skin, 0.27, 0.2, 0), box(0.36, 0.3, 0.55, skin, 0.08, 0.19, 0), box(0.6, 0.06, 0.56, b, 0.02, 0.42, 0)); };
  const solo = (o) => { head.position.y = 0.2; Object.assign(s, { one: true, cx: 0.03, tx: 0, ay: 0.44, by: 0.4 }, o); }; // 頭と体が1つのなかま
  const scarf = (w, d, y, x = 0) => head.add(box(w, 0.08, d, C, x, y, 0), box(0.1, 0.2, 0.05, C2, x - w * 0.2, y - 0.11, d / 2 + 0.01));
  const sit = (w, h2, d, q, y = 0) => head.add(box(w, h2, d, q, 0, y + h2 / 2, 0));
  [
    () => person(C, C2, S, m(c.coat === 1 ? '#fdf6e6' : '#d9503f')),
    () => { head.position.y = 0.52; torso(C, I); body.add(box(0.03, 0.14, 0.2, m('#8ff0c0', '#2f9a6a'), 0.225, 0.34, 0)); head.add(box(0.58, 0.42, 0.52, C, 0, 0.22, 0), box(0.03, 0.34, 0.44, m('#dff3f7'), 0.29, 0.22, 0), box(0.42, 0.34, 0.55, m('#dff3f7'), 0.04, 0.22, 0), box(0.05, 0.1, 0.1, R, -0.3, 0.22, 0)); s.arm = I; if (!c.hat) { const q = box(0.1, 0.1, 0.1, m('#ff7a5c', '#8a2010'), 0, 0.62, 0); head.add(box(0.04, 0.16, 0.04, I, 0, 0.5, 0), q); spin.push(t => { q.visible = t % 1 < 0.6; }); } s.cx = 0.04; },
    () => { const g = m('#f2f6ff', '#3a4260'); solo({ hx: 0.28, hz: 0.27, top: 0.74, leg: 0, arm: g }); head.add(box(0.56, 0.52, 0.54, g, 0, 0.38, 0), box(0.44, 0.12, 0.42, g, 0, 0.68, 0)); const fr = [-0.2, 0, 0.2].flatMap(x => [-0.18, 0.18].map(z => box(0.14, 0.2, 0.14, g, x, 0.08, z))); head.add(...fr); scarf(0.6, 0.58, 0.24); s.fy = 0.27; spin.push(t => { head.position.y = 0.26 + Math.sin(t * 3) * 0.05; fr.forEach((q, j) => { q.position.y = 0.08 + Math.sin(t * 7 + j) * 0.03; }); }); },
    () => { solo({ hx: 0.36, hz: 0.36, top: 0.74, az: 0.38, fy: 0.2, bx: -0.34 }); head.add(...ball(0.72, 0.68, 0.72, m('#c9823e'), 0, 0.36, 0), box(0.5, 0.05, 0.5, m('#5f2f1a'), 0, 0.72, 0), box(0.52, 0.14, 0.14, m('#5f2f1a'), 0, 0.66, 0.2)); [[-0.14, 0.1], [0.1, 0.14], [0.05, -0.12], [-0.1, -0.16]].forEach(([x, z]) => head.add(box(0.09, 0.03, 0.06, G, x, 0.76, z))); head.add(box(0.5, 0.03, 0.05, W, 0, 0.755, 0)); scarf(0.66, 0.66, 0.12); },
    () => { solo({ hx: 0.31, hz: 0.31, top: 0.7, az: 0.36, fy: 0.13, bx: -0.3 }); const q = m('#ffd873'); head.add(box(0.72, 0.2, 0.72, q, 0, 0.1, 0), box(0.62, 0.38, 0.62, q, 0, 0.34, 0), box(0.52, 0.14, 0.52, m('#8a4a1c'), 0, 0.59, 0), box(0.1, 0.16, 0.06, m('#8a4a1c'), 0.1, 0.52, 0.29), box(0.06, 0.2, 0.1, m('#8a4a1c'), 0.29, 0.5, -0.12)); if (!c.hat) head.add(box(0.24, 0.08, 0.24, W, 0, 0.7, 0), box(0.14, 0.13, 0.14, R, 0, 0.79, 0)); scarf(0.76, 0.76, 0.06); spin.push((t, o) => { head.rotation.z = Math.sin(t * 12) * (0.02 + o.run * 0.07); }); },
    () => { solo({ hx: 0.36, hz: 0.27, top: 0.66, az: 0.32, fy: 0.02, bx: -0.34 }); const e = m('#ff8a5c'); head.add(box(0.72, 0.36, 0.52, m('#fffaf0'), 0, 0.18, 0), box(0.82, 0.16, 0.56, e, 0, 0.45, 0), box(0.6, 0.1, 0.48, e, 0, 0.56, 0)); for (const x of [-0.26, -0.04, 0.18]) head.add(box(0.07, 0.17, 0.58, W, x, 0.46, 0)); head.add(box(0.2, 0.12, 0.12, R, -0.48, 0.5, 0.11), box(0.2, 0.12, 0.12, R, -0.48, 0.5, -0.11)); scarf(0.74, 0.54, 0.02); },
    () => { solo({ hx: 0.31, hz: 0.31, top: 0.64, az: 0.36, fy: 0.16, bx: -0.3 }); head.add(box(0.62, 0.64, 0.62, m('#fbf7ea'), 0, 0.32, 0)); if (!c.hat) { for (const [x, z] of [[-0.1, 0.05], [0.08, -0.08], [0.05, 0.12]]) head.add(box(0.1, 0.05, 0.08, G, x, 0.67, z)); head.add(box(0.14, 0.08, 0.14, m('#e8c070'), -0.05, 0.69, -0.06)); } scarf(0.65, 0.65, 0.08); spin.push((t, o) => { head.rotation.z = Math.sin(t * 14) * o.run * 0.07; }); },
    () => { const q = own(main); q.transparent = true; q.opacity = 0.82; solo({ hx: 0.34, hz: 0.34, top: 0.62, az: 0.36, leg: 0, fy: 0.19, bx: -0.3 }); head.position.y = 0; head.add(box(0.8, 0.24, 0.8, q, 0, 0.12, 0), box(0.68, 0.3, 0.68, q, 0, 0.38, 0), box(0.44, 0.12, 0.44, q, 0, 0.58, 0), box(0.1, 0.1, 0.05, W, -0.25, 0.47, 0.33), box(0.2, 0.2, 0.2, C2, 0, 0.3, 0)); s.glow = [q]; s.ay = 0.3; spin.push((t, o) => { const k = Math.sin(t * (4 + o.run * 9)) * (0.05 + o.run * 0.09); head.scale.set(s.hs * (1 + k), s.hs * (1 - k), s.hs * (1 + k)); }); },
    () => { head.position.y = 0.52; torso(C, C2); body.add(box(0.03, 0.26, 0.24, W, 0.225, 0.34, 0)); head.add(box(0.46, 0.44, 0.48, C, -0.05, 0.22, 0), box(0.32, 0.26, 0.42, C, 0.2, 0.14, 0), box(0.3, 0.05, 0.44, W, 0.22, 0.02, 0)); for (let j = 0; j < 4; j++) head.add(box(0.12, 0.14, 0.08, R, -0.3 + (j ? 0 : 0.14), 0.44 - j * 0.14, 0)); const tail = grp(-0.2, 0.28, 0, box(0.26, 0.2, 0.22, C, -0.12, 0, 0), box(0.22, 0.13, 0.14, C, -0.32, 0.04, 0), box(0.1, 0.1, 0.06, R, -0.14, 0.14, 0)); body.add(tail); spin.push((t, o) => { tail.rotation.y = Math.sin(t * (3 + o.run * 9)) * 0.35; }); Object.assign(s, { hx: 0.36, hz: 0.24, cx: 0.05 }); },
    () => { solo({ hx: 0.28, hz: 0.28, top: 0.76, az: 0.3, fy: 0.3, lz: 0.13 }); const d = m('#2c3e5c'); head.add(box(0.52, 0.72, 0.54, d, -0.02, 0.38, 0), box(0.06, 0.62, 0.42, W, 0.25, 0.36, 0), box(0.4, 0.34, 0.56, W, 0.05, 0.5, 0), box(0.2, 0.08, 0.16, m('#ff9a2c'), 0.34, 0.4, 0)); s.arm = d; s.feet = m('#ff9a2c'); scarf(0.58, 0.58, 0.28); },
    () => { const g = m('#6fbf4a'); head.position.y = 0.5; torso(C, C2); head.add(box(0.64, 0.38, 0.6, g, 0, 0.2, 0), box(0.04, 0.12, 0.5, m('#f3f0b8'), 0.31, 0.07, 0), box(0.5, 0.12, 0.62, m('#f3f0b8'), 0.06, 0.07, 0)); for (const z of [-0.18, 0.18]) head.add(box(0.2, 0.18, 0.18, g, 0.1, 0.45, z), box(0.04, 0.13, 0.13, W, 0.21, 0.46, z), box(0.03, 0.07, 0.07, K, 0.235, 0.46, z)); s.arm = g; Object.assign(s, { hx: 0.33, hz: 0.31, cx: 0.06, top: 0.4, tx: -0.12 }); },
    () => { const g = m('#7fc27a'); person(g, m('#2f4a3a'), g, m('#e8d48a')); head.add(box(0.66, 0.1, 0.62, m('#2f4a3a'), 0, 0.36, 0), box(0.16, 0.1, 0.24, Y, 0.34, 0.12, 0)); if (!c.hat) head.add(box(0.36, 0.05, 0.36, W, 0, 0.46, 0), box(0.28, 0.06, 0.28, m('#6fc3f5'), 0, 0.47, 0)); body.add(box(0.1, 0.34, 0.38, m('#8a6a3a'), -0.26, 0.36, 0), box(0.47, 0.1, 0.37, C, 0, 0.25, 0)); s.arm = g; s.bx = -0.3; },
    () => { const q = m('#f6faff'); head.position.y = 0.5; body.add(...ball(0.6, 0.48, 0.58, q, 0, 0.28, 0)); head.add(...ball(0.56, 0.5, 0.56, q, 0, 0.22, 0)); body.add(box(0.5, 0.09, 0.5, C, 0, 0.5, 0), box(0.1, 0.22, 0.06, C2, 0.02, 0.4, 0.28)); head.add(box(0.2, 0.07, 0.07, m('#ff8a2c'), 0.36, 0.2, 0)); for (const y of [0.24, 0.36]) body.add(box(0.03, 0.06, 0.06, K, 0.3, y, 0)); s.arm = N; Object.assign(s, { hx: 0.28, hz: 0.28, cx: 0.03, leg: 0.1, bx: -0.26 }); },
    () => { const g = m('#4f9a52'), t2 = m('#f2f6c8'); solo({ hx: 0.25, hz: 0.25, top: 0.84, az: 0.28, fy: 0.34, bx: -0.24, arm: g }); head.add(box(0.5, 0.84, 0.5, g, 0, 0.42, 0)); for (const y of [0.16, 0.34, 0.76]) for (const [x, z] of [[0.26, 0.12], [0.1, 0.26], [-0.16, 0.26], [-0.26, 0], [0.26, -0.16]]) head.add(box(0.05, 0.05, 0.05, t2, x, y, z)); if (!c.hat) head.add(box(0.2, 0.1, 0.2, PK, 0, 0.89, 0), box(0.08, 0.08, 0.08, Y, 0, 0.96, 0)); scarf(0.54, 0.54, 0.24); },
    () => { const a = m('#c98a46'), b = m('#fbe9c4'); solo({ hx: 0.2, hz: 0.34, cx: 0, top: 0.76, az: 0.36, fy: 0.2, bx: -0.2 }); head.add(box(0.36, 0.52, 0.62, a, 0, 0.28, 0), box(0.36, 0.26, 0.72, a, 0, 0.6, 0), box(0.4, 0.44, 0.54, b, 0, 0.29, 0), box(0.4, 0.18, 0.62, b, 0, 0.59, 0), box(0.28, 0.4, 0.66, b, 0, 0.3, 0)); scarf(0.42, 0.68, 0.06); },
    () => { solo({ hx: 0.33, hz: 0.33, top: 0.66, az: 0.37, fy: 0.16, bx: -0.3 }); head.add(box(0.62, 0.62, 0.62, C, 0, 0.35, 0), box(0.04, 0.46, 0.5, m('#cfeff5', '#2a4a55'), 0.31, 0.38, 0), box(0.46, 0.46, 0.65, m('#cfeff5', '#2a4a55'), 0.03, 0.38, 0), box(0.05, 0.05, 0.05, R, 0.32, 0.09, 0.15), box(0.05, 0.05, 0.05, Y, 0.32, 0.09, 0)); if (!c.hat) for (const z of [-1, 1]) { const q = box(0.03, 0.34, 0.03, I, 0, 0.8, z * 0.1); q.rotation.x = z * 0.5; head.add(q); } },
    () => { const g = m('#9fe08a'); head.position.y = 0.5; torso(C, m('#d8dfea')); head.add(box(0.62, 0.34, 0.6, g, -0.02, 0.32, 0), box(0.44, 0.2, 0.44, g, 0.02, 0.12, 0), box(0.3, 0.1, 0.3, g, -0.04, 0.52, 0)); if (!c.hat) for (const z of [-0.16, 0.16]) head.add(box(0.03, 0.2, 0.03, g, 0, 0.62, z), box(0.09, 0.09, 0.09, m('#ffe08a', '#a07010'), 0, 0.74, z)); s.arm = g; Object.assign(s, { hx: 0.295, hz: 0.305, cx: 0.06, fy: 0.08, top: 0.54 }); },
    () => { solo({ hx: 0.375, hz: 0.365, top: 0.76, az: 0.37, fy: 0.24, leg: 0, bx: -0.34 }); head.position.y = 0; head.add(...ball(0.74, 0.78, 0.74, C, 0, 0.38, 0), box(0.04, 0.34, 0.44, m('#fff3e0'), 0.35, 0.42, 0), box(0.44, 0.34, 0.72, m('#fff3e0'), 0.03, 0.42, 0), box(0.04, 0.05, 0.3, Y, 0.37, 0.16, 0), box(0.3, 0.05, 0.04, Y, 0, 0.16, 0.37)); s.ay = 0.3; spin.push((t, o) => { head.rotation.z = Math.sin(t * (2.5 + o.run * 9)) * (0.08 + o.run * 0.2); }); },
    () => { const q = m('#fdfdf8'); solo({ hx: 0.3, hz: 0.28, cx: 0.01, top: 0.76, az: 0.3, fy: 0.16, bx: -0.3 }); head.add(box(0.78, 0.24, 0.5, q, 0, 0.14, 0), box(0.6, 0.24, 0.5, q, 0, 0.36, 0), box(0.42, 0.18, 0.48, q, 0, 0.55, 0), box(0.24, 0.12, 0.44, q, 0, 0.69, 0), box(0.44, 0.34, 0.54, q, 0, 0.36, 0), box(0.34, 0.22, 0.58, m('#22302a'), 0, 0.1, 0)); scarf(0.5, 0.58, 0.02); },
    () => { const q = m('#e8604c'); solo({ hx: 0.32, hz: 0.32, top: 0.76, az: 0.3, fy: 0.27, leg: 0, arm: q }); head.add(...ball(0.64, 0.6, 0.64, q, 0, 0.46, 0), box(0.16, 0.12, 0.12, m('#ffb09a'), 0.36, 0.28, 0)); const lg = []; for (const x of [-0.22, 0, 0.22]) for (const z of [-0.2, 0.2]) { const l = grp(x, 0.18, z, box(0.13, 0.34, 0.13, q, 0, -0.17, 0), box(0.06, 0.06, 0.14, m('#ffb09a'), 0, -0.32, 0)); lg.push(l); head.add(l); } spin.push((t, o) => lg.forEach((l, j) => { l.rotation.z = Math.sin(t * (4 + o.run * 12) + j * 1.7) * (0.15 + o.run * 0.5); })); if (!c.hat) head.add(box(0.56, 0.09, 0.66, C, 0, 0.7, 0), box(0.12, 0.08, 0.2, C2, -0.3, 0.72, 0.16)); else scarf(0.6, 0.6, 0.2); },
    () => { const q = m('#fbfbf6'); solo({ hx: 0.29, hz: 0.29, top: 0.68, az: 0.33, fy: 0.19, bx: -0.3 }); head.add(box(0.58, 0.66, 0.4, q, 0, 0.35, 0), box(0.4, 0.66, 0.58, q, 0, 0.35, 0), box(0.52, 0.66, 0.52, q, 0, 0.35, 0), box(0.24, 0.02, 0.24, m('#b08a5a'), 0, 0.69, 0)); const tl = grp(-0.24, 0.62, 0.16, box(0.03, 0.5, 0.24, q, -0.06, -0.25, 0), box(0.03, 0.02, 0.24, I, -0.06, -0.36, 0)); head.add(tl); spin.push((t, o) => { tl.rotation.z = -0.2 - o.run * 0.9 + Math.sin(t * 9) * 0.12; }); scarf(0.6, 0.6, 0.08); },
    () => { const q = m('#efe6cc'), d = m('#cbbf9c'); person(q, q, q, d); for (const y of [0.02, 0.38]) head.add(box(0.6, 0.03, 0.58, d, 0, y, 0)); for (const y of [0.26, 0.36]) body.add(box(0.46, 0.03, 0.36, d, 0, y, 0)); body.add(box(0.46, 0.08, 0.37, C, 0, 0.47, 0)); const e = grp(-0.28, 0.5, 0.1, box(0.5, 0.07, 0.02, q, -0.25, 0, 0)); body.add(e); spin.push((t, o) => { e.rotation.z = 0.9 - o.run * 0.9 + Math.sin(t * 10) * 0.15; }); s.arm = q; },
    () => { const g = m('#4f9a3c'), d = m('#25602c'); solo({ hx: 0.36, hz: 0.36, top: 0.76, az: 0.38, fy: 0.2, bx: -0.34 }); head.add(...ball(0.72, 0.74, 0.72, g, 0, 0.37, 0)); for (const x of [-0.24, 0.27]) head.add(box(0.07, 0.5, 0.66, d, x, 0.37, 0)); for (const z of [-0.23, 0.23]) head.add(box(0.66, 0.5, 0.07, d, 0, 0.37, z)); head.add(box(0.04, 0.34, 0.44, m('#f26a5a'), 0.35, 0.38, 0), box(0.44, 0.34, 0.73, m('#f26a5a'), 0.03, 0.38, 0)); if (!c.hat) head.add(box(0.05, 0.14, 0.05, d, 0, 0.8, 0), box(0.14, 0.04, 0.05, d, 0.06, 0.86, 0)); scarf(0.68, 0.68, 0.1); },
    () => { const q = m('#dc9a48'); solo({ hx: 0.38, hz: 0.38, top: 0.78, az: 0.4, fy: 0.36, bx: -0.36 }); head.add(box(0.7, 0.16, 0.7, q, 0, 0.1, 0), box(0.76, 0.1, 0.76, m('#6b3a20'), 0, 0.22, 0), box(0.82, 0.05, 0.82, m('#ffcf3f'), 0, 0.29, 0), box(0.8, 0.05, 0.8, m('#7fc24a'), 0, 0.34, 0), box(0.76, 0.3, 0.76, q, 0, 0.53, 0), box(0.6, 0.12, 0.6, q, 0, 0.72, 0)); for (const [x, z] of [[-0.18, 0.1], [0.1, 0.18], [0.16, -0.1], [-0.08, -0.16]]) head.add(box(0.07, 0.03, 0.04, W, x, 0.79, z)); scarf(0.72, 0.72, 0.03); },
    () => { const q = m('#c89a5e'), d = m('#a87c44'); head.position.y = 0.5; torso(q, C); body.add(box(0.1, 0.31, 0.35, d, 0, 0.34, 0)); head.add(box(0.6, 0.48, 0.58, q, 0, 0.23, 0), box(0.04, 0.34, 0.42, S, 0.29, 0.2, 0), box(0.42, 0.34, 0.6, S, 0.05, 0.2, 0), box(0.62, 0.02, 0.1, W, 0, 0.475, 0)); for (const z of [-1, 1]) { const f = box(0.5, 0.02, 0.24, d, 0, 0.53, z * 0.37); f.rotation.x = z * 0.5; if (!c.hat) head.add(f); } s.arm = q; Object.assign(s, { hx: 0.31, hz: 0.3, cx: 0.05, top: 0.47 }); },
    () => { solo({ hx: 0.28, hz: 0.27, top: 0.74, az: 0.3, fy: 0.3, bx: -0.34, arm: W }); head.add(box(0.72, 0.36, 0.52, W, -0.08, 0.2, 0), box(0.44, 0.46, 0.5, W, 0.05, 0.5, 0), box(0.16, 0.09, 0.14, Y, 0.35, 0.42, 0), box(0.08, 0.14, 0.1, R, 0.31, 0.29, 0)); const tl = grp(-0.42, 0.3, 0, box(0.12, 0.34, 0.1, W, 0, 0.1, 0), box(0.12, 0.26, 0.1, C, -0.1, 0.06, 0)); head.add(tl); if (!c.hat) head.add(box(0.12, 0.14, 0.08, R, 0.16, 0.79, 0), box(0.12, 0.18, 0.08, R, 0.03, 0.8, 0), box(0.1, 0.1, 0.08, R, -0.09, 0.77, 0)); s.feet = Y; spin.push((t, o) => { tl.rotation.z = Math.sin(t * 8) * 0.2; head.position.x = Math.max(0, Math.sin(t * (4 + o.run * 12))) * 0.07; }); scarf(0.48, 0.54, 0.24, 0.04); },
    () => { const y = m('#ffe04a'), e = m('#7a5a20'); solo({ hx: 0.24, hz: 0.24, cx: 0.02, top: 0.86, az: 0.27, fy: 0.3, bx: -0.24, arm: y }); head.add(box(0.48, 0.5, 0.46, y, 0, 0.44, 0), box(0.4, 0.2, 0.4, y, 0.06, 0.1, 0), box(0.36, 0.16, 0.36, y, 0.04, 0.74, 0), box(0.16, 0.1, 0.16, e, 0.1, 0.86, 0)); for (const z of [-1, 1]) { const q = box(0.22, 0.3, 0.05, y, 0, 0.2, z * 0.27); q.rotation.x = -z * 0.5; head.add(q); } scarf(0.5, 0.48, 0.24); },
    () => { person(C, C2, C, K); head.add(box(0.03, 0.16, 0.42, S, 0.295, 0.27, 0), box(0.38, 0.16, 0.57, S, 0.08, 0.27, 0), box(0.59, 0.07, 0.56, R, 0, 0.38, 0)); const r = grp(-0.3, 0.38, 0, box(0.32, 0.05, 0.02, R, -0.16, 0, 0.06), box(0.26, 0.05, 0.02, R, -0.13, -0.05, -0.06)); head.add(r); spin.push((t, o) => { r.rotation.z = 0.7 - o.run * 0.7 + Math.sin(t * 11) * 0.15; }); s.hx = 0.312; s.hz = 0.288; },
  ][c.kind]();

  // 顔。前と、両横の3か所に同じ物をつける。d は手前にどれだけ出すか
  const eyes = [], eye = m('#20304f'), cream = m('#fdf6e6');
  const face = (at, y, w, t, q, d = 0) => { const a = [box(w, t, 0.02, q, s.cx + at, y + s.fy, s.hz + 0.008 + d), box(w, t, 0.02, q, s.cx + at, y + s.fy, -s.hz - 0.008 - d), box(0.02, t, w, q, s.hx + 0.005 + d, y + s.fy, at * 1.2)]; head.add(...a); if (q === eye) eyes.push(...a); };
  if (FACES[c.face]) {
    const rows = FACES[c.face].split('/'); [[0, 4, EYES, 0.25], [4, 7, MOUTH, 0.103]].forEach(([a, b, geo, y]) => {
      const cv = document.createElement('canvas'); cv.width = 9; cv.height = b - a; const g = cv.getContext('2d'); rows.slice(a, b).forEach((r, j) => [...r].forEach((ch, i) => { if (INK[ch]) { g.fillStyle = INK[ch]; g.fillRect(i, j, 1, 1); } }));
      const t = new T.CanvasTexture(cv); t.magFilter = t.minFilter = T.NearestFilter; t.generateMipmaps = false; t.colorSpace = T.SRGBColorSpace; const q = new T.MeshLambertMaterial({ map: t, alphaTest: 0.5 }), p = [new T.Mesh(geo, q), new T.Mesh(geo, q), new T.Mesh(geo, q)];
      p[0].position.set(s.cx, y + s.fy, s.hz + 0.014); p[1].position.set(s.cx, y + s.fy, -s.hz - 0.014); p[1].rotation.y = Math.PI; p[2].position.set(s.hx + 0.016, y + s.fy, 0); p[2].rotation.y = Math.PI / 2; head.add(...p); if (!a && c.face !== 6 && c.face !== 8) eyes.push(...p);
    });
  } else {
    for (const z of [-0.075, 0.075]) {
      if (c.face === 1) face(z, 0.22, 0.1, 0.035, eye); else if (c.face === 2) { face(z, 0.18, 0.07, 0.09, eye); face(z, 0.26, 0.11, 0.03, eye); }
      else if (c.face === 3) { face(z, 0.2, 0.135, 0.14, eye); face(z, 0.2, 0.095, 0.1, cream, 0.008); face(z, 0.19, 0.045, 0.07, eye, 0.016); } else face(z, 0.2, 0.07, 0.12, eye);
    }
    if (c.face === 1) face(0, 0.1, 0.1, 0.04, m('#b5483a'));
  }

  // ぼうし。y=0 が頭のてっぺん
  const hat = grp(s.tx, s.top, 0), put = (...a) => hat.add(...a), two = f => { f(-1); f(1); }; head.add(hat);
  [
    () => {},
    () => two(z => put(box(0.1, 0.38, 0.13, C, -0.04, 0.18, z * 0.14), box(0.02, 0.28, 0.06, PK, 0.02, 0.17, z * 0.14))),
    () => two(z => put(box(0.12, 0.1, 0.18, C, 0, 0.04, z * 0.16), box(0.12, 0.09, 0.09, C, 0, 0.13, z * 0.18), box(0.02, 0.08, 0.08, PK, 0.065, 0.05, z * 0.16))),
    () => two(z => put(box(0.12, 0.12, 0.12, W, 0, 0.05, z * 0.17), box(0.07, 0.14, 0.07, W, 0.02, 0.17, z * 0.19))),
    () => two(z => put(box(0.1, 0.2, 0.16, PK, 0.04, 0.09, z * 0.15), box(0.1, 0.1, 0.1, PK, 0.04, 0.09, z * 0.05))),
    () => two(z => { put(box(0.44, 0.1, 0.05, Y, 0, 0.04, z * 0.19), box(0.05, 0.1, 0.42, Y, z * 0.2, 0.04, 0)); two(t => put(box(0.08, 0.12, 0.08, Y, t * 0.18, 0.14, z * 0.17))); }),
    () => put(box(0.62, 0.05, 0.5, m('#ffffff'), 0, 0.02, 0), box(0.44, 0.05, 0.64, m('#ffffff'), 0.04, 0.02, 0), ...ball(0.26, 0.16, 0.26, m('#ffb52c'), 0.03, 0.09, 0)),
    () => { const q = m('#3a2418'); put(...ball(0.92, 0.66, 0.86, q, -0.06, 0.2, 0)); },
    () => put(box(0.5, 0.05, 0.46, m('#2a2a33'), -0.05, 0.01, 0), box(0.2, 0.1, 0.12, m('#2a2a33'), -0.16, 0.08, 0), box(0.34, 0.09, 0.1, m('#2a2a33'), 0, 0.16, 0), box(0.05, 0.11, 0.12, W, -0.12, 0.15, 0)),
    () => put(box(0.74, 0.05, 0.7, m('#2a2a33'), 0, 0.02, 0), box(0.44, 0.42, 0.42, m('#2a2a33'), 0, 0.25, 0), box(0.46, 0.09, 0.44, R, 0, 0.1, 0)),
    () => { const q = grp(0, 0.24, 0, box(0.72, 0.03, 0.1, R, 0, 0, 0), box(0.1, 0.03, 0.72, Y, 0, 0, 0)); put(box(0.5, 0.1, 0.48, C, 0, 0.04, 0), box(0.04, 0.16, 0.04, I, 0, 0.16, 0), q); spin.push((t, o) => { q.rotation.y = t * (o.air ? 26 : 5 + o.run * 9); }); },
    () => { const y = m('#ffe04a'); put(box(0.14, 0.12, 0.14, y, 0, 0.12, 0), box(0.07, 0.1, 0.07, N, 0, 0.22, 0)); for (let j = 0; j < 4; j++) { const q = grp(0, 0.1, 0, box(0.34, 0.05, 0.15, y, 0.2, -0.02, 0), box(0.05, 0.2, 0.14, y, 0.36, -0.1, 0)); q.rotation.y = j * Math.PI / 2 + 0.78; put(q); } },
    () => put(box(0.3, 0.14, 0.3, m('#d89a52'), 0, 0.06, 0), box(0.46, 0.12, 0.46, W, 0, 0.18, 0), box(0.34, 0.11, 0.34, W, 0.02, 0.29, 0), box(0.2, 0.1, 0.2, W, 0, 0.39, 0), box(0.08, 0.09, 0.08, W, 0.03, 0.47, 0)),
    () => { const q = m('#8a5a30'); put(box(0.5, 0.14, 0.48, q, 0, 0.06, 0), box(0.37, 0.13, 0.35, q, 0.02, 0.18, 0), box(0.22, 0.12, 0.22, q, -0.01, 0.29, 0), box(0.09, 0.1, 0.09, q, 0.04, 0.38, 0)); const f = grp(0, 0.5, 0, box(0.04, 0.04, 0.04, K, 0.24, 0, 0), box(0.04, 0.04, 0.04, K, -0.2, 0.06, 0.1)); put(f); spin.push(t => { f.rotation.y = t * 5; f.position.y = 0.42 + Math.sin(t * 9) * 0.05; }); },
    () => { const q = grp(0, 0.16, 0, box(0.26, 0.04, 0.18, G, 0.14, 0.03, 0), box(0.26, 0.04, 0.18, G, -0.14, 0.03, 0)); put(box(0.05, 0.18, 0.05, G, 0, 0.08, 0), q); spin.push((t, o) => { q.rotation.z = Math.sin(t * (3 + o.run * 10)) * 0.25; }); },
    () => { const b = m('#5aa0d8'), tl = grp(-0.28, 0.16, 0, box(0.14, 0.28, 0.05, b, -0.06, 0, 0)); put(box(0.56, 0.24, 0.2, b, 0.02, 0.15, 0), box(0.5, 0.08, 0.21, W, 0.03, 0.07, 0), box(0.06, 0.07, 0.22, K, 0.2, 0.19, 0), box(0.2, 0.1, 0.05, b, 0, 0.3, 0), tl); spin.push(t => { tl.rotation.y = Math.sin(t * 13) * 0.6; }); },
    () => { put(box(0.5, 0.1, 0.46, m('#f6d48a'), 0, 0.05, 0), box(0.5, 0.05, 0.46, R, 0, 0.12, 0), box(0.5, 0.1, 0.46, W, 0, 0.19, 0), ...ball(0.16, 0.16, 0.16, R, 0.1, 0.31, 0.06), box(0.04, 0.2, 0.04, m('#6fc3f5'), -0.12, 0.33, 0)); const f = box(0.06, 0.09, 0.06, m('#ffb03c', '#ff7a1c'), -0.12, 0.47, 0); put(f); spin.push(t => { f.scale.y = 1 + 0.35 * Math.sin(t * 20); }); },
    () => { const q = new T.MeshLambertMaterial({ color: '#fff3b8', emissive: '#ffc42c' }); put(box(0.16, 0.12, 0.16, I, 0, 0.05, 0), ...ball(0.34, 0.36, 0.34, q, 0, 0.28, 0)); spin.push((t, o) => { q.emissiveIntensity = o.act || t % 3 < 1.6 ? 1 : 0.1; }); },
    () => { const q = new T.MeshLambertMaterial({ color: '#ff4a3c', emissive: '#ff2010' }), b = grp(0, 0.17, 0, box(0.28, 0.2, 0.1, q, 0, 0, 0), box(0.1, 0.06, 0.28, W, 0, 0.1, 0)); put(box(0.36, 0.08, 0.34, K, 0, 0.04, 0), box(0.24, 0.24, 0.24, q, 0, 0.18, 0), b); spin.push(t => { b.rotation.y = t * 7; q.emissiveIntensity = 0.4 + 0.6 * Math.max(0, Math.sin(t * 12)); }); },
    () => { ['#ff5c8a', '#ffb03c', '#ffe04a', '#7fd06a', '#5aa0f0'].forEach((q, j) => put(box(0.12, [0.2, 0.3, 0.36, 0.3, 0.2][j], 0.1, m(q), 0.23 - j * 0.115, [0.08, 0.13, 0.16, 0.13, 0.08][j], 0))); },
    () => { const l = grp(0, 0.24, 0, box(0.54, 0.04, 0.54, I, 0, 0, 0), box(0.1, 0.07, 0.1, K, 0, 0.05, 0)); put(box(0.56, 0.22, 0.56, m('#c9503c'), 0, 0.1, 0), box(0.12, 0.05, 0.84, K, 0, 0.16, 0), l); spin.push((t, o) => { l.position.y = 0.24 + Math.abs(Math.sin(t * 13)) * (0.02 + o.run * 0.07) + (o.air ? 0.12 : 0); l.rotation.z = Math.sin(t * 17) * 0.08; }); },
    () => { const y = m('#ffe04a'), b = grp(0, 0, 0, ...ball(0.34, 0.3, 0.3, y, 0, 0.15, 0), box(0.1, 0.06, 0.1, m('#ff8a2c'), 0.19, 0.15, 0), box(0.04, 0.06, 0.24, K, 0.13, 0.21, 0)), w = [-1, 1].map(z => { const q = grp(-0.03, 0.17, z * 0.14, box(0.16, 0.04, 0.14, y, 0, 0, z * 0.07)); b.add(q); return q; }); put(b); spin.push((t, o) => { b.position.y = Math.abs(Math.sin(t * 6)) * 0.04 + (o.air ? 0.08 : 0); w.forEach((q, j) => { q.rotation.x = (j ? -1 : 1) * (o.air ? Math.sin(t * 34) * 0.9 : 0.5); }); }); },
    () => { const q = grp(0, 0, 0, box(0.02, 0.5, 0.02, W, 0, 0.25, 0), ...ball(0.4, 0.46, 0.4, C, 0, 0.7, 0), box(0.06, 0.05, 0.06, C2, 0, 0.46, 0), box(0.06, 0.1, 0.06, W, 0.12, 0.8, 0.14)); put(q); spin.push((t, o) => { q.rotation.z = Math.sin(t * 2) * 0.1 + o.run * 0.45; }); },
    () => { const q = m('#ffe88a', '#c08a10'), r = grp(0, 0.2, 0); two(z => r.add(box(0.44, 0.06, 0.07, q, 0, 0, z * 0.2), box(0.07, 0.06, 0.34, q, z * 0.2, 0, 0))); put(r); spin.push(t => { r.position.y = 0.2 + Math.sin(t * 3) * 0.04; }); },
    () => put(box(0.62, 0.11, 0.58, W, 0, 0.04, 0), box(0.5, 0.16, 0.46, R, 0, 0.17, 0), box(0.34, 0.14, 0.32, R, -0.06, 0.31, 0), box(0.2, 0.1, 0.18, R, -0.17, 0.41, 0), box(0.14, 0.14, 0.14, W, -0.3, 0.4, 0)),
  ][c.hat]();

  // せなか。x=0 がせなかの面で、-x がうしろ
  const back = grp(s.bx, s.by, 0), bak = (...a) => back.add(...a); body.add(back);
  const wings = (q, bat) => { const w = [-1, 1].map(z => { const g = grp(-0.06, 0.1, z * 0.1, box(0.05, 0.2, 0.3, q, -0.02, 0.04, z * 0.16), box(0.05, bat ? 0.1 : 0.16, 0.26, q, -0.05, bat ? 0.14 : 0.1, z * 0.4), box(0.05, bat ? 0.2 : 0.1, bat ? 0.06 : 0.2, q, -0.05, bat ? -0.04 : -0.06, z * (bat ? 0.3 : 0.24))); bak(g); return g; }); spin.push((t, o) => w.forEach((g, j) => { const z = j ? 1 : -1; g.rotation.y = z * -0.75; g.rotation.x = -z * (0.25 + Math.sin(t * (o.air ? 24 : 3)) * (o.air ? 0.6 : 0.12)); })); };
  [
    () => {},
    () => { const q = grp(-0.04, 0.16, 0, box(0.04, 0.46, 0.5, c.coat === 1 ? m('#3b86c9') : R, -0.02, -0.23, 0), box(0.1, 0.08, 0.42, Y, 0.02, 0, 0)); bak(q); spin.push((t, o) => { q.rotation.z = -0.12 - o.run * 0.75 - (o.air ? 0.5 : 0) + Math.sin(t * 9) * (0.04 + o.run * 0.1); }); },
    () => wings(m('#ffffff', '#3a4254')),
    () => wings(m('#4a3560'), true),
    () => bak(box(0.24, 0.4, 0.38, R, -0.13, 0.02, 0), box(0.26, 0.22, 0.4, m('#a83a2e'), -0.13, 0.12, 0), box(0.03, 0.06, 0.08, Y, -0.27, 0.02, 0)),
    () => { const fl = []; for (const z of [-0.12, 0.12]) { const f = grp(-0.14, -0.2, z, box(0.13, 0.2, 0.13, m('#ff8a2c', '#ff5a1c'), 0, -0.1, 0), box(0.07, 0.14, 0.07, m('#fff3b8', '#ffd05a'), 0, -0.24, 0)); fl.push(f); bak(box(0.2, 0.36, 0.2, I, -0.14, 0.02, z), box(0.14, 0.12, 0.14, R, -0.14, 0.26, z), f); } spin.push((t, o) => fl.forEach((f, j) => { f.visible = o.air || o.rush; f.scale.y = 1 + 0.4 * Math.sin(t * 40 + j); })); },
    () => { bak(...ball(0.3, 0.5, 0.5, m('#4f8a4a'), -0.08, 0.02, 0), box(0.06, 0.16, 0.16, m('#9ac65c'), -0.22, 0.02, 0)); two(z => bak(box(0.05, 0.1, 0.1, m('#9ac65c'), -0.2, 0.02 + z * 0.15, 0), box(0.05, 0.1, 0.1, m('#9ac65c'), -0.2, 0.02, z * 0.16))); },
    () => { const o2 = m('#e8903c'), q = grp(0, -0.12, 0, box(0.2, 0.16, 0.16, o2, -0.1, 0.02, 0), box(0.28, 0.24, 0.24, o2, -0.3, 0.12, 0), box(0.16, 0.18, 0.18, W, -0.46, 0.2, 0)); bak(q); spin.push((t, o) => { q.rotation.y = Math.sin(t * (4 + o.run * 9)) * 0.45; q.rotation.z = Math.sin(t * 3) * 0.1; }); },
    () => { const q = grp(-0.1, 0.02, 0, box(0.2, 0.06, 0.06, Y, 0, 0, 0), box(0.06, 0.2, 0.24, Y, -0.12, 0, 0.17), box(0.06, 0.2, 0.24, Y, -0.12, 0, -0.17)); bak(q); spin.push((t, o) => { q.rotation.x = t * (2 + o.run * 10); }); },
    () => bak(box(0.2, 0.36, 0.08, m('#5d7690'), -0.1, 0.04, 0), box(0.14, 0.18, 0.08, m('#5d7690'), -0.24, -0.04, 0), box(0.1, 0.12, 0.07, m('#5d7690'), -0.14, 0.26, 0)),
    () => { const g = grp(-0.1, 0.04, 0, box(0.1, 0.34, 0.4, m('#c8552c'), 0, -0.16, 0), box(0.1, 0.2, 0.3, m('#c8552c'), 0, 0.06, 0), box(0.06, 0.5, 0.07, N, 0, 0.38, 0), box(0.08, 0.14, 0.12, K, 0, 0.68, 0), box(0.02, 0.14, 0.14, K, -0.055, -0.06, 0), box(0.02, 0.5, 0.03, W, -0.06, 0.12, 0)); g.rotation.x = 0.55; bak(g); },
    () => { two(z => bak(box(0.1, 0.28, 0.26, PK, -0.08, 0.04, z * 0.24), box(0.08, 0.3, 0.1, PK, -0.06, -0.2, z * 0.12))); bak(box(0.14, 0.15, 0.15, m('#d9608c'), -0.09, 0.02, 0)); },
    () => { const q = grp(-0.18, 0.02, 0, box(0.34, 0.28, 0.32, m('#7a5bb0'), 0, 0.14, 0), box(0.24, 0.06, 0.22, m('#9d80cf'), 0, 0.3, 0)); two(z => q.add(box(0.1, 0.11, 0.02, W, z * 0.08, 0.17, 0.165), box(0.05, 0.06, 0.02, K, z * 0.08, 0.16, 0.175))); bak(q, box(0.3, 0.06, 0.4, R, -0.12, -0.01, 0)); spin.push((t, o) => { q.position.y = 0.02 + Math.abs(Math.sin(t * (4 + o.run * 10))) * 0.05; q.rotation.z = Math.sin(t * 5) * 0.1; }); },
    () => { const g = grp(-0.12, 0.1, 0, box(0.04, 1, 0.04, m('#e8d0a0'), 0, 0, 0), box(0.2, 0.18, 0.2, m('#8a7a6a'), 0, 0.34, 0), ...ball(0.24, 0.22, 0.24, m('#f6ecc8'), 0, 0.14, 0), box(0.16, 0.22, 0.16, m('#d89a52'), 0, -0.08, 0)); g.rotation.x = 0.35; bak(g); },
  ][c.back]();

  // 足と腕、もちもの
  const limb = (w, l, q, x, y, z) => grp(x, y, z, box(w, l, w, q, 0, -l / 2, 0));
  const legs = [1, -1].map(z => { const g = s.leg ? limb(0.17, s.leg, s.feet || P, 0, s.leg, z * s.lz) : grp(); if (s.feet) g.add(box(0.26, 0.05, 0.2, s.feet, 0.06, -s.leg + 0.025, 0)); return g; }), arms = [1, -1].map(z => limb(0.13, 0.26, s.arm, 0, s.ay, z * s.az)); body.add(...legs, ...arms);
  const tool = grp(0, -0.25, 0), hold = (...a) => tool.add(...a), stick = (l, q, w = 0.05) => hold(box(l, w, w, q, l / 2 - 0.04, 0, 0)); arms[0].add(tool);
  const fish = m('#5aa0d8'), yel = m('#ffe04a');
  [
    () => { stick(0.36, N); hold(box(0.14, 0.26, 0.17, I, 0.36, 0, 0)); },
    () => { stick(0.38, Y); hold(box(0.2, 0.24, 0.24, R, 0.42, 0, 0), box(0.22, 0.09, 0.26, Y, 0.42, 0.16, 0), box(0.22, 0.09, 0.26, Y, 0.42, -0.16, 0)); },
    () => { stick(0.5, W, 0.09); hold(box(0.2, 0.1, 0.1, m('#a8d878'), 0.52, 0, 0), box(0.28, 0.08, 0.05, G, 0.72, 0.05, 0.04), box(0.28, 0.08, 0.05, G, 0.7, -0.05, -0.04)); },
    () => hold(box(0.44, 0.18, 0.18, W, 0.2, 0, 0), box(0.14, 0.1, 0.1, W, 0.48, 0, 0), box(0.2, 0.2, 0.06, G, -0.1, 0.02, 0), box(0.2, 0.06, 0.2, G, -0.1, 0.02, 0)),
    () => { stick(0.36, N); hold(box(0.36, 0.06, 0.36, m('#3c4258'), 0.5, 0, 0), box(0.28, 0.03, 0.28, m('#20242f'), 0.5, 0.035, 0), box(0.16, 0.02, 0.18, W, 0.5, 0.055, 0), box(0.07, 0.03, 0.07, Y, 0.5, 0.07, 0)); },
    () => { stick(0.62, G, 0.13); hold(box(0.12, 0.1, 0.1, m('#f3c9a0'), 0.62, 0, 0), box(0.08, 0.05, 0.05, K, 0.7, 0, 0), box(0.1, 0.14, 0.14, PK, -0.06, 0, 0)); },
    () => hold(box(0.44, 0.2, 0.1, fish, 0.28, 0, 0), box(0.4, 0.06, 0.11, W, 0.29, -0.07, 0), box(0.12, 0.28, 0.05, fish, 0.02, 0, 0), box(0.05, 0.05, 0.12, K, 0.42, 0.04, 0)),
    () => hold(box(0.24, 0.12, 0.12, yel, 0.12, 0, 0), box(0.2, 0.12, 0.12, yel, 0.3, 0.06, 0), box(0.14, 0.1, 0.1, yel, 0.42, 0.14, 0), box(0.06, 0.07, 0.07, N, 0.48, 0.2, 0)),
    () => { stick(0.42, N, 0.06); hold(box(0.2, 0.3, 0.09, C, 0.42, 0, 0), box(0.22, 0.38, 0.09, C, 0.6, 0, 0), box(0.12, 0.12, 0.1, K, 0.5, 0, 0), box(0.56, 0.02, 0.1, W, 0.3, 0, 0), box(0.1, 0.1, 0.06, K, -0.06, 0, 0)); },
    () => { stick(0.18, R, 0.07); for (let j = 0; j < 5; j++) hold(box(0.44, 0.07 + j * 0.004, 0.05, j % 2 ? m('#dfe4ee') : m('#ffffff'), 0.36, (j - 2) * 0.07, (j % 2) * 0.05)); },
    () => { stick(0.46, N); hold(box(0.09, 0.3, 0.09, I, 0.42, 0, 0), box(0.08, 0.12, 0.07, I, 0.37, 0.2, 0), box(0.08, 0.12, 0.07, I, 0.37, -0.2, 0)); },
    () => { stick(0.72, m('#d89a52'), 0.13); for (const x of [0.12, 0.3, 0.48]) hold(box(0.05, 0.02, 0.14, m('#f6dca0'), x, 0.065, 0)); },
    () => { stick(0.34, W, 0.04); hold(box(0.3, 0.3, 0.08, PK, 0.46, 0, 0), box(0.38, 0.18, 0.08, PK, 0.46, 0, 0), box(0.18, 0.38, 0.08, PK, 0.46, 0, 0), box(0.2, 0.05, 0.1, W, 0.46, 0.07, 0), box(0.05, 0.2, 0.1, W, 0.4, 0, 0), box(0.14, 0.05, 0.1, W, 0.46, -0.07, 0)); },
    () => { stick(0.5, N); hold(box(0.1, 0.14, 0.14, R, 0.48, 0, 0), box(0.24, 0.3, 0.16, m('#e0b860'), 0.62, 0, 0)); },
    () => { stick(0.24, K, 0.08); hold(...ball(0.18, 0.18, 0.18, I, 0.26, 0, 0), box(0.04, 0.1, 0.1, Y, 0.17, 0, 0)); },
    () => { stick(0.3, I); hold(box(0.24, 0.26, 0.12, W, 0.4, 0, 0), box(0.06, 0.3, 0.14, R, 0.28, 0, 0)); for (let j = 0; j < 4; j++) hold(box(0.16, 0.055, 0.1, W, 0.58, 0.1 - j * 0.066, 0)); hold(box(0.1, 0.14, 0.1, W, 0.38, 0.18, 0)); },
  ][c.tool]();

  const [fx, fy, fz, hs] = FORM[c.form]; s.hs = s.one ? 1 + (hs - 1) * 0.5 : hs; head.scale.setScalar(s.hs);
  return { h, body, head, legs, arms, eyes, spin, form: [fx, fy, fz], rain, glow: [C, C2, ...(s.glow || [])] };
}
/** 使い終わったら片づける（形は使い回すので、色と絵だけ） */
export function free(o) { o.traverse(q => { if (q.material) { q.material.map?.dispose(); q.material.dispose(); } }); }
