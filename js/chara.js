// キャラのデザイン。色や形をふやす時は、ここに書き足す（数字は、えらんだ番号）
export const PARTS = {
  coat: { name: 'コート', colors: ['#f2b71f', '#d9503f', '#3b86c9', '#5fa84a', '#9a6fd0', '#f08fb0', '#f4f0e6', '#3c4258'] },
  pants: { name: 'ズボン', colors: ['#2c3e66', '#7d5226', '#3f6f5a', '#8a3a30', '#8b95ad', '#2a2a33', '#e9dcc0', '#c05f90'] },
  skin: { name: 'はだ', colors: ['#f3c9a0', '#ffe0c4', '#d79f72', '#9a6544', '#a9d3a0', '#a9c6ea'] },
  hat: { name: 'かざり', words: ['なし', 'うさぎ', 'ねこ', 'つの', 'リボン', 'かんむり'] },
  face: { name: '顔', words: ['ふつう', 'にっこり', 'きりっ', 'めがね'] },
};
const size = k => (PARTS[k].colors || PARTS[k].words).length;
export const chara = (() => { let a; try { a = JSON.parse(localStorage.getItem('blockjump-chara')); } catch { /* こわれていたら、はじめの姿 */ } const o = {}; for (const k in PARTS) { const v = a?.[k]; o[k] = Number.isInteger(v) && v >= 0 && v < size(k) ? v : 0; } return o; })();
const save = () => { try { localStorage.setItem('blockjump-chara', JSON.stringify(chara)); } catch { /* 残せなくても遊べる */ } };
export function pick(k, v) { if (!PARTS[k] || !(v >= 0 && v < size(k))) return; chara[k] = v; save(); }
export function shuffle() { for (const k in PARTS) chara[k] = Math.floor(Math.random() * size(k)); save(); }
export const color = k => PARTS[k].colors[chara[k]];
