import { Game, DT } from './core.js';
import { build, COURSES } from './stage.js';
import { View } from './view.js';
import { sound } from './sound.js';
import { PARTS, TABS, chara, bare, pick, shuffle, title as called } from './chara.js';
import { VERSION } from './version.js';
import './zoom.js';
const $ = s => document.querySelector(s), view = new View($('#view')), W = window.BLOCK = { view, sound, mode: 'title', fps: 0 };
const touch = matchMedia('(pointer: coarse)').matches, held = { left: 0, right: 0, jump: 0, brk: 0, put: 0 }, tap = {};
// ダッシュ：左右をすばやく2回おして、おしたまま。または Shift をおしながら
const dash = { dir: '', last: '', at: -9999, shift: false };
const press = k => { if (k !== 'left' && k !== 'right') return; const t = performance.now(); dash.dir = dash.last === k && t - dash.at < 300 ? k : ''; dash.last = k; dash.at = t; };
let sects = [], no = 0, stop = 0, slow = 0; const STOP = { stomp: 0.05, foe: 0.03, bosshit: 0.11, boom: 0.07, open: 0.16, hurt: 0.06 };
const TIPS = [[[0, touch ? '◀ ▶ で歩いて、「ジャンプ」でとぶ' : '← → で歩く。スペースでジャンプ'], [1, '星入りブロックは、下から頭でたたこう。むらさきのモコは、ふめる'], [2, `とびこえられない土は「こわす」${touch ? '' : '（X）'}。ブロックがたまるよ`], [3, touch ? '◀ か ▶ をすばやく2回おして、そのままおしていると、ダッシュ！' : '→ をすばやく2回おして、そのままおしていると、ダッシュ！（Shift でも）'], [4, `広い穴は「おく」${touch ? '' : '（C）'}で橋を作ろう。おしたまま歩くと早い`], [6, '石はこわせない。とんでいる時に「おく」と、足の下に足場ができる'], [7, 'とげとげのモコは、ふめない。とびこえるか、ブロックで止めよう'], [8, 'にじブロックをとると、しばらく むてき！ 走りぬけよう'], [9, 'ブロックが足りない時は、土をほって集めよう']],
  [[0, 'バネをふむと、高くとべる'], [1, 'ダッシュしながらジャンプすると、遠くへとべる'], [2, `ばくだんを「こわす」${touch ? '' : '（X）'}と、火がつく。はなれよう。ひび石もこわれる`], [3, 'すな色の床は、のるとくずれる。止まらずに走ろう'], [5, '「パタ」はふめる。ジャンプをおしたままふむと、高くはねる'], [6, 'ばくだんは、下から頭でたたいても火がつく'], [7, '動く床が来たら、とびのろう']],
  [[0, 'くずれる島が続くよ。下は、雲の海だ'], [1, 'くずれる床から、くずれる床へとぼう'], [3, 'バネのいきおいで、大きな穴をこえよう'], [6, 'トゲの上にも、ブロックを置けるよ'], [10, 'ボスだ！ 頭を3回ふむと、とびらが開く']],
  [[0, '寒い、雪の山だ！ 足もとに気をつけて'], [1, '氷の上は、つるつるすべる。早めに止まろう'], [2, 'つららは、近づくとふるえて落ちてくる。止まらずに走ろう'], [3, '氷のはしから、思いきってとぼう'], [8, '動く床が来たら、とびのろう'], [11, '氷の上のボスだ！ すべりすぎに注意して、3回ふもう']],
  [[0, 'さいごのコース、ほのおの城！ 下は、あつい溶岩だ'], [1, 'ほのおが引っこんだら、とぼう'], [2, '地面におりずに、つづけてふむと コンボ！ ブロックがもらえる'], [3, '穴をブロックでふさぐと、ほのおは出てこない'], [5, '石の島で、ほのおが引っこむのを待とう'], [6, '火をつけたら、はなれよう'], [8, '動く床が来たら、とびのろう'], [9, '止まらずに走ろう。ほのおにも気をつけて'], [11, 'ボスが赤く光ったら、火がとんでくる！ とびこえるか、ブロックでふせごう。4回ふめば勝ち']]];
// 前の自分：いちばん早かった時の通り道（0.1秒ごとの場所）を残して、いっしょに走らせる
const paths = (() => { try { const a = JSON.parse(localStorage.getItem('blockjump-ghost')); return Array.isArray(a) ? a : []; } catch { return []; } })(); let path = [], beat = 0;
function rival(g, show) { const a = paths[no], k = Math.floor(g.time * 10) * 2, v = view.rival; v.visible = !!(show && Array.isArray(a) && k + 3 < a.length); if (!v.visible) return; const q = (g.time * 10) % 1, far = Math.abs(a[k + 2] - a[k]) > 60; v.position.set((a[k] + (far ? 0 : (a[k + 2] - a[k]) * q)) / 20, (a[k + 1] + (far ? 0 : (a[k + 3] - a[k + 1]) * q)) / 20, -0.5); v.rotation.y = a[k + 2] < a[k] ? Math.PI + 0.42 : -0.42; }
// 記録：コースごとに、早さ（t）とメダル3つ（m＝ゴール・星ぜんぶ・ミスなし）。前の版の記録も引きつぐ
const rec = (() => { let a; try { a = JSON.parse(localStorage.getItem('blockjump-save')); } catch { /* こわれていたら、新しく作る */ } if (!Array.isArray(a)) a = []; const b = Number(localStorage.getItem('blockjump-best')); a = COURSES.map((_, i) => ({ t: Number(a[i]?.t) || (i ? 0 : b || 0), m: [0, 1, 2].map(k => (a[i]?.m?.[k] ? 1 : 0)) })); if (a[0].t) a[0].m[0] = 1; return a; })();
const open = i => !i || rec[i - 1].m[0], medals = m => `<span class="medals">${m.map(v => `<i class="${v ? '' : 'off'}"></i>`).join('')}</span>`;
const HOW = [[touch ? '◀ ▶' : '← →', '歩く'], ['ダッシュ', touch ? '◀ か ▶ をすばやく2回おして、そのままおしている' : 'Shift をおしながら。← か → をすばやく2回でもできる'], [touch ? 'ジャンプ' : 'スペース', 'とぶ。長くおすと高い'], [touch ? 'こわす' : 'X', '前の土や木ばこをこわして、ブロックを集める'], [touch ? 'おく' : 'C', 'ブロックを置く。とんでいる時は、足の下に置く'], ['にじブロック', 'とると、しばらく むてき'], ['コンボ', '地面におりずに つづけてふむと、ブロックがもらえる'], ['白い影', 'いちばん早かった時の自分。きょうそうしよう'], ['メダル', 'ゴール・星ぜんぶ・ミスなし で1つずつ']];
let from = 'title', reg = null, last = 0, acc = 0, tipOff = 0, frames = 0, fT = 0; const seen = new Set();

function load(i) { no = i; W.no = i; const C = COURSES[i]; W.g = new Game(C.parts); sects = build(C.parts).sects; view.setup(W.g, C.look); path = []; $('#way').innerHTML = `<b></b>${W.g.checks.map(c => `<i style="left:${c.x / W.g.goal.x * 100}%"></i>`).join('')}`; }
function start(i = no) { load(i); seen.clear(); tipOff = 0; sound.bgm('', true); show('play'); const q = $('#intro'); q.innerHTML = `<small>コース${i + 1}</small>${COURSES[i].name}`; q.hidden = false; for (const e of [q, $('#wipe')]) { e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); } }
function show(mode) {
  view.tour = mode === 'title'; if (mode !== 'play') $('#intro').hidden = true; W.mode = mode; if (mode !== 'play') sound.halt(); view.near = mode === 'chara'; $('#card').classList.toggle('side-by', view.near); const play = mode === 'play'; $('#hud').hidden = mode === 'title' || mode === 'chara' || (mode === 'how' && from === 'title'); $('#pad').hidden = !play || !touch; if (!play) { $('#tip').hidden = true; tipOff = 0; for (const k in held) held[k] = 0; document.querySelectorAll('#pad .on').forEach(b => b.classList.remove('on')); }
  const g = W.g, btn = (id, t, m) => `<button data-do="${id}"${m ? ' class="main"' : ''}>${t}</button>`;
  const un = rec.findIndex((q, i) => open(i) && !q.m[0]), next = un < 0 ? no : un;
  $('#card').innerHTML = mode === 'title' ? `<div class="box"><h1>マリクラブラフト</h1><p>ブロックをこわして集めて、置いて道を作ろう。鐘までたどりつけばゴール。</p>${W.newer ? btn('renew', '新しい版にする', 1) : ''}<div class="list">${COURSES.map((C, i) => `<button data-do="c${i}" class="course${i === next && !W.newer ? ' main' : ''}"${open(i) ? '' : ' disabled'}><span>${i + 1}　${C.name}</span>${open(i) ? `<small>${rec[i].t ? rec[i].t.toFixed(1) + '秒' : ''}</small>${medals(rec[i].m)}` : `<small>${i}をゴールすると開く</small>`}</button>`).join('')}</div><div class="pair">${btn('how', 'あそびかた')}${btn('chara', 'キャラをかえる')}</div>${W.install ? btn('install', 'ホーム画面にアプリとして入れる') : ''}<p class="ver">版：${VERSION}</p></div>`
    : mode === 'pause' ? `<div class="box two"><h1>ひとやすみ</h1>${btn('back', 'つづける', 1)}${btn('retry', g.checked ? '中間からやり直す' : 'やり直す')}${btn('start', 'はじめから')}${btn('how', 'あそびかた')}${btn('chara', 'キャラをかえる')}${btn('mute', sound.on ? '音を消す' : '音を出す')}${btn('title', 'タイトルへもどる')}</div>`
      : mode === 'how' ? `<div class="box"><h1>あそびかた</h1><dl class="how">${HOW.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>${btn('close', 'もどる', 1)}</div>`
      : mode === 'chara' ? `<div class="box dress"><h1>キャラをかえる</h1><p id="called"></p><div class="tabs">${TABS.map(([t], j) => `<button data-do="t:${j}">${t}</button>`).join('')}</div><div id="items"></div><div class="pair">${btn('shuffle', 'おまかせ')}${btn('close', 'これにする', 1)}</div></div>`
      : mode === 'end' ? `<div class="box"><h1>ゴール！</h1><p class="who">${called()}</p><ul class="won">${['ゴールした', '星をぜんぶ集めた', 'ミスなし'].map((t, k) => `<li class="${W.won[k] ? '' : 'off'}"><i></i>${t}</li>`).join('')}</ul>${W.fresh ? '<p>いちばん早い記録が出た！</p>' : ''}<dl><dt>時間</dt><dd>${g.time.toFixed(1)}秒</dd>${W.before ? `<dt>これまでの記録</dt><dd>${W.before.toFixed(1)}秒</dd>` : ''}<dt>星</dt><dd>${g.got} / ${g.total}</dd><dt>ミス</dt><dd>${g.miss}回</dd></dl>${no + 1 < COURSES.length ? btn('c' + (no + 1), '次のコースへ', 1) : '<p>全部のコースをゴールした！</p>'}${btn('start', 'もう一度', no + 1 >= COURSES.length)}${btn('title', 'タイトルへもどる')}</div>` : '';
  if (mode === 'chara') items(tab); if (!touch) $('#card button.main')?.focus();
}
// キャラをえらぶ画面。えらぶたびに全部は作り直さず、しるしだけを動かす（ならびの位置が、もどらないように）
let tab = 0; const PIC = ['kind', 'face', 'hat', 'back', 'tool', 'form'];
function marks() { text('#called', called()); document.querySelectorAll('#items [data-do]').forEach(b => { const [, k, v] = b.dataset.do.split(':'), y = chara[k] === Number(v); b.classList.toggle('sel', y); b.setAttribute('aria-pressed', y); }); document.querySelectorAll('.tabs button').forEach((b, j) => { b.classList.toggle('sel', j === tab); b.setAttribute('aria-pressed', j === tab); }); }
function items(j) {
  tab = j; const ks = TABS[j][1].filter(k => k !== 'skin' || bare()), many = ks.length > 1; view.look2 = ks[0];
  $('#items').innerHTML = ks.map(k => { const P = PARTS[k]; return `${many ? `<b>${P.name}</b>` : ''}<div class="${PIC.includes(k) ? 'pics' : 'row'}">${(P.colors || P.words).map((v, i) => `<button data-do="p:${k}:${i}" ${P.colors ? `class="dot" style="background:${v === 'rainbow' ? 'linear-gradient(135deg,#ff5c5c,#ffe04a,#7fd06a,#5aa0f0,#a07ae0)' : v}" aria-label="${P.name}の色${i + 1}"></button>` : PIC.includes(k) ? `class="pic"><img alt="" width="76" height="76">${v}</button>` : `class="word">${v}</button>`}`).join('')}</div>`; }).join('');
  $('#items').scrollTop = 0; marks(); const l = [...document.querySelectorAll('#items .pic')]; W.todo = () => { if (W.mode !== 'chara' || !l.length) { W.todo = null; return; } for (const b of l.splice(0, 2)) { const [, k, v] = b.dataset.do.split(':'); b.firstChild.src = view.thumb(k, Number(v)); } }; // 小さな絵は、1コマに2つずつ。すぐ後で本物の画面をかくので、すみには見えない
  document.querySelector('#items .sel')?.scrollIntoView({ block: 'nearest' });
}
$('#card').addEventListener('click', e => { const d = e.target.closest('[data-do]')?.dataset.do; if (!d) return; sound.wake(); if (d === 'start') start(); else if (/^c\d$/.test(d)) { if (open(Number(d[1]))) start(Number(d[1])); } else if (d === 'back') show('play'); else if (d === 'retry') { W.g.retry(); show('play'); } else if (d === 'mute') { sound.toggle(); show('pause'); } else if (d === 'how' || d === 'chara') { from = W.mode; show(d); } else if (d === 'shuffle') { shuffle(); view.hero(); view.show('dance'); if (chara.voice) sound.play({ t: 'jump' }); items(tab); } else if (d.startsWith('t:')) items(Number(d.slice(2))); else if (d.startsWith('p:')) { const [, k, v] = d.split(':'); pick(k, Number(v)); view.hero(); view.show(k); if (k === 'voice') sound.play({ t: 'jump' }); marks(); } else if (d === 'close') show(from); else if (d === 'title') title(); else if (d === 'renew') location.reload(); else if (d === 'install') { const p = W.install; W.install = null; p.prompt().catch(() => {}); title(); } });
$('#menu').addEventListener('click', () => { if (W.mode === 'play') show('pause'); else if (W.mode === 'pause') show('play'); else if (W.mode === 'how' || W.mode === 'chara') show(from); });

const KEY = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'jump', KeyW: 'jump', Space: 'jump', KeyZ: 'jump', KeyX: 'brk', KeyJ: 'brk', KeyC: 'put', KeyK: 'put' };
addEventListener('keydown', e => { dash.shift = e.shiftKey; if (e.code === 'Escape' && !e.repeat) $('#menu').click(); const k = KEY[e.code]; if (!k || W.mode !== 'play') return; e.preventDefault(); sound.wake(); if (!e.repeat) { held[k]++; tap[k] = 1; press(k); } });
addEventListener('keyup', e => { dash.shift = e.shiftKey; const k = KEY[e.code]; if (k) held[k] = 0; });
addEventListener('blur', () => { dash.shift = false; dash.dir = ''; for (const k in held) held[k] = 0; if (W.mode === 'play') show('pause'); });
document.addEventListener('visibilitychange', () => { if (document.hidden && W.mode === 'play') show('pause'); });
// 指をすべらせて、左右やボタンを切りかえられる
const fingers = new Map(), under = e => document.elementFromPoint(e.clientX, e.clientY)?.closest('#pad [data-k]')?.dataset.k;
const paint = () => { for (const k in held) held[k] = 0; for (const k of fingers.values()) if (k) held[k] = 1; document.querySelectorAll('#pad button').forEach(b => b.classList.toggle('on', !!held[b.dataset.k])); };
$('#pad').addEventListener('pointerdown', e => { const k = under(e); if (!k) return; e.preventDefault(); if (e.target.hasPointerCapture?.(e.pointerId)) e.target.releasePointerCapture(e.pointerId); sound.wake(); fingers.set(e.pointerId, k); tap[k] = 1; press(k); paint(); });
addEventListener('pointermove', e => { if (!fingers.has(e.pointerId)) return; const k = under(e); if (k && k !== fingers.get(e.pointerId)) { fingers.set(e.pointerId, k); tap[k] = 1; paint(); } });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (fingers.delete(e.pointerId)) paint(); });
addEventListener('contextmenu', e => e.preventDefault());

// 道のり（画面のいちばん上の線）と、コンボの文字
function pop(e) { const q = $('#pop'), v = view.at(e.x, e.y + 1.5); q.innerHTML = `${e.n}コンボ！<small>ブロック +${e.add}</small>`; q.style.left = `${Math.max(12, Math.min(88, v.x))}%`; q.style.top = `${Math.max(16, v.y)}%`; q.hidden = false; q.classList.remove('go'); void q.offsetWidth; q.classList.add('go'); }
const text = (s, v) => { const e = $(s); if (e.textContent !== v) e.textContent = v; };
function hud(g) {
  const p = g.p, h = `${p.hp}`; if ($('#hearts').dataset.v !== h) { $('#hearts').dataset.v = h; $('#hearts').innerHTML = [1, 2, 3].map(i => `<i class="${i > p.hp ? 'off' : ''}"></i>`).join(''); }
  text('#gems', `${g.got}`); text('#blocks', `${p.blocks}`); text('#time', `${Math.floor(g.time)}`); $('#stock').classList.toggle('none', !p.blocks);
  const w = Math.round(Math.min(1, p.x / g.goal.x) * 1000) / 10; if (w !== beat) { beat = w; $('#way b').style.width = `${w}%`; }
  for (const [i, t] of TIPS[no]) if (!seen.has(i) && p.x >= sects[i] + (i ? 0 : -1) && p.x < sects[i] + 14) { seen.add(i); text('#tip', t); $('#tip').hidden = false; tipOff = g.time + 6; }
  if (tipOff && g.time > tipOff) { $('#tip').hidden = true; tipOff = 0; }
}
W.tick = (dt, input) => { // input は、動作確認で自動そうじゅうする時だけ使う
  const g = W.g;
  if (W.mode === 'play' || (W.mode === 'end' && g.done)) {
    if (stop > 0) stop -= dt; else acc = Math.min(acc + dt, 0.1); // ふんだ時などは、ほんの一瞬止めて、手ごたえを出す
    while (acc >= DT) {
      acc -= DT; g.prev = { x: g.p.x, y: g.p.y }; const i = {}; for (const k in held) { i[k] = held[k] > 0 || !!tap[k]; tap[k] = 0; } if (dash.dir && !i[dash.dir]) dash.dir = ''; i.dash = dash.shift || !!dash.dir; if (!g.done && path.length < 6000 && g.time * 10 >= path.length / 2) path.push(Math.round(g.p.x * 20), Math.round(g.p.y * 20)); g.step(input ? input(g) : i);
      for (const e of g.ev.splice(0)) { view.event(e); sound.play(e); stop = Math.max(stop, STOP[e.t] || 0); if (e.t === 'retry') g.prev = null; if (e.t === 'combo') pop(e); if (e.t === 'no' && e.empty) { text('#tip', 'ブロックがない。土や木ばこをこわして集めよう'); $('#tip').hidden = false; tipOff = g.time + 3; } if (e.t === 'check') { text('#tip', '中間に着いた。次からは、ここからやり直せるよ'); $('#tip').hidden = false; tipOff = g.time + 4; } }
      if (W.mode === 'play' && g.done && g.after > 1.6) { const q = rec[no]; W.before = q.t; W.fresh = !q.t || g.time < q.t; if (W.fresh) { q.t = g.time; for (let k = 0; k < COURSES.length; k++) paths[k] ||= 0; paths[no] = path; try { localStorage.setItem('blockjump-ghost', JSON.stringify(paths)); } catch { /* 残せなくても遊べる */ } } W.won = [1, g.got >= g.total ? 1 : 0, g.miss ? 0 : 1]; q.m = q.m.map((v, k) => v || W.won[k]); try { localStorage.setItem('blockjump-save', JSON.stringify(rec)); } catch { /* 残せなくても遊べる */ } show('end'); }
    }
    const boss = g.foes.find(f => f.kind === 'b' && !f.dead); sound.bgm(W.mode !== 'play' || g.done ? '' : boss && boss.x - g.p.x < 13 ? 'boss' : COURSES[no].bgm);
    hud(g); if (W.rush !== g.p.fast) { W.rush = g.p.fast; $('#pad').classList.toggle('rush', W.rush); }
  }
  W.todo?.(); rival(g, W.mode === 'play' && !g.done); view.draw(W.mode === 'play' ? acc / DT : 1, dt, W.mode === 'play' && !g.done);
};
function loop(t) { const dt = Math.min(0.1, (t - last) / 1000 || 0); last = t; frames++; if (t - fT > 1000) { W.fps = Math.round(frames * 1000 / (t - fT)); frames = 0; fT = t; if (W.mode === 'play' && !document.hidden) { slow = W.fps < 42 && W.fps > 10 ? slow + 1 : 0; if (slow > 3 && (view.lite || 0) < 2) { slow = 0; view.lighter(); } } } W.tick(dt, W.auto); requestAnimationFrame(loop); }
function title() { load(no); show('title'); reg?.update().catch(() => {}); } // タイトルにもどるたびに、新しい版がないか見る
title(); requestAnimationFrame(loop);

// アプリとして入れる・ネットなしでも開く・新しい版を知らせる
const again = () => { if (W.mode === 'title') show('title'); };
addEventListener('beforeinstallprompt', e => { e.preventDefault(); W.install = e; again(); });
addEventListener('appinstalled', () => { W.install = null; again(); });
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.search === '?sw')) {
  let had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => { reg = r; }).catch(e => console.warn('ネットなしの準備ができませんでした', e));
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) { W.newer = true; again(); } had = true; }); // 遊んでいる時は、じゃまをしない
  document.addEventListener('visibilitychange', () => { if (!document.hidden) reg?.update().catch(() => {}); });
}
