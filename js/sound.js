// 音。短い音はその場で作り、長い音はタアンツ・クエスト用に作った音を使う
let ctx, out, on = localStorage.getItem('blockjump-mute') !== '1'; const buf = {};
export const sound = {
  get on() { return on; },
  toggle() { on = !on; localStorage.setItem('blockjump-mute', on ? '0' : '1'); if (out) out.gain.value = on ? 0.5 : 0; },
  wake() {
    if (ctx) { if (ctx.state !== 'running') ctx.resume(); return; }
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
    out = ctx.createGain(); out.gain.value = on ? 0.5 : 0; out.connect(ctx.destination);
    for (const n of ['goal', 'bad', 'wish1']) fetch(`sounds/${n}.mp3`).then(r => r.arrayBuffer()).then(b => ctx.decodeAudioData(b)).then(b => { buf[n] = b; }).catch(() => {});
  },
  file(n, v = 0.8) { if (!ctx || !buf[n]) return; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf[n]; g.gain.value = v; s.connect(g).connect(out); s.start(); },
  tone(f0, f1, d, v = 0.3, type = 'triangle', at = 0) {
    if (!ctx) return; const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type;
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + 0.02);
  },
  thud(freq, d, v) {
    if (!ctx) return; const n = Math.floor(ctx.sampleRate * d), b = ctx.createBuffer(1, n, ctx.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = b; f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = v; s.connect(f).connect(g).connect(out); s.start();
  },
  play(e) {
    switch (e.t) {
      case 'jump': return this.tone(300, 560, 0.13, 0.16);
      case 'break': return e.c === 'B' ? (this.thud(2200, 0.13, 0.7), this.tone(240, 110, 0.09, 0.2)) : this.thud(1000, 0.16, 0.9);
      case 'put': return this.tone(190, 130, 0.08, 0.4), this.thud(900, 0.05, 0.4);
      case 'gem': return this.tone(988, 988, 0.1, 0.16, 'sine'), this.tone(1480, 1480, 0.28, 0.16, 'sine', 0.07);
      case 'stomp': return this.tone(420, 120, 0.16, 0.3), this.thud(700, 0.08, 0.5);
      case 'spring': return this.tone(220, 900, 0.24, 0.24);
      case 'heart': return [660, 880, 1100].forEach((f, k) => this.tone(f, f, 0.14, 0.15, 'sine', k * 0.07));
      case 'fuse': return this.tone(900, 900, 0.07, 0.14, 'square'), this.tone(900, 900, 0.07, 0.14, 'square', 0.35), this.tone(1100, 1100, 0.07, 0.14, 'square', 0.7);
      case 'boom': return this.thud(500, 0.5, 1.4), this.tone(140, 40, 0.4, 0.5);
      case 'crumble': return this.thud(1400, 0.2, 0.5);
      case 'swing': return this.thud(3000, 0.05, 0.12);
      case 'bump': return this.thud(420, 0.08, 0.6);
      case 'land': return this.thud(380, 0.05, 0.35);
      case 'no': return this.tone(170, 150, 0.1, 0.18, 'square');
      case 'hurt': return this.tone(420, 140, 0.25, 0.28, 'square');
      case 'dead': return this.file('bad');
      case 'check': return this.file('wish1');
      case 'goal': return this.file('goal');
    }
  },
};
