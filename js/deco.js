// かざり：空・太陽・雲・草花・水・舞うもの。遊びのルールには関わらない
import * as T from 'three';
const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647, wrap = (v, n) => ((v % n) + n) % n;
const COLS = 190, AIR = 54, M = new T.Matrix4(), Q = new T.Quaternion(), V = new T.Vector3(), S = new T.Vector3(), E = new T.Euler(), C = new T.Color(), ZERO = new T.Quaternion();
const cube = new T.BoxGeometry(1, 1, 1), blade = new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), flat = c => new T.MeshBasicMaterial({ color: c, fog: false, depthWrite: false });
const many = (geo, m, n) => { const o = new T.InstancedMesh(geo, m, n); o.frustumCulled = false; o.setColorAt(0, C.set('#fff')); return o; };

export class Deco {
  constructor(scene) {
    this.low = false; this.time = { value: 0 }; const c = this.can = document.createElement('canvas'); c.width = 4; c.height = 128; this.skyT = new T.CanvasTexture(c); this.skyT.colorSpace = T.SRGBColorSpace;
    this.sky = new T.Mesh(new T.PlaneGeometry(420, 110), new T.MeshBasicMaterial({ map: this.skyT, fog: false, depthWrite: false })); this.sky.renderOrder = -3;
    this.sun = new T.Group(); this.sunM = [flat('#fff'), flat('#fff'), flat('#fff')]; [[13, 0.16], [9.5, 0.28], [6.4, 1]].forEach(([s, o], i) => { const m = this.sunM[i], q = new T.Mesh(new T.PlaneGeometry(s, s), m); m.transparent = true; m.opacity = o; q.renderOrder = -2; this.sun.add(q); });
    this.cloud = many(cube, new T.MeshLambertMaterial({ emissive: '#555' }), 48);
    // 草花は、風でゆれる
    const g = new T.MeshLambertMaterial(); g.onBeforeCompile = s => { s.uniforms.uT = this.time; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float up = transformed.y * instanceMatrix[1][1] + fract(instanceMatrix[3][1] + 0.001);
      transformed.x += (sin(uT * 2.1 + instanceMatrix[3][0] * 0.9) + 0.5 * sin(uT * 4.7 + instanceMatrix[3][0] * 2.3)) * up * 0.16 / instanceMatrix[0][0];`); };
    this.plant = many(blade, g, 2600); this.plant.receiveShadow = true;
    this.water = many(cube, new T.MeshLambertMaterial(), COLS * 2); this.air = many(cube, new T.MeshBasicMaterial(), AIR);
    scene.add(this.sky, this.sun, this.cloud, this.plant, this.water, this.air);
  }
  setup(g, look) {
    this.g = g; this.look = look; const x = this.can.getContext('2d'), a = x.createLinearGradient(0, 0, 0, 128); look.grad.forEach((c, i) => a.addColorStop(0.22 + 0.5 * i / (look.grad.length - 1), c)); x.fillStyle = a; x.fillRect(0, 0, 4, 128); this.skyT.needsUpdate = true;
    this.water.material.emissive.set(look.glow || '#000');
    this.sun.visible = this.cloud.visible = !look.cave; for (const m of this.sunM) m.color.set(look.disc || '#fff');
    const R = rnd(77); this.cl = []; for (let i = 0; i < 16; i++) { const w = 4 + R() * 5, o = { x: i * 11 + R() * 6, y: 13 + R() * 9, z: -38 - R() * 8, v: 0.25 + R() * 0.35 }; this.cl.push([o, 0, 0, w, 1.2], [o, w * 0.08, 1, w * 0.55, 1.1], [o, -w * 0.2, 0.7, w * 0.3, 0.9]); }
    this.cl.forEach((_, i) => this.cloud.setColorAt(i, C.set(look.cloud || '#fff'))); this.cloud.instanceColor.needsUpdate = true;
    for (let i = 0; i < COLS; i++) { this.water.setColorAt(i * 2, C.set(look.water[0])); this.water.setColorAt(i * 2 + 1, C.set(look.water[1])); } this.water.instanceColor.needsUpdate = true;
    for (let i = 0; i < AIR; i++) this.air.setColorAt(i, C.set(look.air.c[i % look.air.c.length])); this.air.instanceColor.needsUpdate = true;
    this.root = new Set(); for (let k = 0; k < g.grid.length; k++) if (g.grid[k] === '#' && !g.solid(k % g.W, Math.floor(k / g.W) + 1)) this.root.add(k); // はじめから地面の上だった所にだけ、生やす
  }
  /** 地面が変わったら、草花も植え直す */
  blocks() {
    const g = this.g, L = this.look; let n = 0; const put = (x, y, z, w, h, c) => { if (n < 2600) { this.plant.setMatrixAt(n, M.compose(V.set(x, y, z), ZERO, S.set(w, h, w))); this.plant.setColorAt(n++, C.set(c)); } };
    for (const k of this.root) {
      const x = k % g.W, y = Math.floor(k / g.W); if (g.grid[k] !== '#' || g.get(x, y + 1) !== '.') continue; const R = rnd(k * 31 + 7); R();
      for (let i = 0, m = 2 + Math.floor(R() * 4); i < m; i++) put(x + 0.08 + R() * 0.84, y + 1, R() < 0.16 ? 0.44 : -0.55 - R() * 1.8, 0.07, 0.14 + R() * 0.24, L.leaf[Math.floor(R() * L.leaf.length)]);
      if (R() < 0.3) { const a = x + 0.2 + R() * 0.6, z = -0.6 - R() * 1.5, h = 0.26 + R() * 0.24, c = L.bloom[Math.floor(R() * L.bloom.length)]; put(a, y + 1, z, 0.05, h, L.leaf[0]); put(a, y + 1 + h, z, 0.19, 0.15, c); put(a, y + 1.04 + h, z + 0.07, 0.08, 0.08, L.heart); }
    }
    this.plant.count = n; this.plant.instanceMatrix.needsUpdate = this.plant.instanceColor.needsUpdate = true;
  }
  draw(dt, cx, cy, half, view) {
    const t = this.time.value += dt, L = this.look, far = half * (60 + view) / view; this.sky.position.set(cx, cy + 3, -62); this.sun.position.set(cx + Math.min(far * 0.5, 22) - cx * 0.02, cy + (L.disc2 ?? 11), -60);
    if (this.cloud.visible) { this.cl.forEach(([o, a, b, w, h], i) => this.cloud.setMatrixAt(i, M.compose(V.set(cx - 88 + wrap(o.x + t * o.v - cx * 0.4, 176) + a, o.y + b, o.z), ZERO, S.set(w, h, 2.2)))); this.cloud.instanceMatrix.needsUpdate = true; }
    const x0 = Math.floor((cx - half - 4) * 2) / 2, n = Math.min(COLS, Math.ceil((half * 2 + 8) * 2)); // 水：細い柱が上下して、波になる
    for (let i = 0; i < n; i++) { const x = x0 + i * 0.5 + 0.25, h = 0.62 + 0.13 * Math.sin(x * 1.1 + t * 1.9) + 0.07 * Math.sin(x * 2.7 - t * 2.6); this.water.setMatrixAt(i * 2, M.compose(V.set(x, h - 15.1, -1), ZERO, S.set(0.5, 30, 2.88))); this.water.setMatrixAt(i * 2 + 1, M.compose(V.set(x, h - 0.06, -1), ZERO, S.set(0.5, 0.13, 2.9))); }
    this.water.count = n * 2; this.water.instanceMatrix.needsUpdate = true;
    const A = L.air, k = this.low ? 20 : AIR, W = half * 2 + 6; for (let i = 0; i < k; i++) { const r = (i * 0.618) % 1, q = (i * 0.377) % 1, z = -6 + 9 * ((i * 0.733) % 1), x = cx - W / 2 + wrap(r * W * 3 + t * A.vx * (0.6 + q) + Math.sin(t * 0.9 + i) * 0.7 - cx, W), y = wrap(q * 16 + t * A.vy * (0.6 + r), 15) - 0.5, s = A.s * (0.7 + 0.6 * q) * (A.blink ? 0.45 + 0.55 * Math.abs(Math.sin(t * 1.3 + i * 2)) : 1); E.set(t * A.spin + i, t * A.spin * 0.7 + i * 2, i); this.air.setMatrixAt(i, M.compose(V.set(x, y, z), Q.setFromEuler(E), S.set(s, s * A.thin, s))); }
    this.air.count = k; this.air.instanceMatrix.needsUpdate = true;
  }
}
