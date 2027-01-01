// 絵。ルールは core.js にあり、ここは見た目だけ
import * as T from 'three';
import { H } from './stage.js';
import { PH } from './core.js';
import { chara } from './chara.js';
import { build, free } from './body.js';
import { Deco } from './deco.js';

const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
/** 16×16のドット絵を作る */
function pix(seed, draw) {
  const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d'), R = rnd(seed);
  draw((x, y, col, w = 1, h = 1) => { g.fillStyle = col; g.fillRect(x, y, w, h); }, R);
  const t = new T.CanvasTexture(c); t.magFilter = T.NearestFilter; t.minFilter = T.LinearMipmapLinearFilter; t.colorSpace = T.SRGBColorSpace; return new T.MeshLambertMaterial({ map: t });
}
const noise = (cols, n = 2) => (p, R) => { for (let y = 0; y < 16; y += n) for (let x = 0; x < 16; x += n) p(x, y, cols[Math.floor(R() * cols.length)], n, n); };
const DIRT = ['#9a6240', '#8f5a3a', '#a56c48', '#865234'], LEAF = ['#7fb04a', '#8cbc52', '#74a443', '#9ac65c'], ROCK = ['#6d7690', '#657089', '#78829c', '#5d667f'];
const mat = c => new T.MeshLambertMaterial({ color: c });
const shapes = new Map(), shape = (w, h, d) => { const k = `${w},${h},${d}`; if (!shapes.has(k)) shapes.set(k, new T.BoxGeometry(w, h, d)); return shapes.get(k); }; // 同じ大きさの箱は使い回す
const spike = new T.ConeGeometry(0.13, 0.32, 4);
const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const b = new T.Mesh(shape(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; return b; };

export class View {
  constructor(canvas) {
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
    const s = this.scene = new T.Scene(); s.background = new T.Color('#a9d8e6'); s.fog = new T.Fog('#c3e2e4', 34, 95);
    this.cam = new T.PerspectiveCamera(30, 1, 1, 160); this.cx = 8;
    s.add(this.hemi = new T.HemisphereLight('#eaf6ff', '#a88560', 1.9));
    const sun = this.sun = new T.DirectionalLight('#fff0cf', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 14, bottom: -12, near: 1, far: 60 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; s.add(sun, sun.target);
    s.add(this.lamp = new T.PointLight('#ffd9a0', 0, 11, 1.4)); this.deco = new Deco(s); this.squash = 0;
    this.materials(); this.hero(); this.world = new T.Group(); s.add(this.world); this.foeM = new Map(); this.shade = new T.Color(); this.t = 0; this.shake = 0;
    this.bits = new T.InstancedMesh(new T.BoxGeometry(0.2, 0.2, 0.2), mat('#fff'), 140); this.bits.frustumCulled = false; this.bit = []; s.add(this.bits); this.bits.setColorAt(0, new T.Color());
    this.aim = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(1.04, 1.04, 1.04)), new T.LineBasicMaterial({ color: '#fff4c2' })); s.add(this.aim);
    this.ghost = new T.Mesh(new T.BoxGeometry(0.96, 0.96, 0.96), new T.MeshBasicMaterial({ color: '#5fb4f5', transparent: true, opacity: 0.34, depthWrite: false })); s.add(this.ghost);
    // いちばん早かった時の自分（うすい影）
    const see = new T.MeshBasicMaterial({ color: '#eaf6ff', transparent: true, opacity: 0.3, depthWrite: false }), rv = this.rival = new T.Group(); rv.add(box(0.42, 0.46, 0.34, see, 0, 0.25, 0), box(0.56, 0.44, 0.5, see, 0, 0.72, 0)); rv.traverse(o => { o.castShadow = false; }); rv.visible = false; s.add(rv);
    this.resize(); addEventListener('resize', () => this.resize());
  }
  materials() {
    const dirt = pix(3, noise(DIRT)), turfs = new Map();
    this.turf = (cols = LEAF) => { const k = cols.join(); if (!turfs.has(k)) { const top = pix(5, noise(cols)), side = pix(9, (p, R) => { noise(DIRT)(p, R); for (let x = 0; x < 16; x += 2) p(x, 0, cols[Math.floor(R() * 4)], 2, 2 + 2 * Math.floor(R() * 3)); }); turfs.set(k, [side, side, top, dirt, side, side]); } return turfs.get(k); };
    const ice = pix(41, (p, R) => { noise(['#a9dcf2', '#9fd4ee', '#b6e4f6'], 4)(p, R); p(0, 0, '#eafaff', 16, 2); p(0, 15, '#6fb0d4', 16, 1); for (const [x, y] of [[3, 5], [4, 4], [5, 3], [9, 11], [10, 10], [11, 9], [12, 8]]) p(x, y, '#f4fdff', 1, 1); });
    const rock = pix(11, (p, R) => { noise(ROCK, 4)(p, R); p(0, 0, '#8b95ad', 16, 1); p(0, 15, '#4b5268', 16, 1); p(15, 0, '#4b5268', 1, 16); p(0, 0, '#8b95ad', 1, 15); });
    const wood = pix(13, (p, R) => { for (let y = 0; y < 16; y += 4) { p(0, y, ['#c08a4a', '#b78042', '#c89353'][Math.floor(R() * 3)], 16, 4); p(0, y + 3, '#99672f', 16, 1); } for (let i = 0; i < 16; i++) { p(i, i, '#8a5b2a', 2, 1); } p(0, 0, '#7d5226', 16, 2); p(0, 14, '#7d5226', 16, 2); p(0, 0, '#7d5226', 2, 16); p(14, 0, '#7d5226', 2, 16); });
    const ore = pix(17, (p, R) => { noise(['#5b4f86', '#544879', '#645893'])(p, R); for (const [x, y] of [[3, 3], [10, 2], [6, 8], [11, 10], [2, 11]]) { p(x, y, '#ffd75a', 3, 3); p(x, y, '#fff3b8', 1, 1); p(x + 2, y + 2, '#d99a1c', 1, 1); } });
    const spring = pix(19, (p) => { p(0, 0, '#8a3a30', 16, 16); p(0, 0, '#ff7a5c', 16, 4); p(0, 4, '#c9503c', 16, 1); for (const y of [6, 9, 12]) p(2, y, '#e4e8f0', 12, 1); p(0, 14, '#5b2620', 16, 2); });
    const crumb = pix(23, (p, R) => { noise(['#d8bd86', '#cdb07a', '#e0c792'], 4)(p, R); p(0, 15, '#9c8150', 16, 1); for (const [x, y] of [[3, 1], [4, 3], [5, 5], [11, 2], [10, 4], [12, 6], [7, 9], [8, 11]]) p(x, y, '#8a7044', 1, 2); });
    const crack = pix(29, (p, R) => { noise(['#8d8a86', '#827f7c', '#98958f'], 4)(p, R); for (const [x, y, w, h] of [[7, 0, 1, 5], [5, 5, 3, 1], [4, 6, 1, 4], [8, 5, 4, 1], [11, 6, 1, 6], [2, 10, 3, 1], [7, 9, 1, 7]]) p(x, y, '#3d3b3a', w, h); });
    const bomb = pix(31, (p) => { p(0, 0, '#3a3f55', 16, 16); p(0, 0, '#2a2e40', 16, 2); p(0, 14, '#2a2e40', 16, 2); p(0, 6, '#f2b71f', 16, 4); for (let x = 0; x < 16; x += 4) p(x, 6, '#20304f', 2, 4); p(7, 2, '#ff7a5c', 2, 3); });
    this.kinds = { J: spring, F: crumb, L: pix(37, (p, R) => { noise(['#d9503f', '#cf4838'], 4)(p, R); p(0, 0, '#8a2f26', 16, 2); p(0, 14, '#8a2f26', 16, 2); p(6, 5, '#f2b71f', 4, 4); p(7, 9, '#f2b71f', 2, 3); }), K: crack, X: bomb, I: ice, grass: this.turf(), dirt, S: rock, B: wood, G: ore };
    this.cube = new T.BoxGeometry(1, 1, 1);
    this.bitCol = { '#': ['#9a6240', '#7fb04a'], B: ['#c08a4a', '#7d5226'], G: ['#ffd75a', '#5b4f86'], X: ['#3a3f55', '#f2b71f'], K: ['#8d8a86', '#6b6865'], F: ['#d8bd86', '#9c8150'], ice: ['#eafaff', '#a9dcf2', '#6fb0d4'], water: ['#5fb4f5', '#eafaff'], fire: ['#ff7a3c', '#ffd05a', '#fff3b8'], boom: ['#ff7a5c', '#ffd75a', '#fff3b8', '#8d8a86'], heart: ['#ff7a5c', '#fdf6e6'], star: ['#ffd75a', '#fff3b8'], foe: ['#7a5bb0', '#9d80cf'], t1: ['#ffd75a', '#fff3b8'], t2: ['#ff5c7a', '#ffb0c4'], t3: ['#bfeaff', '#eafaff', '#8fd0f5'], t4: ['#ff5c5c', '#ffb03c', '#ffe04a', '#7fd06a', '#5aa0f0', '#a07ae0'], t5: ['#ff7a3c', '#ffd05a'], t6: ['#ffb7d0', '#ffd9e6'], t7: ['#ffffff', '#dff3ff'], party: ['#ffd75a', '#d9503f', '#3b86c9', '#7fb04a', '#fdf6e6'] };
  }
  /** 主人公：えらんだ物を組み合わせて作る（形は body.js） */
  hero() {
    if (this.h) { this.scene.remove(this.h); free(this.h); }
    const q = this.me = build(chara); this.h = q.h; this.hBody = q.body; this.legs = q.legs; this.arms = q.arms; this.eyes = q.eyes; this.scene.add(q.h);
  }
  /** えらぶ画面の小さな絵。本物の画面のすみに1つずつかいて、写しとる（次の1コマで上からかき直されるので、見えない） */
  thumb(k, n) {
    const id = `${k}${n}`, keep = this.pics ??= new Map(); if (keep.has(id)) return keep.get(id);
    const base = { kind: 0, face: 0, hat: 0, back: 0, tool: 0, form: 0, coat: 0, pants: 0, skin: 0, [k]: n }, q = build(base), px = 76, r = this.r, pr = r.getPixelRatio(), s = this.booth ??= (() => { const s = new T.Scene(), l = new T.DirectionalLight('#fff6e0', 2.4); l.position.set(3, 5, 6); s.background = new T.Color('#cfe3ee'); s.add(new T.HemisphereLight('#ffffff', '#c8a890', 2.1), l); return s; })();
    for (const f of q.spin) f(0.4, { run: 0, air: false, rush: false, act: false }); q.h.rotation.y = k === 'back' ? 0.9 : k === 'tool' ? 0 : -0.6; if (k === 'tool') { q.body.children.forEach(o => { o.visible = o === q.arms[0]; }); q.arms[0].children[0].visible = false; q.arms[0].rotation.z = 0.5; } q.body.scale.set(...q.form); s.add(q.h);
    const [x, y, d] = { kind: [0, 0.55, 2.9], face: [0.08, 0.76, 1.7], hat: [0, 0.98, 2.5], back: [-0.05, 0.56, 2.9], tool: [0.4, 0.36, 2.1], form: [0, 0.6, 3.2] }[k], c = this.eyeCam ??= new T.PerspectiveCamera(28, 1, 0.1, 20); c.position.set(x, y + 0.25 + (id === 'hat22' ? 0.2 : 0), d * (id === 'hat22' ? 1.5 : id === 'hat7' ? 1.2 : k === 'tool' ? 1.12 : 1)); c.lookAt(x, y, 0);
    const sh = r.shadowMap.enabled; r.shadowMap.autoUpdate = false; r.setViewport(0, 0, px, px); r.setScissor(0, 0, px, px); r.setScissorTest(true); r.render(s, c); r.setScissorTest(false); r.setViewport(0, 0, innerWidth, innerHeight); r.shadowMap.autoUpdate = sh;
    const e = document.createElement('canvas'), w = Math.floor(px * pr); e.width = e.height = px * 1.5; e.getContext('2d').drawImage(r.domElement, 0, r.domElement.height - w, w, w, 0, 0, e.width, e.height); s.remove(q.h); free(q.h);
    const u = e.toDataURL(); keep.set(id, u); return u;
  }
  /** えらんだ時に、主人公がやって見せる */
  show(k) { this.demo = { k, t: k === 'dance' ? 3.2 : k === 'trail' ? 1.6 : 0.5 }; if (k !== 'dance' && k !== 'trail') this.squash = 0.18; }
  /** おどり。n は番号。体の箱だけを動かす（足もとが回転の中心なので、回す時は持ち上げる） */
  dance(n, h) {
    const t = this.t, b = this.hBody, [A, B] = this.arms, flip = a => { b.rotation.z = a; b.position.x = 0.5 * Math.sin(a); b.position.y = 0.5 * (1 - Math.cos(a)); };
    A.rotation.z = B.rotation.z = 2.7;
    if (n === 0) h.position.y += Math.abs(Math.sin(t * 8)) * 0.55;
    else if (n === 1) { b.rotation.y = t * 11; A.rotation.x = -1.3; B.rotation.x = 1.3; A.rotation.z = B.rotation.z = 0; }
    else if (n === 2) { const k = Math.floor(t * 4); A.rotation.z = [0, 1.6, 2.9, 1.6][k % 4]; B.rotation.z = [2.9, 1.6, 0, 1.6][k % 4]; b.rotation.y = [0, 0.5, 0, -0.5][k % 4]; b.position.y = k % 2 ? 0 : 0.06; }
    else if (n === 3) { flip(-t * 7); b.position.y += Math.abs(Math.sin(t * 3.5)) * 0.35; }
    else if (n === 4) { flip(Math.PI); b.position.y += 0.1; b.rotation.y = t * 13; this.legs[0].rotation.z = 0.8; this.legs[1].rotation.z = -0.8; }
    else if (n === 5) { b.rotation.x = Math.sin(t * 6) * 0.35; A.rotation.z = 2.4 + Math.sin(t * 6) * 0.6; B.rotation.z = 2.4 - Math.sin(t * 6) * 0.6; }
    else if (n === 6) { const k = 1 + 0.42 * Math.sin(t * 9); b.scale.y *= k; b.scale.x /= Math.sqrt(k); b.scale.z /= Math.sqrt(k); }
    else { const k = t % 1.1 / 1.1; h.position.y += 4 * k * (1 - k) * (this.near ? 0.6 : 1.7); b.rotation.y = k * Math.PI * 2; }
  }
  foe(kind, f = {}) {
    if (kind === 'f') { // パタ：羽をぱたぱたする
      const g = new T.Group(), b = mat('#2f7f8c'), d = mat('#1f5a66'), w = mat('#fdf6e6'), k = mat('#20304f'); g.add(box(0.5, 0.46, 0.46, b, 0, 0.4, 0), box(0.1, 0.16, 0.1, d, -0.15, 0.7, 0), box(0.1, 0.16, 0.1, d, 0.15, 0.7, 0));
      for (const x of [-0.12, 0.12]) g.add(box(0.14, 0.17, 0.03, w, x, 0.45, 0.24), box(0.07, 0.1, 0.03, k, x, 0.43, 0.255));
      g.wings = [-1, 1].map(s => { const q = new T.Group(); q.position.set(s * 0.25, 0.5, 0); q.add(box(0.42, 0.07, 0.34, d, s * 0.21, 0, 0)); g.add(q); return q; }); return g;
    }
    const g = new T.Group(), spiky = kind === 't', m = mat(spiky ? '#c8553a' : kind === 'b' ? f.fire ? '#8f2f3c' : '#3f6f5a' : '#7a5bb0'), w = mat('#fdf6e6'), k = mat('#20304f');
    g.add(box(0.74, 0.54, 0.62, m, 0, 0.42, 0)); for (const x of [-0.17, 0.17]) g.add(box(0.17, 0.2, 0.03, w, x, 0.48, 0.32), box(0.08, 0.11, 0.03, k, x - 0.03, 0.46, 0.335), box(0.22, 0.15, 0.3, k, x, 0.08, 0.05));
    if (spiky) { for (const x of [-0.25, 0, 0.25]) for (const z of [-0.16, 0.16]) { const q = new T.Mesh(spike, w); q.position.set(x, 0.84, z); g.add(q); } } else if (kind === 'b') { g.add(box(0.3, 0.06, 0.03, k, 0, 0.28, 0.32)); if (f.fire) for (const s of [-1, 1]) g.add(box(0.14, 0.14, 0.2, w, s * 0.43, 0.62, 0), box(0.12, 0.22, 0.14, w, s * 0.47, 0.78, 0)); g.skin = m; g.gold = (f.fire ? [-0.28, -0.095, 0.095, 0.28] : [-0.24, 0, 0.24]).map(x => box(f.fire ? 0.13 : 0.16, 0.18, 0.3, mat('#f2b71f'), x, 0.78, 0)); g.add(...g.gold); } // ボス：頭の金のかざりが、のこりの数
    else g.add(box(0.5, 0.1, 0.42, mat('#9d80cf'), 0, 0.73, 0));
    return g;
  }
  /** 新しいゲームの時に、動かない物を並べる */
  setup(g, look = {}) {
    this.g = g; this.ver = -1; this.world.traverse(o => { if (o.isInstancedMesh) { o.dispose(); if (o.geometry !== this.cube) o.geometry.dispose(); } }); this.world.clear();
    this.look = look; this.deco.setup(g, look); this.lamp.intensity = look.lamp || 0; this.scene.fog.color.set(look.fog || '#c3e2e4'); this.hemi.intensity = look.light || 1.9; this.hemi.groundColor.set(look.under || '#a88560'); this.sun.color.set(look.ray || '#fff0cf'); this.sun.intensity = look.sun || 2.3; for (const m of this.foeM.values()) this.scene.remove(m); this.foeM.clear(); this.cx = g.p.x + 4; this.bit = [];
    this.lay = {}; const n = { grass: g.W * 9, dirt: g.W * 24, S: g.W * 12, B: 500, G: 60, J: 40, F: 120, L: 20, K: 80, X: 40, I: g.W * 6 };
    for (const k in n) { const m = new T.InstancedMesh(this.cube, k === 'grass' ? this.turf(look.turf) : this.kinds[k], n[k]); m.setColorAt(0, this.shade.set('#fff')); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; this.lay[k] = m; this.world.add(m); }
    this.gemM = new T.InstancedMesh(new T.OctahedronGeometry(0.3), new T.MeshLambertMaterial({ color: '#ffcf3f', emissive: '#a86a00', flatShading: true }), 80); this.gemM.frustumCulled = false; this.world.add(this.gemM);
    this.spikeM = new T.InstancedMesh(new T.ConeGeometry(0.2, 0.55, 4), mat('#e4e8f0'), 160); this.spikeM.frustumCulled = false; this.spikeM.castShadow = true; this.world.add(this.spikeM);
    this.iceM = new T.InstancedMesh(new T.ConeGeometry(0.26, 1, 4).rotateX(Math.PI), new T.MeshLambertMaterial({ color: '#c9eefc', emissive: '#2f6f8f' }), 40); this.iceM.frustumCulled = false; this.iceM.castShadow = true; this.world.add(this.iceM);
    this.fireM = new T.InstancedMesh(this.cube, new T.MeshBasicMaterial(), 60); this.fireM.setColorAt(0, this.shade.set('#fff')); this.fireM.frustumCulled = false; this.world.add(this.fireM); this.bitCol.water = look.water || ['#5fb4f5', '#eafaff'];
    this.heartM = new Map(); for (const k of g.hearts) { const q = new T.Group(), m = mat('#ff5c4d'); q.position.set(k % g.W + 0.5, Math.floor(k / g.W) + 0.5, 0); q.add(box(0.56, 0.2, 0.2, m, 0, 0.06, 0), box(0.2, 0.16, 0.2, m, -0.16, 0.2, 0), box(0.2, 0.16, 0.2, m, 0.16, 0.2, 0), box(0.36, 0.14, 0.2, m, 0, -0.09, 0), box(0.16, 0.14, 0.2, m, 0, -0.2, 0)); this.heartM.set(k, q); this.world.add(q); }
    this.powM = new Map(); for (const k of g.powers) { const q = box(0.55, 0.55, 0.55, new T.MeshLambertMaterial({ color: '#fff' })); q.position.set(k % g.W + 0.5, Math.floor(k / g.W) + 0.55, 0); this.powM.set(k, q); this.world.add(q); }
    this.movM = g.movers.map(m => { const q = new T.Group(); q.add(box(3, 0.24, 1, mat('#3b86c9'), 1.5, -0.12, 0), box(2.6, 0.14, 0.8, mat('#2c3e66'), 1.5, -0.31, 0)); for (const x of [0.5, 1.5, 2.5]) q.add(box(0.3, 0.02, 0.3, mat('#fdf6e6'), x, 0.005, 0)); q.position.y = m.y; this.world.add(q); return q; });
    this.flash ??= [0, 1, 2, 3].map(() => { const m = new T.Mesh(new T.BoxGeometry(1.06, 1.06, 1.06), new T.MeshBasicMaterial({ color: '#fff3b8', transparent: true, opacity: 0.6 })); this.scene.add(m); return m; });
    // 遠くの丘・木・雲も、四角で作る
    const R = rnd(21), hills = [], trees = [], clouds = [], lite = (c, v) => '#' + new T.Color(c).multiplyScalar(v).getHexString();
    for (let x = -30; x < g.W + 40; x += 3) { const a = 3 + 2.4 * Math.sin(x * 0.11) + 1.6 * Math.sin(x * 0.27 + 2); hills.push([x, Math.round(a) - 9, -15, 3, 26, 4, look.near || '#a3c98a']); hills.push([x, Math.round(a * 1.5 + 2) - 8, -27, 3, 28, 4, look.far || '#b5d6b9']); hills.push([x, Math.round(a) + 4, -15, 3.02, 0.7, 4.04, look.cap || lite(look.near || '#a3c98a', 1.16)]); hills.push([x, Math.round(a * 1.5 + 2) + 6, -27, 3.02, 0.8, 4.04, look.cap || lite(look.far || '#b5d6b9', 1.1)]); }
    for (let x = -20; x < g.W + 24; x += 3 + Math.floor(R() * 6)) { const y = 3 + 2.4 * Math.sin(x * 0.11) + 1.6 * Math.sin(x * 0.27 + 2) + 3.6, c = (look.trees || ['#e2983f', '#d9743c', '#ecb64c', '#8fbd5e'])[Math.floor(R() * 4)]; if (look.cave) { const q = (look.gems || ['#6fd3d8', '#a58be0', '#7fb0f0'])[Math.floor(R() * 3)], t = 1 + R() * 2.4; trees.push([x, y - 0.4 + t / 2, -13.6, 0.7, t, 0.7, q], [x + 0.8, y - 0.4 + t * 0.3, -13.4, 0.5, t * 0.6, 0.5, q]); continue; } // 洞くつは、木のかわりに水晶
      trees.push([x, y + 0.6, -13.6, 0.5, 2, 0.5, '#7d5a3c'], [x, y + 2.3, -13.6, 2, 1.7, 2, c], [x, y + 3.4, -13.6, 1.1, 0.8, 1.1, look.cap || lite(c, 1.15)]); }
    for (let x = -30; x < g.W + 40; x += 9 + Math.floor(R() * 9)) { const y = 15 + R() * 5; if (look.cave) { clouds.push([x, 21 - R() * 2, -12, 3 + R() * 3, 9, 3, look.far]); continue; } } // 上からたれる岩
    const far = [...hills, ...trees, ...clouds], fm = new T.InstancedMesh(this.cube, mat('#fff'), far.length), M = new T.Matrix4(), Q = new T.Quaternion(); fm.frustumCulled = false;
    far.forEach(([x, y, z, w, h, d, c], i) => { fm.setMatrixAt(i, M.compose(new T.Vector3(x, y, z), Q, new T.Vector3(w, h, d))); fm.setColorAt(i, new T.Color(c)); }); this.world.add(fm);
    // 中間の旗と、ゴールの鐘
    const wood = mat('#8a5b2a'); this.flags = g.checks.map(c => { const post = new T.Group(), f = box(0.9, 0.55, 0.08, mat('#9aa3b5'), 0.5, 1.95, 0); post.position.set(c.x, c.y, -0.8); post.add(box(0.16, 2.3, 0.16, wood, 0, 1.15, 0), f); this.world.add(post); return f; });
    const gate = new T.Group(); gate.position.set(g.goal.x, g.goal.y, -0.2); gate.add(box(0.3, 3.2, 0.3, wood, -1.1, 1.6, -0.5), box(0.3, 3.2, 0.3, wood, 1.1, 1.6, -0.5), box(3.1, 0.35, 0.6, mat('#d9503f'), 0, 3.3, -0.5)); const bell = this.bell = new T.Group(); bell.position.set(0, 3.1, -0.5); const gold = mat('#f2b71f'); bell.add(box(0.12, 0.4, 0.12, wood, 0, -0.2, 0), box(0.7, 0.6, 0.6, gold, 0, -0.65, 0), box(0.95, 0.18, 0.8, mat('#d89a10'), 0, -1, 0), box(0.18, 0.2, 0.18, wood, 0, -1.15, 0)); gate.add(bell); this.world.add(gate);
  }
  blocks() {
    const g = this.g, n = { grass: 0, dirt: 0, S: 0, B: 0, G: 0, J: 0, F: 0, L: 0, K: 0, X: 0, I: 0 }, M = new T.Matrix4(); let sp = 0; this.deco.blocks();
    const tone = (x, y, z) => { let d = 0; while (d < 5 && g.solid(x, y + d + 1)) d++; const v = (1 - d * 0.085) * (z ? 0.9 : 1) * (0.965 + 0.07 * ((x * 7 + y * 13 + z * 5) % 5) / 4); return this.shade.setRGB(v, v, v * (1 + d * 0.02)); }; // 地面の中ほど、暗くする
    for (let y = 0; y < H; y++) for (let x = 0; x < g.W; x++) {
      const c = g.get(x, y);
      if (c === '^') { for (const a of [0.25, 0.75]) for (const z of [-0.25, 0.25]) if (sp < 160) this.spikeM.setMatrixAt(sp++, M.makeTranslation(x + a, y + 0.27, z)); continue; }
      if (c === '.') continue;
      const k = c === '#' ? (g.solid(x, y + 1) ? 'dirt' : 'grass') : c, deep = c === '#' || c === 'S' || c === 'I' || ('JFK'.includes(c) && g.get(x, y - 1) === '#') ? 3 : 1;
      for (let z = 0; z < deep; z++) if (n[k] < this.lay[k].instanceMatrix.count) { this.lay[k].setColorAt(n[k], tone(x, y, z)); this.lay[k].setMatrixAt(n[k]++, M.makeTranslation(x + 0.5, y + 0.5, -z)); }
      if (c === 'S' && y === 0) for (let d = 1; d < 3; d++) this.lay.S.setColorAt(n.S, this.shade.set('#8a8a92')), this.lay.S.setMatrixAt(n.S++, M.makeTranslation(x + 0.5, 0.5 - d, 0)); // 見えなくなる所まで、下へのばす
    }
    for (const k in n) { this.lay[k].count = n[k]; this.lay[k].instanceMatrix.needsUpdate = this.lay[k].instanceColor.needsUpdate = true; } this.spikeM.count = sp; this.spikeM.instanceMatrix.needsUpdate = true;
  }
  burst(x, y, kind, n = 8, z = 0) { const c = this.bitCol[kind] || this.bitCol['#']; for (let i = 0; i < n; i++) this.bit.push({ x: x + Math.random() * 0.8 - 0.4, y: y + Math.random() * 0.8 - 0.4, z: z + 0.4, vx: Math.random() * 7 - 3.5, vy: 2 + Math.random() * 5, vz: Math.random() * 3, t: 0.5 + Math.random() * 0.35, c: c[i % c.length] }); if (this.bit.length > 140) this.bit.splice(0, this.bit.length - 140); }
  /** 走ったあと。あわ・花びら・雪は、ふわふわ */
  trail(x, y, back, n = 1) { const k = chara.trail; if (!k) return this.burst(x - back * 0.4, y + 0.05, '#', n); for (let j = 0; j < n; j++) { const c = this.bitCol[`t${k}`], soft = k === 3 || k > 5; this.step7 = (this.step7 || 0) + 1; this.bit.push({ x: x - back * 0.4, y: y + 0.1 + Math.random() * 0.5, z: 0.35, vx: -back * Math.random() * 1.5, vy: soft ? 0.7 : 1.6 + Math.random() * 2, vz: Math.random(), g: soft ? 0.5 : k === 5 ? -4 : 6, t: soft ? 0.9 : 0.55, c: c[this.step7 % c.length] }); } if (this.bit.length > 140) this.bit.splice(0, this.bit.length - 140); }
  event(e) {
    const p = this.g.p;
    if (e.t === 'land') { this.squash = 0.3; this.burst(p.x, p.y + 0.05, 'F', 5); } else if (e.t === 'jump') { this.squash = -0.2; this.burst(p.x, p.y + 0.05, 'F', 3); } else if (e.t === 'ice') this.burst(e.x, e.y + 0.3, 'ice', 10);
    if (e.t === 'flare') this.burst(e.x, 0.8, 'fire', 7); else if (e.t === 'puff') this.burst(e.x, e.y + 0.2, 'fire', 8); else if (e.t === 'combo') this.burst(e.x, e.y + 0.8, 'star', 8 + e.n * 4);
    if (e.t === 'dead' && p.y < 0) this.burst(p.x, 0.9, 'water', 26);
    if (e.t === 'break') { this.burst(e.x + 0.5, e.y + 0.5, e.c, 9); this.shake = 0.06; } else if (e.t === 'gem') this.burst(e.x + 0.5, e.y + 0.6, 'star', 6); else if (e.t === 'stomp' || e.t === 'foe') this.burst(e.x, e.y + 0.4, 'foe', 10);
    else if (e.t === 'boom') { this.burst(e.x + 0.5, e.y + 0.5, 'boom', 46); this.shake = 0.3; } else if (e.t === 'crumble') this.burst(e.x + 0.5, e.y + 0.4, 'F', 8); else if (e.t === 'crack') this.burst(e.x + 0.5, e.y + 0.9, 'F', 3); else if (e.t === 'spring') this.burst(e.x + 0.5, e.y + 1, 'party', 5); else if (e.t === 'power') this.burst(e.x + 0.5, e.y + 0.5, 'party', 30); else if (e.t === 'bosshit') { this.burst(e.x, e.y + 1.4, 'star', 16); this.shake = 0.25; } else if (e.t === 'open') { this.burst(e.x, e.y + 1, 'party', 70); this.shake = 0.4; } else if (e.t === 'heart') this.burst(e.x + 0.5, e.y + 0.5, 'heart', 8);
    else if (e.t === 'hurt' || e.t === 'dead') this.shake = 0.2; else if (e.t === 'put') this.pop = { x: e.x, y: e.y, t: 0.1 }; else if (e.t === 'check') this.burst(p.x, p.y + 1.5, 'party', 24); else if (e.t === 'goal') this.burst(p.x, p.y + 2, 'party', 60); else if (e.t === 'dash') this.burst(p.x - p.face * 0.4, p.y + 0.1, '#', 4); else if (e.t === 'retry') this.cx = p.x + 4;
  }
  /** ゲームの場所が、画面のどこか（%） */
  at(x, y) { const v = new T.Vector3(x, y, 0).project(this.cam); return { x: (v.x + 1) * 50, y: (1 - v.y) * 50 }; }
  /** 重い端末では、少しずつ軽くする */
  lighter() { this.lite = (this.lite || 0) + 1; if (this.lite === 1) { this.deco.low = true; this.resize(); } else if (this.lite === 2) { this.sun.castShadow = false; } }
  resize() {
    const w = innerWidth, h = innerHeight, c = this.cam; this.r.setPixelRatio(Math.min(devicePixelRatio || 1, this.lite ? 1 : 1.5)); this.r.setSize(w, h, false); c.aspect = w / h;
    // 横は15ます以上、たては13ます以上見えるようにする
    const t = Math.tan(c.fov * Math.PI / 360) * 2; this.dist = Math.max(12.4 / t, 14 / (t * c.aspect)); this.low = h > w ? 3.4 : 0; this.scene.fog.near = this.dist + 11; this.scene.fog.far = this.dist + 72; c.updateProjectionMatrix();
  }
  draw(a, dt, playing) {
    const g = this.g, p = g.p, M = this.m4 ??= new T.Matrix4(), Q = this.q ??= new T.Quaternion(), V = this.v ??= new T.Vector3(), S = this.s ??= new T.Vector3(), E = this.e ??= new T.Euler(); this.t += dt;
    if (this.ver !== g.ver) { this.ver = g.ver; this.blocks(); }
    const o = g.prev || p, x = o.x + (p.x - o.x) * a, y = o.y + (p.y - o.y) * a, h = this.h;
    h.position.set(x, y, 0); this.turn = (this.turn ?? 0) + ((p.face > 0 ? -0.42 : Math.PI + 0.42) - (this.turn ?? 0)) * Math.min(1, dt * 16); h.rotation.y = this.turn;
    h.visible = !(p.safe > 0 && !p.dead && Math.floor(this.t * 14) % 2); h.rotation.z = p.dead ? this.t * 7 : 0;
    const rush = Math.abs(p.vx) > 7; this.step = (this.step ?? 0) + dt * (rush ? 25 : 17); if ((rush || (chara.trail && Math.abs(p.vx) > 3)) && p.ground && playing && (this.dust = (this.dust ?? 0) - dt) <= 0) { this.dust = chara.trail ? 0.07 : 0.11; this.trail(p.x, p.y, p.face); }
    const run = Math.min(1, Math.abs(p.vx) / 6), sw = Math.sin(this.step) * run * (p.ground ? 0.9 : 0); this.legs[0].rotation.z = p.ground ? sw : 0.6; this.legs[1].rotation.z = p.ground ? -sw : -0.5; this.arms[1].rotation.z = p.ground ? sw : 2.2;
    this.arms[0].rotation.z = p.act > 0 ? 2.5 - (0.16 - p.act) * 16 : p.ground ? 0.3 - sw * 0.5 : 0.8; this.hBody.position.y = p.ground ? Math.abs(Math.sin(this.step)) * 0.05 * run : 0; this.hBody.rotation.z = rush && p.ground ? -0.16 : 0;
    this.squash *= Math.exp(-dt * 11); const st = (p.ground ? 1 : 1 + Math.min(0.12, Math.abs(p.vy) * 0.01)) - this.squash; const wink = this.t % 3.4 < 0.11 ? 0.12 : 1; for (const q of this.eyes) q.scale.y = wink;
    this.lamp.position.set(x + 0.4, y + 1.5, 2.2); const me = this.me, bo = this.hBody; bo.scale.set(me.form[0] / st, me.form[1] * st * PH / 0.99, me.form[2]); bo.position.x = bo.rotation.x = bo.rotation.y = this.arms[0].rotation.x = this.arms[1].rotation.x = 0;
    const how = this.how ??= {}; how.run = run; how.air = !p.ground; how.rush = rush; how.act = p.act > 0; if (this.demo && ((this.demo.t -= dt) < 0 || !this.near)) this.demo = null; const de = this.demo?.k;
    if (this.near) { how.run = de === 'trail' ? 1 : 0; how.air = how.act = false; how.rush = this.t % 3 < 1.2; if (de === 'tool') this.arms[0].rotation.z = 1.2 + Math.sin(this.demo.t * 25) * 1.1; if (de === 'trail' && (this.dust = (this.dust ?? 0) - dt) <= 0) { this.dust = 0.06; this.trail(x, y, 1); } }
    for (const f of me.spin) f(this.t, how); if ((g.done && p.ground && !this.near) || de === 'dance') this.dance(chara.dance, h); // ゴールしたら、おどる
    const live = new Set(g.foes); for (const [f, m] of this.foeM) if (!live.has(f)) { this.scene.remove(m); this.foeM.delete(f); }
    for (const f of g.foes) { let m = this.foeM.get(f); if (!m) { m = this.foe(f.kind, f); this.foeM.set(f, m); this.scene.add(m); } m.position.set(f.x, f.y, 0); const big = f.kind === 'b' ? 2.1 : 1; m.scale.set(big, big * (f.dead ? 0.22 : 1 + 0.05 * Math.sin(this.t * 9 + f.x)), big); if (f.fire) m.skin.emissive.setScalar(0).lerp(this.hot ??= new T.Color('#ff7a1c'), f.gun > 1.9 && !f.dead ? 0.45 + 0.35 * Math.sin(this.t * 24) : 0); if (m.gold) m.gold.forEach((q, j) => { q.visible = j < f.hp; }); m.rotation.y = f.vx < 0 ? -0.35 : 0.35; m.visible = f.y > -4 && !(f.safe > 0 && Math.floor(this.t * 14) % 2); if (m.wings) m.wings.forEach((q, j) => { q.rotation.z = (j ? 1 : -1) * Math.sin(this.t * 16) * 0.6; }); }
    for (const [k, q] of this.powM) { q.visible = g.powers.has(k); q.rotation.set(0.5, this.t * 2, 0); q.material.color.setHSL(this.t * 0.5 % 1, 0.8, 0.62); }
    g.movers.forEach((m, j) => { this.movM[j].position.x = m.px + (m.x - m.px) * a; });
    if (p.power > 0 && (p.power > 1.5 || Math.floor(this.t * 8) % 2)) me.glow.forEach((q, j) => { q.color.setHSL((this.t * 1.5 + j * 0.2) % 1, 0.85, 0.6); q.emissive.copy(q.color).multiplyScalar(0.45); }); else for (const q of me.glow) { if (me.rain) q.color.setHSL(this.t * 0.16 % 1, 0.75, 0.66).multiplyScalar(q.userData.v); else q.color.copy(q.userData.base); q.emissive.setScalar(0); }
    let ni = 0; for (const c of g.ices) if (!c.gone) { const w = c.t > 0 && !c.fall ? Math.sin(this.t * 60) * 0.05 : 0; this.iceM.setMatrixAt(ni++, M.makeTranslation(c.x + w, c.y + 0.5, 0)); } this.iceM.count = ni; this.iceM.instanceMatrix.needsUpdate = true;
    let nf = 0; const flame = (x, y, r) => { const w = 1 + 0.12 * Math.sin(this.t * 22 + x * 3); for (const [s, z, c] of [[1, 0, '#f0581f'], [0.66, 0.24, '#ffb03c'], [0.34, 0.44, '#fff3b8']]) if (nf < 60) { Q.setFromEuler(E.set(0, 0, this.t * 5 + x)); this.fireM.setMatrixAt(nf, M.compose(V.set(x, y, z * r), Q, S.set(r * s * w, r * s * w, r * s))); this.fireM.setColorAt(nf++, this.shade.set(c)); } };
    for (const f of g.fires) if (f.y > -1.2) { flame(f.x, f.y + 0.35, 0.74); flame(f.x, f.y - 0.3, 0.42); } for (const s of g.shots) flame(s.x, s.y + 0.22, 0.52); this.fireM.count = nf; this.fireM.instanceMatrix.needsUpdate = this.fireM.instanceColor.needsUpdate = true;
    for (const [k, q] of this.heartM) { q.visible = g.hearts.has(k); q.rotation.y = this.t * 2; }
    this.flash.forEach((m, j) => { const f = g.fuse[j]; m.visible = !!f && Math.floor(f.t * (f.t < 0.4 ? 16 : 8)) % 2 === 0; if (f) m.position.set(f.x + 0.5, f.y + 0.5, 0); });
    let i = 0; E.set(0, this.t * 2.2, 0); Q.setFromEuler(E); for (const k of g.gems) if (i < 80) this.gemM.setMatrixAt(i++, M.compose(V.set(k % g.W + 0.5, Math.floor(k / g.W) + 0.5 + 0.08 * Math.sin(this.t * 3 + k), 0), Q, S.set(1, 1.2, 1))); this.gemM.count = i; this.gemM.instanceMatrix.needsUpdate = true;
    this.bit = this.bit.filter(b => (b.t -= dt) > 0); Q.identity(); this.col ??= new T.Color(); this.bit.forEach((b, j) => { b.vy -= (b.g ?? 20) * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; const s = Math.min(1, b.t * 4); this.bits.setMatrixAt(j, M.compose(V.set(b.x, b.y, b.z), Q, S.set(s, s, s))); this.bits.setColorAt(j, this.col.set(b.c)); }); this.bits.count = this.bit.length; this.bits.instanceMatrix.needsUpdate = true; this.bits.instanceColor.needsUpdate = true;
    const b = playing && !p.dead && g.breakAt(), u = playing && !p.dead && p.blocks > 0 && g.placeAt(); this.aim.visible = !!b; if (b) this.aim.position.set(b.x + 0.5, b.y + 0.5, 0); this.ghost.visible = !!u && p.ground; if (u) this.ghost.position.set(u.x + 0.5, u.y + 0.5, 0);
    this.flags.forEach((f, j) => { f.material.color.set(g.checks[j].on ? '#f2b71f' : '#9aa3b5'); f.rotation.y = 0.2 * Math.sin(this.t * 3); }); this.bell.rotation.z = g.done ? 0.5 * Math.sin(this.t * 9) : 0.04 * Math.sin(this.t * 1.5);
    const half = Math.tan(this.cam.fov * Math.PI / 360) * this.dist * this.cam.aspect, want = Math.max(half - 0.5, Math.min(g.W - half + 0.5, x + (p.face > 0 ? (rush ? 3.4 : 2.2) : rush ? -1.8 : -0.6))); this.cx += (want - this.cx) * Math.min(1, dt * 5); this.cx = Math.max(half - 0.5, Math.min(g.W - half + 0.5, this.cx)); this.shake = Math.max(0, this.shake - dt); const j = this.shake * (Math.random() - 0.5);
    if (this.tour) this.cx = half - 0.5 + (g.W - half * 2 + 1) * (0.5 - 0.5 * Math.cos(this.t * 0.035)); // タイトルでは、コースをゆっくりながめる
    const cy = 5.6 - this.low + Math.max(0, y - 7) * 0.5; this.cy = (this.cy ?? cy) + (cy - (this.cy ?? cy)) * Math.min(1, dt * 4);
    this.cam.position.set(this.cx + j, this.cy + 2.6 + j, this.dist); this.cam.lookAt(this.cx + j, this.cy, 0); this.sun.target.position.set(this.cx, 4, 0); this.sun.position.set(this.cx - 9, 22, 15);
    if (this.near) { // キャラをえらぶ画面：主人公の近くへ。横長ならカードの左、たて長ならカードの上に見せる
      const c = this.cam, tall = innerHeight > innerWidth, d = tall ? 11 : 6, vh = 2 * d * Math.tan(c.fov * Math.PI / 360), tx = x + (tall ? 0 : vh * c.aspect * 0.25), ty = y + 0.55 - (tall ? vh * 0.3 : 0);
      h.visible = true; h.rotation.set(0, this.look2 === 'back' && !this.demo ? 0.9 + 0.5 * Math.sin(this.t * 1.2) : -0.75 + 0.5 * Math.sin(this.t * 1.2), 0); c.position.set(tx, ty + 0.5, d); c.lookAt(tx, ty, 0);
    }
    this.deco.draw(dt, this.near ? x : this.cx, this.cy, half, this.dist); this.r.render(this.scene, this.cam);
  }
}
