// ゲームのルール（絵は出さない）。1ます=1、yは上が大きい。cx は体のまん中、y は足もと
import { H, build } from './stage.js';
export const DT = 1 / 60, PW = 0.35, PH = 0.9, MAXB = 20;
const RUN = 6.4, DASH = 9, ACC = 48, SLIP = 13, AIR = 34, JUMP = 13.6, GUP = 28, GDOWN = 44, VMAX = 19;
const SOFT = new Set(['#', 'B', 'G', 'X']), SOLID = new Set(['#', 'B', 'G', 'S', 'J', 'F', 'X', 'K', 'L', 'I']), BLAST = 2.3, SPRING = 19.5, POWER = 6, MW = 3, BOSS = { w: 0.85, h: 1.5 }, FIRE = { up: 1.5, all: 3 }, GUN = 2.6;

export class Game {
  constructor(parts) {
    const { rows } = build(parts);
    this.W = rows[0].length; this.grid = []; this.foes = []; this.gems = new Set(); this.hearts = new Set(); this.fall = []; this.fuse = []; this.powers = new Set(); this.movers = []; this.checks = []; this.ices = []; this.fires = []; this.shots = []; this.start = { x: 2, y: 3 }; this.ver = 1;
    for (let y = 0; y < H; y++) for (let x = 0; x < this.W; x++) {
      let c = rows[y][x];
      if (c === 'w' || c === 't') this.foes.push({ kind: c, x: x + 0.5, y, vx: -1.7, vy: 0, dead: 0 });
      else if (c === 'f') this.foes.push({ kind: c, x: x + 0.5, y, vx: -1.5, vy: 0, dead: 0, hx: x + 0.5, hy: y, t: x });
      else if (c === 'b') this.foes.push({ kind: c, x: x + 0.5, y, vx: -2, vy: 0, dead: 0, hp: 3, safe: 0, t: 0, hx: x + 0.5 });
      else if (c === 'd') this.foes.push({ kind: 'b', fire: true, gun: 0, x: x + 0.5, y, vx: -2, vy: 0, dead: 0, hp: 4, safe: 0, t: 0, hx: x + 0.5 });
      else if (c === 'h') this.fires.push({ x: x + 0.5, top: y, y: -2, t: (x * 0.7) % FIRE.all });
      else if (c === 'i') this.ices.push({ x: x + 0.5, y, vy: 0, t: 0, fall: false, gone: false });
      else if (c === '*') this.powers.add(y * this.W + x);
      else if (c === 'm') { let n = 1; while (x + n < this.W && rows[y][x + n] === '.') n++; this.movers.push({ hx: x, x, px: x, y: y + 1, len: n - MW, t: 0 }); }
      else if (c === '+') this.hearts.add(y * this.W + x);
      else if (c === 'o') this.gems.add(y * this.W + x);
      else if (c === 'P') this.start = { x: x + 0.5, y };
      else if (c === 'C') this.checks.push({ x: x + 0.5, y, on: false });
      else if (c === 'E') this.goal = { x: x + 0.5, y };
      this.grid[y * this.W + x] = SOLID.has(c) || c === '^' ? c : '.';
    }
    this.checks.sort((a, b) => a.x - b.x); this.check = this.checks[0];
    this.total = this.gems.size + this.grid.filter(c => c === 'G').length;
    this.got = 0; this.time = 0; this.miss = 0; this.done = false; this.checked = false; this.ev = [];
    this.p = { x: this.start.x, y: this.start.y, vx: 0, vy: 0, face: 1, ground: true, coyote: 0, buf: 0, hp: 3, safe: 0, blocks: 3, act: 0, bCool: 0, pCool: 0, dead: 0, fast: false, power: 0, on: null, combo: 0 };
    this.keep();
  }
  /** やり直す所の街なみを、まるごとおぼえる */
  keep() {
    const at = this.checked ? this.check : this.start;
    const grid = [...this.grid]; for (const f of this.fall) grid[f.y * this.W + f.x] = 'F'; // くずれた床は、やり直すと元どおり
    for (const d of [0, 1]) { const k = (at.y + d) * this.W + Math.floor(at.x); if (SOLID.has(grid[k])) grid[k] = '.'; } // 旗の所に置いたブロックに、うまらないように
    this.snap = JSON.stringify({ powers: [...this.powers], hearts: [...this.hearts], ices: this.ices.map(c => ({ ...c, y: c.hy ?? c.y, vy: 0, t: 0, fall: false, gone: false })), grid: grid.join(''), foes: this.foes, gems: [...this.gems], got: this.got, at, blocks: Math.max(3, this.p.blocks) });
  }
  retry() {
    const s = JSON.parse(this.snap);
    this.grid = [...s.grid]; this.foes = s.foes; this.ices = s.ices; this.gems = new Set(s.gems); this.hearts = new Set(s.hearts); this.powers = new Set(s.powers); this.fall = []; this.fuse = []; this.shots = []; this.got = s.got; this.ver++;
    Object.assign(this.p, { x: s.at.x, y: s.at.y, vx: 0, vy: 0, face: 1, ground: true, hp: 3, safe: 1.2, blocks: s.blocks, dead: 0, buf: 0, power: 0, on: null, combo: 0 });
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
  /** 氷の上か（すべる） */
  icy() { return !this.p.on && this.get(Math.floor(this.p.x), Math.floor(this.p.y + 0.01) - 1) === 'I'; }
  free(x, y) {
    if (x < 0 || x >= this.W || y < 0 || y >= H || this.solid(x, y)) return false;
    return !this.foes.some(f => !f.dead && Math.abs(f.x - x - 0.5) < (f.kind === 'b' ? BOSS.w + 0.55 : 0.9) && f.y < y + 1 && f.y + (f.kind === 'b' ? BOSS.h : 0.8) > y);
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
    const c = this.get(x, y);
    if (c === 'X') { if (!this.fuse.some(f => f.x === x && f.y === y)) { this.fuse.push({ x, y, t: 1 }); this.ev.push({ t: 'fuse', x, y }); } return; }
    this.set(x, y, '.');
    if (c === 'G') { this.got++; this.ev.push({ t: 'gem', x, y }); } else this.p.blocks = Math.min(MAXB, this.p.blocks + 1);
    this.ev.push({ t: 'break', x, y, c });
  }
  /** ばくだん：まわりをまるくこわす。ひび石もこわれる */
  boom(x, y) {
    this.set(x, y, '.'); this.ev.push({ t: 'boom', x, y });
    for (let j = y - 2; j <= y + 2; j++) for (let i = x - 2; i <= x + 2; i++) {
      if (Math.hypot(i - x, j - y) > BLAST) continue; const c = this.get(i, j);
      if (c === 'X') { if (!this.fuse.some(f => f.x === i && f.y === j)) this.fuse.push({ x: i, y: j, t: 0.12 }); }
      else if (c === 'G') this.smash(i, j); else if (c === 'K' || c === 'B' || c === '#') this.set(i, j, '.');
    }
    for (const f of this.foes) if (!f.dead && Math.hypot(f.x - x - 0.5, f.y + 0.4 - y - 0.5) < 2.6) this.beat(f, 'foe');
    if (Math.hypot(this.p.x - x - 0.5, this.p.y + 0.45 - y - 0.5) < 2.1) this.hurt();
  }
  /** 敵をたおす。ボスは3回で、たおすと、とびらが開く */
  beat(f, t) {
    if (f.kind === 'b') {
      if (f.safe > 0) return; f.safe = 1.3; f.hp--; if (f.fire) f.gun = 0; f.vx = Math.sign(f.vx || 1) * (2 + (3 - f.hp) * 0.7);
      if (f.hp > 0) { this.ev.push({ t: 'bosshit', x: f.x, y: f.y }); return; }
      if (this.foes.some(q => q !== f && q.kind === 'b' && !q.dead)) { f.dead = DT; this.ev.push({ t: 'bosshit', x: f.x, y: f.y }); return; }
      for (let k = 0; k < this.grid.length; k++) if (this.grid[k] === 'L') this.grid[k] = '.'; this.ver++; this.shots = []; this.ev.push({ t: 'open', x: f.x, y: f.y });
    } else this.ev.push({ t, x: f.x, y: f.y });
    f.dead = DT;
  }
  timers() {
    const p = this.p;
    for (const m of this.movers) { // 動く床。のっている人も、いっしょに運ぶ
      m.t += DT; m.px = m.x; m.x = m.hx + m.len * (1 - Math.cos(m.t * 7 / Math.max(3, m.len))) / 2;
      if (p.on === m) { const x = p.x + m.x - m.px; if (!this.hit(x, p.y)) p.x = x; }
    }
    for (const c of this.ices) { // つらら：下に近づくと、ふるえてから落ちる
      if (c.gone) { if ((c.t += DT) > 4) { c.gone = c.fall = false; c.t = c.vy = 0; c.y = c.hy; } continue; } // しばらくすると、また生える
      if (!c.fall) { if (c.t || (Math.abs(p.x - c.x) < 4.2 && p.y < c.y)) c.t += DT; if (c.t > 0.3) { c.fall = true; c.hy ??= c.y; } else continue; }
      c.vy = Math.max(-VMAX, c.vy - GUP * DT); c.y += c.vy * DT;
      const on = Math.abs(p.x - c.x) < 0.5 && p.y < c.y + 0.8 && p.y + PH > c.y;
      if (on || c.y < -2 || this.solid(Math.floor(c.x), Math.floor(c.y))) { c.gone = true; c.t = DT; this.ev.push({ t: 'ice', x: c.x, y: c.y }); if (on) { this.hurt(); if (p.dead) return; } }
    }
    for (const f of this.fires) { // ほのお：下からとび出して、もどる。上にブロックがあると、出てこられない
      const o = f.t; f.t = (f.t + DT) % FIRE.all; if (f.t < o && Math.abs(p.x - f.x) < 14) this.ev.push({ t: 'flare', x: f.x });
      f.y = f.t < FIRE.up ? -1.5 + (f.top + 1.5) * Math.sin(Math.PI * f.t / FIRE.up) : -2;
      const c = Math.floor(f.x); let roof = 0; while (roof < f.top + 1 && !this.solid(c, roof)) roof++; f.y = Math.min(f.y, roof - 0.9);
      if (f.y > -1 && Math.abs(p.x - f.x) < 0.6 && p.y < f.y + 0.7 && p.y + PH > f.y) { this.hurt(); if (p.dead) return; }
    }
    for (const s of this.shots) { // ボスの火：まっすぐ進む。ブロックに当たると消える
      s.x += s.vx * DT; s.t += DT; if (s.t > 4 || this.solid(Math.floor(s.x + Math.sign(s.vx) * 0.25), Math.floor(s.y + 0.2))) { s.t = 9; this.ev.push({ t: 'puff', x: s.x, y: s.y }); continue; }
      if (Math.abs(p.x - s.x) < 0.55 && p.y < s.y + 0.45 && p.y + PH > s.y) { s.t = 9; this.hurt(); if (p.dead) return; }
    }
    this.shots = this.shots.filter(s => s.t < 9);
    for (const f of this.fuse) if ((f.t -= DT) <= 0) this.boom(f.x, f.y);
    this.fuse = this.fuse.filter(f => f.t > 0);
    for (const f of this.fall) {
      const o = f.t; f.t += DT; if (o < 0.5 && f.t >= 0.5) { this.set(f.x, f.y, '.'); this.ev.push({ t: 'crumble', x: f.x, y: f.y }); }
      if (f.t > 3.5 && this.get(f.x, f.y) === '.' && (Math.abs(p.x - f.x - 0.5) > 1 || p.y > f.y + 1 || p.y + PH < f.y)) { this.set(f.x, f.y, 'F'); f.t = -1; }
    }
    this.fall = this.fall.filter(f => f.t >= 0 && !(f.t > 3.5 && this.get(f.x, f.y) !== '.')); // 上にブロックを置かれたら、もどらない
  }
  hurt(all) {
    const p = this.p; if (p.dead || (!all && (p.safe > 0 || p.power > 0))) return;
    p.hp -= all ? p.hp : 1; p.safe = 1.4; p.boost = false;
    if (p.hp <= 0) { p.dead = 0.9; p.vy = all ? 0 : 9; this.miss++; this.ev.push({ t: 'dead' }); } else { p.vy = 7; p.ground = false; this.ev.push({ t: 'hurt' }); }
  }
  /** i = { left, right, jump, brk, put, dash }（おしている間 true） */
  step(i) {
    const p = this.p, o = this.old || {}; this.old = { ...i };
    if (this.done) { this.after = (this.after || 0) + DT; i = {}; } else this.time += DT;
    if (p.dead) { p.dead -= DT; p.vy = Math.max(-VMAX, p.vy - GUP * DT); p.y += p.vy * DT; if (p.dead <= 0) this.retry(); return; }
    this.timers(); if (p.dead) return;
    p.safe = Math.max(0, p.safe - DT); p.power = Math.max(0, p.power - DT); p.act = Math.max(0, p.act - DT); p.bCool -= DT; p.pCool -= DT;
    const dir = (i.right ? 1 : 0) - (i.left ? 1 : 0); if (dir) p.face = dir;
    const fast = !!(dir && i.dash); if (fast && !p.fast && p.ground) this.ev.push({ t: 'dash' }); p.fast = fast;
    const want = dir * (fast ? DASH : RUN), a = (p.ground ? this.icy() ? SLIP : ACC : AIR) * DT; p.vx += Math.max(-a, Math.min(a, want - p.vx));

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
    p.vy = Math.max(-VMAX, p.vy - (p.vy > 0 && (i.jump || p.boost) ? GUP : p.vy > 0 ? 62 : GDOWN) * DT);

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
    p.on = null;
    if (p.vy <= 0) for (const m of this.movers) if (oy >= m.y - 0.01 && ny <= m.y && p.x + PW > m.x && p.x - PW < m.x + MW && !this.hit(p.x, m.y)) { if (!was && p.vy < -6) this.ev.push({ t: 'land' }); ny = m.y; p.vy = 0; p.ground = true; p.on = m; }
    p.y = ny; if (p.vy <= 0) p.boost = false;
    if (p.ground) {
      p.combo = 0; const j = Math.floor(p.y + 0.01) - 1;
      for (const x of new Set([Math.floor(p.x - PW + 0.02), Math.floor(p.x + PW - 0.02)])) if (this.get(x, j) === 'F' && !this.fall.some(f => f.x === x && f.y === j)) { this.fall.push({ x, y: j, t: 0 }); this.ev.push({ t: 'crack', x, y: j }); }
      if (this.get(Math.floor(p.x), j) === 'J') { p.vy = SPRING; p.ground = false; p.boost = true; p.coyote = p.buf = 0; this.ev.push({ t: 'spring', x: Math.floor(p.x), y: j }); }
    }
    if (p.y < -2) return this.hurt(true);

    for (let y = Math.floor(p.y); y <= Math.floor(p.y + PH); y++) for (let x = Math.floor(p.x - PW); x <= Math.floor(p.x + PW); x++) {
      const k = y * this.W + x;
      if (this.gems.delete(k)) { this.got++; this.ev.push({ t: 'gem', x, y }); }
      if (this.hearts.delete(k)) { p.hp = Math.min(3, p.hp + 1); this.ev.push({ t: 'heart', x, y }); }
      if (this.powers.delete(k)) { p.power = POWER; this.ev.push({ t: 'power', x, y }); }
      if (this.get(x, y) === '^' && p.y < y + 0.45 && Math.abs(p.x - x - 0.5) < 0.6) this.hurt();
    }
    this.walkers(oy);
    const at = this.checks.filter(c => !c.on && p.x > c.x).pop();
    if (at) { for (const c of this.checks) if (c.x <= at.x) c.on = true; this.check = at; this.checked = true; p.hp = 3; this.keep(); this.ev.push({ t: 'check' }); }
    if (this.goal && !this.done && p.x > this.goal.x - 0.4) { this.done = true; this.ev.push({ t: 'goal' }); }
  }
  walkers(oy) {
    const p = this.p;
    for (const f of this.foes) {
      if (f.dead) { f.dead += DT; continue; }
      if (Math.abs(f.x - p.x) > 17) continue;
      if (f.kind === 'f') { f.t += DT; if (Math.abs(f.x - f.hx) > 2.5) f.vx = Math.abs(f.vx) * Math.sign(f.hx - f.x); f.x += f.vx * DT; f.y = f.hy + Math.sin(f.t * 2.2) * 0.7; this.touch(f, oy); continue; }
      const big = f.kind === 'b', W2 = big ? BOSS.w : 0.38, H2 = big ? BOSS.h : 0.75;
      if (big) { f.safe = Math.max(0, f.safe - DT); f.t += DT; if (Math.abs(f.x - f.hx) > 5) f.vx = Math.abs(f.vx) * Math.sign(f.hx - f.x); else if (f.on && f.t > 2) { f.t = 0; f.vy = 10.5; f.vx = Math.abs(f.vx) * (p.x < f.x ? -1 : 1); } }
      if (f.fire) { const d = p.x - f.x; if (Math.abs(d) < 14) f.gun += DT; if (f.gun > GUN && f.on) { f.gun = 0; if (Math.abs(d) > 3) { this.shots.push({ x: f.x + Math.sign(d), y: Math.floor(f.y + 0.01) + 0.15, vx: Math.sign(d) * 5.5, t: 0 }); this.ev.push({ t: 'shot', x: f.x, y: f.y }); } } } // 近すぎる時は、うたない
      f.vy = Math.max(-VMAX, f.vy - GUP * DT);
      let nx = f.x + f.vx * DT;
      const lead = Math.floor(nx + Math.sign(f.vx) * W2), edge = f.on && !this.solid(lead, Math.floor(f.y + 0.01) - 1);
      if (this.hit(nx, f.y, W2, H2) || edge) { f.vx = -f.vx; nx = f.x; }
      f.x = nx; let ny = f.y + f.vy * DT; f.on = false;
      if (this.hit(f.x, ny, W2, H2)) { ny = f.vy <= 0 ? Math.floor(ny + 1e-6) + 1 : f.y; f.on = f.vy <= 0; f.vy = 0; }
      f.y = ny; if (f.y < -3) { f.dead = 9; continue; }
      this.touch(f, oy);
    }
    this.foes = this.foes.filter(f => f.dead < 0.5);
  }
  touch(f, oy) {
    const p = this.p;
    const big = f.kind === 'b', w = big ? BOSS.w : 0.38, h = big ? BOSS.h : 0.75;
    if (f.dead || p.dead || this.done || Math.abs(f.x - p.x) > w + PW - 0.06 || p.y > f.y + h || p.y + PH < f.y) return;
    if (p.power > 0 && !big) return this.beat(f, 'foe');
    if (f.kind !== 't' && p.vy < 0 && oy > f.y + (big ? 0.8 : 0.35)) {
      this.beat(f, 'stomp'); if (!big && ++p.combo > 1) { const n = p.combo - 1; p.blocks = Math.min(MAXB, p.blocks + n); this.ev.push({ t: 'combo', n: p.combo, add: n, x: f.x, y: f.y }); } // 地面におりずに続けてふむと、ブロックがもらえる
      p.vy = this.old.jump ? (f.kind === 'f' ? 14.5 : 12) : 8; p.ground = false; p.boost = false; }
    else if (!(f.safe > 0)) this.hurt();
  }
}
