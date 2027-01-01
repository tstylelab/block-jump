// 音。木のおもちゃのブロックの音（Sunoで、このゲーム用に作った）。1つの場面に2つずつあり、かわりばんこに鳴る。
// ほかの場面は、同じ音の高さを変えて使う
let ctx, out, on = localStorage.getItem('blockjump-mute') !== '1'; const buf = {}, turn = {};
const KINDS = ['jump', 'break', 'put', 'gem', 'stomp', 'boom', 'miss', 'goal'];
export const sound = {
  get on() { return on; },
  toggle() { on = !on; localStorage.setItem('blockjump-mute', on ? '0' : '1'); if (out) out.gain.value = on ? 0.5 : 0; },
  wake() {
    if (ctx) { if (ctx.state !== 'running') ctx.resume(); return; }
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
    out = ctx.createGain(); out.gain.value = on ? 0.5 : 0; out.connect(ctx.destination);
    for (const k of KINDS) for (const n of [k + 1, k + 2]) fetch(`sounds/${n}.mp3`).then(r => r.arrayBuffer()).then(b => ctx.decodeAudioData(b)).then(b => { buf[n] = b; }).catch(() => {});
  },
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
      case 'jump': return this.hit('jump', 0.45);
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
