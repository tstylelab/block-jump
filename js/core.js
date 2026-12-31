// ゲームのルール（絵は出さない）。1ます=1、yは上が大きい。cx は体のまん中、y は足もと
import { H, build } from './stage.js';
export const DT = 1 / 60, PW = 0.35, PH = 0.9, MAXB = 20;
const RUN = 6.4, ACC = 48, AIR = 34, JUMP = 13.6, GUP = 28, GDOWN = 44, VMAX = 19;
const SOFT = new Set(['#', 'B', 'G']), SOLID = new Set(['#', 'B', 'G', 'S']);

export class Game {
  constructor(parts) {
    const { rows } = build(parts);
    this.W = rows[0].length; this.grid = []; this.foes = []; this.gems = new Set(); this.start = { x: 2, y: 3 }; this.ver = 1;
    for (let y = 0; y < H; y++) for (let x = 0; x < this.W; x++) {
      let c = rows[y][x];
      if (c === 'w' || c === 't') this.foes.push({ kind: c, x: x + 0.5, y, vx: -1.7, vy: 0, dead: 0 });
      else if (c === 'o') this.gems.add(y * this.W + x);
      else if (c === 'P') this.start = { x: x + 0.5, y };
      else if (c === 'C') this.check = { x: x + 0.5, y };
      else if (c === 'E') this.goal = { x: x + 0.5, y };
      this.grid[y * this.W + x] = SOLID.has(c) || c === '^' ? c : '.';
    }
    this.total = this.gems.size + this.grid.filter(c => c === 'G').length;
    this.got = 0; this.time = 0; this.miss = 0; this.done = false; this.checked = false; this.ev = [];
    this.p = { x: this.start.x, y: this.start.y, vx: 0, vy: 0, face: 1, ground: true, coyote: 0, buf: 0, hp: 3, safe: 0, blocks: 3, act: 0, bCool: 0, pCool: 0, dead: 0 };
    this.keep();
  }
  /** やり直す所の街なみを、まるごとおぼえる */
  keep() {
    const at = this.checked ? this.check : this.start;
    this.snap = JSON.stringify({ grid: this.grid.join(''), foes: this.foes, gems: [...this.gems], got: this.got, at, blocks: Math.max(3, this.p.blocks) });
  }
  retry() {
    const s = JSON.parse(this.snap);
    this.grid = [...s.grid]; this.foes = s.foes; this.gems = new Set(s.gems); this.got = s.got; this.ver++;
    Object.assign(this.p, { x: s.at.x, y: s.at.y, vx: 0, vy: 0, face: 1, ground: true, hp: 3, safe: 1.2, blocks: s.blocks, dead: 0, buf: 0 });
    this.ev.push({ t: 'retry' });
  }
  get(x, y) { return x < 0 || x >= this.W ? 'S' : y < 0 || y >= H ? '.' : this.grid[y * this.W + x]; }
  set(x, y, c) { this.grid[y * this.W + x] = c; this.ver++; }
  solid(x, y) { return SOLID.has(this.get(x, y)); }
  soft(x, y) { return x >= 0 && x < this.W && SOFT.has(this.get(x, y)); }
  hit(cx, y, w = PW, h = PH) {
    for (let j = Math.floor(y + 1e-6); j <= Math.floor(y + h - 1e-6); j++) for (let i = Math.floor(cx - w + 1e-6); i <= Math.floor(cx + w - 1e-6); i++) if (this.solid(i, j)) return true;
    return false;
  }
  /** 今「こわす」をおしたら、こわれる所 */
  breakAt(hold = false) {
    const p = this.p, x = Math.floor(p.x + p.face * PW * 0.9) + (p.face), y = Math.floor(p.y + 0.4);
    for (const dy of hold || !p.ground ? [0, 1] : [0, 1, -1]) if (this.soft(x, y + dy)) return { x, y: y + dy };
    return null;
  }
  free(x, y) {
    if (x < 0 || x >= this.W || y < 0 || y >= H || this.solid(x, y)) return false;
    return !this.foes.some(f => !f.dead && Math.abs(f.x - x - 0.5) < 0.9 && f.y < y + 1 && f.y + 0.8 > y);
  }
  /** 今「おく」をおしたら、置かれる所。地面では前（がけなら足場）、空中では足の下 */
  placeAt(hold = false) {
    const p = this.p, c = Math.floor(p.x), f = Math.floor(p.y + 0.01);
    if (!p.ground) return f - 1 >= 0 && this.free(c, f - 1) ? { x: c, y: f - 1 } : null;
    if (this.free(c, f - 1) && f > 0) return { x: c, y: f - 1 };
    const x = c + p.face;
    if (f > 0 && !this.solid(x, f - 1)) return this.free(x, f - 1) ? { x, y: f - 1 } : null;
    if (hold || !this.free(x, f)) return null;
    const near = p.face > 0 ? x - PW - 0.001 : x + 1 + PW + 0.001; // 体にかさなる時は、少し下がる
    if ((p.x - near) * p.face > 0 && this.hit(near, p.y)) return null;
    return { x, y: f, near };
  }
  smash(x, y) {
    const c = this.get(x, y); this.set(x, y, '.');
    if (c === 'G') { this.got++; this.ev.push({ t: 'gem', x, y }); } else this.p.blocks = Math.min(MAXB, this.p.blocks + 1);
    this.ev.push({ t: 'break', x, y, c });
  }
  hurt(all) {
    const p = this.p; if (p.dead || (!all && p.safe > 0)) return;
    p.hp -= all ? p.hp : 1; p.safe = 1.4;
    if (p.hp <= 0) { p.dead = 0.9; p.vy = all ? 0 : 9; this.miss++; this.ev.push({ t: 'dead' }); } else { p.vy = 7; p.ground = false; this.ev.push({ t: 'hurt' }); }
  }
  /** i = { left, right, jump, brk, put }（おしている間 true） */
  step(i) {
    const p = this.p, o = this.old || {}; this.old = { ...i };
    if (this.done) { this.after = (this.after || 0) + DT; i = {}; } else this.time += DT;
    if (p.dead) { p.dead -= DT; p.vy = Math.max(-VMAX, p.vy - GUP * DT); p.y += p.vy * DT; if (p.dead <= 0) this.retry(); return; }
    p.safe = Math.max(0, p.safe - DT); p.act = Math.max(0, p.act - DT); p.bCool -= DT; p.pCool -= DT;
    const dir = (i.right ? 1 : 0) - (i.left ? 1 : 0); if (dir) p.face = dir;
    const want = dir * RUN, a = (p.ground ? ACC : AIR) * DT; p.vx += Math.max(-a, Math.min(a, want - p.vx));

    if (i.brk && (!o.brk || p.bCool <= 0)) {
      const b = this.breakAt(!!o.brk); p.bCool = 0.17;
      if (b) { p.act = 0.16; this.smash(b.x, b.y); } else if (!o.brk) { p.act = 0.16; this.ev.push({ t: 'swing' }); }
    }
    if (i.put && (!o.put || p.pCool <= 0)) {
      const b = this.placeAt(!!o.put);
      if (b && p.blocks > 0) {
        if (b.near !== undefined && (p.x - b.near) * p.face > 0) { p.x = b.near; p.vx = 0; }
        p.blocks--; p.act = 0.12; p.pCool = 0.09; this.set(b.x, b.y, 'B'); this.ev.push({ t: 'put', x: b.x, y: b.y });
      } else if (!o.put) this.ev.push({ t: 'no', empty: p.blocks <= 0 });
    }

    // ジャンプ：早めにおしても、がけから少しはみ出しても、とべる
    p.buf = i.jump && !o.jump ? 0.13 : p.buf - DT; p.coyote = p.ground ? 0.09 : p.coyote - DT;
    if (p.buf > 0 && p.coyote > 0) { p.vy = JUMP; p.ground = false; p.buf = p.coyote = 0; this.ev.push({ t: 'jump' }); }
    p.vy = Math.max(-VMAX, p.vy - (p.vy > 0 && i.jump ? GUP : p.vy > 0 ? 62 : GDOWN) * DT);

    let nx = Math.max(PW, Math.min(this.W - PW, p.x + p.vx * DT));
    if (this.hit(nx, p.y)) { nx = p.vx > 0 ? Math.floor(nx + PW) - PW : Math.floor(nx - PW) + 1 + PW; if (this.hit(nx, p.y)) nx = p.x; p.vx = 0; }
    p.x = nx;
    const oy = p.y; let ny = p.y + p.vy * DT; const was = p.ground; p.ground = false;
    if (this.hit(p.x, ny)) {
      if (p.vy <= 0) { ny = Math.floor(ny + 1e-6) + 1; p.ground = true; if (!was && p.vy < -6) this.ev.push({ t: 'land' }); p.vy = 0; }
      else {
        const j = Math.floor(ny + PH), c = Math.floor(p.x), l = [c, Math.floor(p.x - PW), Math.floor(p.x + PW)].find(x => this.solid(x, j));
        ny = j - PH - 1e-4; p.vy = -1;
        if (l !== undefined && this.soft(l, j) && this.get(l, j) !== '#') this.smash(l, j); else this.ev.push({ t: 'bump' });
      }
    }
    p.y = ny;
    if (p.y < -2) return this.hurt(true);

    for (let y = Math.floor(p.y); y <= Math.floor(p.y + PH); y++) for (let x = Math.floor(p.x - PW); x <= Math.floor(p.x + PW); x++) {
      const k = y * this.W + x;
      if (this.gems.delete(k)) { this.got++; this.ev.push({ t: 'gem', x, y }); }
      if (this.get(x, y) === '^' && p.y < y + 0.45 && Math.abs(p.x - x - 0.5) < 0.6) this.hurt();
    }
    this.walkers(oy);
    if (this.check && !this.checked && p.x > this.check.x) { this.checked = true; p.hp = 3; this.keep(); this.ev.push({ t: 'check' }); }
    if (this.goal && !this.done && p.x > this.goal.x - 0.4) { this.done = true; this.ev.push({ t: 'goal' }); }
  }
  walkers(oy) {
    const p = this.p, W2 = 0.38, H2 = 0.75;
    for (const f of this.foes) {
      if (f.dead) { f.dead += DT; continue; }
      if (Math.abs(f.x - p.x) > 17) continue;
      f.vy = Math.max(-VMAX, f.vy - GUP * DT);
      let nx = f.x + f.vx * DT;
      const lead = Math.floor(nx + Math.sign(f.vx) * W2), edge = f.on && !this.solid(lead, Math.floor(f.y + 0.01) - 1);
      if (this.hit(nx, f.y, W2, H2) || edge) { f.vx = -f.vx; nx = f.x; }
      f.x = nx; let ny = f.y + f.vy * DT; f.on = false;
      if (this.hit(f.x, ny, W2, H2)) { ny = f.vy <= 0 ? Math.floor(ny + 1e-6) + 1 : f.y; f.on = f.vy <= 0; f.vy = 0; }
      f.y = ny; if (f.y < -3) { f.dead = 9; continue; }
      if (p.dead || this.done || Math.abs(f.x - p.x) > W2 + PW - 0.06 || p.y > f.y + H2 || p.y + PH < f.y) continue;
      if (f.kind === 'w' && p.vy < 0 && oy > f.y + 0.35) { f.dead = DT; p.vy = this.old.jump ? 12 : 8; p.ground = false; this.ev.push({ t: 'stomp', x: f.x, y: f.y }); }
      else this.hurt();
    }
    this.foes = this.foes.filter(f => f.dead < 0.5);
  }
}
