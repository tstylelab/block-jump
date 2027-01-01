// 自動で遊ぶロボット。ルールやコースを変えたら、ゴールまで行けるかを確かめる： node _tools/check.mjs
import { Game, DT, PW, PH } from '../js/core.js';
import { COURSES } from '../js/stage.js';
function bot(g) {
  const s = { brk: 0, need: 0 };
  return () => {
    const p = g.p, i = { right: true }, c = Math.floor(p.x), f = Math.floor(p.y + 0.01), n = Math.floor(p.x + 0.9);
    const boss = g.foes.find(e => e.kind === 'b' && !e.dead && e.x - p.x < 9);
    const shot = g.shots.find(e => (p.x - e.x) * e.vx > 0 && Math.abs(p.x - e.x) < 1.9); if (shot && p.ground) return { jump: !g.old?.jump }; // ボスの火は、とびこえる
    if (boss) { const d = boss.x - p.x; if (!p.ground) return { right: d > 0.2, left: d < -0.2, jump: p.vy > 0 }; return Math.abs(d) < 3.2 ? { right: d > 0, left: d < 0, jump: !g.old?.jump } : { right: d > 0, left: d < 0 }; } // ボスは、上からふむ
    const mov = g.movers.find(m => m.hx + m.len + 3 > p.x && m.hx - 1.2 < p.x); // 動く床は、来るのを待ってのる
    if (p.on) { s.ride = true; const end = p.on.hx + p.on.len + 3; return end - p.x < 3 ? { right: true, jump: true } : { right: p.x < p.on.x + 1.8 }; }
    if (mov && p.ground && p.x < mov.hx) return mov.x - mov.hx < 0.5 ? { right: true, jump: !g.old?.jump } : p.x > mov.hx - 0.8 ? { left: true } : {};
    if (mov && !p.ground && p.y > mov.y - 0.5) return { right: p.x < mov.x + 1.5 || p.x > mov.hx + mov.len, jump: p.x > mov.hx + mov.len };
    const flip = k => (s[k] ^= 1);
    let hi = 0; while (g.solid(n, f + hi)) hi++;
    const gapAt = x => { for (let y = f - 1; y >= 0; y--) if (g.solid(x, y)) return false; return true; };
    let gap = 0; if (gapAt(n)) while (gapAt(n + gap) && gap < 30) gap++;
    const foe = g.foes.some(e => !e.dead && Math.abs(e.y - p.y) < 1 && e.x - p.x > 0 && e.x - p.x < 2.4);
    if (s.need) { if (p.blocks >= s.need) s.need = 0; else return { left: true, brk: (p.x < s.far || Math.abs(p.vx) < 0.1) && flip('brk'), jump: p.x < s.far && p.ground && Math.abs(p.vx) < 0.1 && !g.old?.jump }; } // 足りなければ、足もとの土をほって集める
    const isle = x => [1, 2, 3, 4].some(d => g.solid(x, f - d));
    if (!p.ground && p.vy < 5 && !s.pillar && isle(n) && gapAt(n + 1) && !isle(n + 1)) return { left: p.vx > 1, jump: true }; // 小さな足場に、止まっておりる
    if (g.fuse.length) { const d = p.x - g.fuse[0].x - 0.5; return Math.abs(d) < 4 ? { left: true } : {}; } // ばくだんから、はなれる
    if (!p.ground) { i.jump = true; if (s.pillar) { i.right = false; i.put = p.vy < 3 ? true : false; if (p.vy < 0 && !i.put) i.put = true; } else if (hi && g.soft(n, f)) i.brk = flip('brk'); return i; }
    s.pillar = false;
    if (g.get(n, f) === 'X') { i.brk = flip('brk'); return i; }
    if (hi > 3) { if (g.soft(n, f)) i.brk = flip('brk'); else { i.right = false; if (p.blocks) { s.pillar = true; i.jump = !g.old?.jump; } } return i; }
    if (hi) { i.jump = !g.old?.jump; return i; }
    const long = gap > 4 || s.bridge, fire = g.fires.find(e => e.x > p.x && e.x - p.x < (long ? 1.7 : gap ? 4 : 1.6) && !g.solid(Math.floor(e.x), f - 1)); if (fire && (fire.t < 1.35 || fire.t > 2.3) ) return p.x > fire.x - (long ? 1.1 : 2.3) ? { left: true } : {}; // ほのおが、引っこむのを待つ
    if (gap > 4 || s.bridge && (gap || gapAt(n + 1))) { s.bridge = true; if (p.blocks < gap) { s.need = gap + 1; s.far = p.x - 5; i.stuck = true; } i.put = true; if (c + 0.5 < p.x - 0.2 && gapAt(c + 1) && !g.solid(c + 1, f - 1)) i.right = false; return i; }
    if (!gap && !gapAt(n + 1)) s.bridge = false;
    if (gap || foe || g.get(n, f) === '^') i.jump = !g.old?.jump;
    return i;
  };
}
const inside = g => !g.p.dead && g.hit(g.p.x, g.p.y + 0.002, PW - 0.01, PH - 0.02);
for (const [no, C] of COURSES.entries()) {
  const g = new Game(C.parts), b = bot(g); let k = 0, bad = 0, sn = 0; const log = [];
  for (; k < 60 * 240 && !g.done; k++) { const i = b(); if (i.stuck) sn++; g.step(i); if (inside(g)) bad++; for (const e of g.ev.splice(0)) if (['dead', 'hurt', 'check', 'goal', 'retry'].includes(e.t)) log.push(`${(k * DT).toFixed(1)}s x=${g.p.x.toFixed(1)} ${e.t}`); }
  console.log(`${no + 1} ${C.name}：`, g.done ? 'ゴールできた' : `ゴールできない x=${g.p.x.toFixed(1)} y=${g.p.y.toFixed(1)}`, `${(k * DT).toFixed(1)}秒 ミス${g.miss} 星${g.got}/${g.total} のこりブロック${g.p.blocks} うまり${bad} 足りない${sn}`); console.log(log.join('\n')); if (!g.done) process.exitCode = 1;
}
{ // 走りはばとび：ダッシュだと、歩きより遠くへとべるか。橋を作る穴は、ダッシュでもとべないか
  const far = dash => { const g = new Game([`${'.'.repeat(60)}\n${'.P'.padEnd(60, '.')}\n${'#'.repeat(20)}${'.'.repeat(40)}`]); let w = 0, n = 0; for (let k = 0; k < 400; k++) { g.step({ right: true, dash, jump: g.p.x > 20.25 || w }); if (g.p.x > 20.25) w = 1; if (w && ++n > 12 && g.p.y < 1) break; } return g.p.x + PW - 20; };
  const a = far(false), b = far(true); console.log(`とべる穴：歩き${a.toFixed(1)} ダッシュ${b.toFixed(1)}`); if (!(b > a + 1.5 && b < 10)) process.exitCode = 1;
}
{ // でたらめに動かしても、かべにうまらないか
  let seed = 7, bad = 0, n = 0, far = 0; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let r = 0; r < 14 * COURSES.length; r++) { const g = new Game(COURSES[(r >> 1) % COURSES.length].parts); let i = {}; if (r % 2) { g.checked = true; g.p.x = g.check.x; g.keep(); g.retry(); }
    for (let k = 0; k < 3600; k++) { if (k % 7 === 0) i = { right: R() < 0.6, left: R() < 0.25, jump: R() < 0.5, brk: R() < 0.3, put: R() < 0.3, dash: R() < 0.5 }; g.step(i); g.ev.length = 0; n++; if (inside(g)) bad++; if (!Number.isFinite(g.p.x + g.p.y)) throw new Error('こわれた'); } far = Math.max(far, g.p.x); }
  console.log(`でたらめ ${n}コマ：うまり${bad}`); if (bad) process.exitCode = 1;
}
{ // つらら：下で立ち止まると当たる。歩いて走りぬければ当たらない。また生える。氷は、土より長くすべる
  const room = f => `..SSSSSSSSSSSSSSSSSSSS\n..........i...........\n${('.'.repeat(22) + '\n').repeat(4)}.P....................\n${f.repeat(22)}`;
  const go = (f, n, inp) => { const g = new Game([room(f)]); let hp = 3, x0 = 0, back = false, fell = false; for (let k = 0; k < n; k++) { g.step(inp(g, k)); hp = Math.min(hp, g.p.hp); if (g.ices[0].gone) fell = true; else if (fell) back = true; if (k === 60) x0 = g.p.x; } return { hp, back, fell, slide: g.p.x - x0 }; };
  const stand = go('#', 600, g => ({ right: g.p.x < 10.5 })), run = go('#', 150, () => ({ right: true })), soil = go('#', 200, (g, k) => ({ right: k < 60 })), ice = go('I', 200, (g, k) => ({ right: k < 60 }));
  console.log(`つらら：止まると${stand.hp < 3 ? '当たる' : '当たらない'} 走ると${run.hp < 3 ? '当たる' : '当たらない'} また生える${stand.back} ／ すべる長さ 土${soil.slide.toFixed(1)} 氷${ice.slide.toFixed(1)}`);
  if (stand.hp > 2 || run.hp < 3 || !stand.back || ice.slide < soil.slide * 2) process.exitCode = 1;
}
{ // ほのお：穴の上に立つと当たる。ブロックでふさぐと出てこない。ボスの火：ブロックで止まる。続けてふむとコンボ
  const pit = c => { const g = new Game([`..h.......\n..........\n.P........\n##${c}#######\n##.#######\nSS.SSSSSSS`]); let top = -9; for (let k = 0; k < 400; k++) { g.step({}); top = Math.max(top, g.fires[0].y); } return top; };
  const open = pit('.'), shut = pit('B');
  const duel = wall => { const g = new Game([`${'.'.repeat(24)}\n....P.${wall}.........d.......\n${'S'.repeat(24)}`]); let n = 0, hp = 3; for (let k = 0; k < 500; k++) { const b = g.foes[0]; b.x = 16.5; b.vx = 0; g.step({}); hp = Math.min(hp, g.p.hp); for (const e of g.ev.splice(0)) if (e.t === 'shot') n++; } return { n, hp }; };
  const bare = duel('.'), safe = duel('B');
  const c = new Game(['....................\n...P................\n####################']); let got = 0; for (let k = 0; k < 3; k++) { c.foes = [{ kind: 'w', x: c.p.x, y: 1, vx: 0, vy: 0, dead: 0 }]; c.p.y = 2.2; c.p.vy = -5; c.p.ground = false; for (let q = 0; q < 12 && !c.foes[0]?.dead; q++) c.step({ jump: true }); for (const e of c.ev.splice(0)) if (e.t === 'combo') got = e.n; }
  console.log(`ほのおの高さ：穴${open.toFixed(1)} ふさぐ${shut.toFixed(1)} ／ ボスの火${bare.n}発：何もない時ハート${bare.hp} ブロックの後ろ${safe.hp} ／ コンボ${got} ブロック${c.p.blocks}`);
  if (open < 4 || shut > 2 || !bare.n || bare.hp > 2 || safe.hp < 3 || got !== 3 || c.p.blocks !== 6) process.exitCode = 1;
}
