// 音。木のおもちゃのブロックの音（Sunoで、このゲーム用に作った）。1つの場面に2つずつあり、かわりばんこに鳴る。
// ほかの場面は、同じ音の高さを変えて使う
import { chara } from './chara.js';
let ctx, out, on = localStorage.getItem('blockjump-mute') !== '1'; const buf = {}, turn = {};
// BGM：初めから鳴らし、[くり返しの頭, 終わり]（秒）の間をくり返す
const LOOPS = { hill: [11.0411, 52.5486], cave: [20.1549, 64.5948], sky: [9.1022, 37.7174], boss: [19.6673, 71.5043] }, tunes = {}, BGM = 0.34;
let now = null, want = '', turnNo = 0; // now＝今鳴っている曲 { k, src, g, t0 }
const spot = {}; // 止めた所。つづきから鳴らすため
const KINDS = ['jump', 'break', 'put', 'gem', 'stomp', 'boom', 'miss', 'goal'];
/** ジャンプの音。番号は chara.js の voice。ac と先（to）を受けとるので、テストでも使える */
const RIFF = [0, 3, 5, 7, 10, 12, 10, 7, 5, 3]; let riff = 0;
export function voice(ac, to, n, t = ac.currentTime) {
  const note = (type, v, d, pts, at = 0, cut = 0) => { const o = ac.createOscillator(), g = ac.createGain(), a = t + at; o.type = type; pts.forEach(([k, f], j) => (j ? o.frequency.exponentialRampToValueAtTime(f, a + k * d) : o.frequency.setValueAtTime(f, a))); g.gain.setValueAtTime(0.0001, a); g.gain.exponentialRampToValueAtTime(v, a + 0.012); g.gain.setValueAtTime(v, a + d * 0.55); g.gain.exponentialRampToValueAtTime(0.0001, a + d); let e = o; if (cut) { const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = cut; f.Q.value = 1.2; o.connect(f); e = f; } e.connect(g).connect(to); o.start(a); o.stop(a + d + 0.02); return o; };
  if (n === 1) note('square', 0.16, 0.13, [[0, 660], [0.4, 990], [1, 1480]]);
  else if (n === 2) { const o = note('triangle', 0.36, 0.5, [[0, 130], [0.35, 420], [1, 210]]), l = ac.createOscillator(), g = ac.createGain(); l.frequency.value = 17; g.gain.value = 45; l.connect(g).connect(o.frequency); l.start(t); l.stop(t + 0.52); }
  else if (n === 3) note('sine', 0.36, 0.2, [[0, 260], [0.35, 130], [1, 620]]);
  else if (n === 4) note('sawtooth', 0.7, 0.36, [[0, 520], [0.3, 900], [1, 560]], 0, 1300);
  else if (n === 5) for (const k of [0, 1]) for (let j = 0; j < 4; j++) note('sawtooth', 0.7, 0.035, [[0, 330 + k * 90], [1, 250 + k * 90]], k * 0.19 + j * 0.036, 850);
  else if (n === 6) [440, 880, 587].forEach((f, j) => note('square', 0.14, 0.07, [[0, f], [1, f]], j * 0.07));
  else if (n === 7) { const d = 0.24 + Math.random() * 0.16, o = note('sawtooth', 0.9, d, [[0, 125], [0.5, 82], [1, 105]], 0, 330), l = ac.createOscillator(), g = ac.createGain(); l.type = 'square'; l.frequency.value = 27; g.gain.value = 22; l.connect(g).connect(o.frequency); l.start(t); l.stop(t + d); }
  else if (n === 8) { // 弦をはじいた音。とぶたびに、ブルースの音階を1つずつ進む
    const f = 220 * 2 ** (RIFF[riff++ % RIFF.length] / 12), sr = ac.sampleRate, len = Math.floor(sr * 0.7), b = ac.createBuffer(1, len, sr), a = b.getChannelData(0), N = Math.round(sr / f); for (let i = 0; i < N; i++) a[i] = Math.random() * 2 - 1; for (let i = N; i < len; i++) a[i] = 0.498 * (a[i - N] + a[Math.max(0, i - N - 1)]); for (let i = 0; i < len; i++) a[i] = Math.tanh(a[i] * 2.2) * Math.min(1, (len - i) / (sr * 0.15));
    const q = ac.createBufferSource(), l = ac.createBiquadFilter(), g = ac.createGain(); q.buffer = b; l.type = 'lowpass'; l.frequency.value = 2600; g.gain.value = 0.5; q.connect(l).connect(g).connect(to); q.start(t);
  }
}
export const sound = {
  get on() { return on; },
  toggle() { on = !on; localStorage.setItem('blockjump-mute', on ? '0' : '1'); if (out) out.gain.value = on ? 0.5 : 0; },
  wake() {
    if (ctx) { if (ctx.state !== 'running') ctx.resume(); return; }
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
    out = ctx.createGain(); out.gain.value = on ? 0.5 : 0; out.connect(ctx.destination);
    for (const k of KINDS) for (const n of [k + 1, k + 2]) fetch(`sounds/${n}.mp3`).then(r => r.arrayBuffer()).then(b => ctx.decodeAudioData(b)).then(b => { buf[n] = b; }).catch(() => {});
  },
  /** 曲を変える。'' で止める。fresh なら初めから */
  bgm(k, fresh) {
    if (fresh) { this.halt(); for (const n in spot) delete spot[n]; }
    if (k === want || (k && !ctx)) return; this.halt(); want = k; if (!k) return;
    for (const n in tunes) if (n !== k && n !== 'boss' && k !== 'boss') delete tunes[n]; // 使わない曲は、手ばなす
    const me = ++turnNo; tunes[k] ||= fetch(`sounds/bgm_${k}.mp3`).then(r => r.arrayBuffer()).then(b => ctx.decodeAudioData(b)).catch(() => { delete tunes[k]; }); // 読めない時は、次に始める時にもう一度
    tunes[k].then(b => {
      if (!b || me !== turnNo) return; const [a, e] = LOOPS[k], src = ctx.createBufferSource(), g = ctx.createGain(); let at = spot[k] || 0; if (at > e) at = a + (at - a) % (e - a);
      src.buffer = b; src.loop = true; src.loopStart = a; src.loopEnd = e; g.gain.setValueAtTime(0, ctx.currentTime); g.gain.linearRampToValueAtTime(BGM, ctx.currentTime + (at ? 0.3 : 0.03)); src.connect(g).connect(out); src.start(0, at); now = { k, src, g, t0: ctx.currentTime - at };
    });
  },
  /** 曲を止める。読みこみ中の曲も、あとから鳴らないようにする */
  halt() {
    want = ''; turnNo++; if (!now) return; const { k, src, g, t0 } = now, t = ctx.currentTime; now = null; spot[k] = k === 'boss' ? 0 : t - t0;
    g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + 0.25); src.stop(t + 0.3);
  },
  get tune() { return now ? { k: now.k, at: ctx.currentTime - now.t0 } : null; },
  // k：音の種類、v：大きさ、rate：高さ（1がもとの高さ）、at：何秒あとに鳴らすか、only：1か2だけを使う
  hit(k, v = 0.8, rate = 1, at = 0, only = 0) {
    if (!ctx) return; turn[k] = turn[k] === 1 ? 2 : 1; const b = buf[k + (only || turn[k])]; if (!b) return;
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = rate * (0.97 + Math.random() * 0.06); g.gain.value = v; s.connect(g).connect(out); s.start(ctx.currentTime + at);
  },
  thud(freq, d, v) {
    if (!ctx) return; const n = Math.floor(ctx.sampleRate * d), b = ctx.createBuffer(1, n, ctx.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = b; f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = v; s.connect(f).connect(g).connect(out); s.start();
  },
  play(e) {
    switch (e.t) {
      case 'jump': return chara.voice ? ctx && voice(ctx, out, chara.voice) : this.hit('jump', 0.45);
      case 'break': return this.hit('break', 0.9, e.c === 'B' ? 1.15 : 0.95);
      case 'put': return this.hit('put', 1);
      case 'gem': return this.hit('gem', 0.5);
      case 'stomp': return this.hit('stomp', 0.9);
      case 'spring': return this.hit('jump', 0.8, 0.7, 0, 1);
      case 'heart': return [1, 1.25, 1.5].forEach((r, k) => this.hit('gem', 0.5, r, k * 0.09, 1));
      case 'power': return [1, 1.25, 1.5, 2].forEach((r, k) => this.hit('gem', 0.6, r, k * 0.08, 2));
      case 'bosshit': return this.hit('stomp', 1, 0.6), this.hit('break', 0.6, 0.7);
      case 'open': return this.hit('boom', 0.8), [1, 1.25, 1.5, 2].forEach((r, k) => this.hit('gem', 0.6, r, 0.25 + k * 0.1, 1));
      case 'fuse': return [1.3, 1.3, 1.6].forEach((r, k) => this.hit('put', 0.7, r, k * 0.33, 1));
      case 'boom': return this.hit('boom', 1);
      case 'crumble': return this.hit('break', 0.6, 0.75);
      case 'ice': return this.hit('break', 0.7, 1.9);
      case 'flare': return this.thud(900, 0.3, 0.16);
      case 'shot': return this.thud(1400, 0.28, 0.4), this.hit('jump', 0.4, 0.6, 0, 1);
      case 'puff': return this.thud(2200, 0.12, 0.2);
      case 'combo': return [0, 1, 2].forEach(k => this.hit('gem', 0.55, (1 + 0.25 * k) * Math.min(1.6, 0.9 + e.n * 0.1), 0.05 + k * 0.07, 1));
      case 'swing': return this.thud(3000, 0.05, 0.12);
      case 'bump': return this.hit('put', 0.7, 0.7);
      case 'land': return this.hit('put', 0.3, 0.55);
      case 'no': return [0, 0.09].forEach(t => this.hit('put', 0.45, 0.6, t, 2));
      case 'hurt': return this.hit('stomp', 0.8, 0.65), this.hit('put', 0.6, 0.6);
      case 'dead': return this.hit('miss', 0.9);
      case 'check': return [1, 1.33, 1.67].forEach((r, k) => this.hit('gem', 0.55, r, k * 0.12, 2)), this.hit('put', 0.8);
      case 'goal': return this.hit('goal', 1);
    }
  },
};
