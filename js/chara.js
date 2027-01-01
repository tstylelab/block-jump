// キャラのデザイン。えらべる物の名前は、ここ。形は body.js、声は sound.js、動きは view.js
// 番号で保存しているので、ふやす時は、かならず列のうしろに足す
export const PARTS = {
  kind: { name: 'なかま', words: ['レインコートの子', 'ロボット', 'おばけ', 'たこやき', 'プリン', 'えびのおすし', 'とうふ', 'スライム', 'きょうりゅう', 'ペンギン', 'カエル', 'カッパ', 'ゆきだるま', 'サボテン', '食パン', 'テレビ', 'うちゅうじん', 'だるま', 'おにぎり', 'タコ', 'トイレットペーパー', 'ミイラ', 'スイカ', 'ハンバーガー', 'ダンボールの人', 'にわとり', 'バナナ', 'にんじゃ'] },
  face: { name: '顔', words: ['ふつう', 'にっこり', 'きりっ', 'めがね', 'びっくり', 'ねむい', 'サングラス', 'べろ', 'はなめがね', 'ひとつめ', 'ぐるぐる', 'ちょびひげ', 'りっぱなひげ', 'おこってる', 'キラキラ', 'でっぱ', 'なみだ', 'ねこの口', '三つ目', '太いまゆげ', 'チュー'] },
  hat: { name: 'ぼうし', words: ['なし', 'うさぎ', 'ねこ', 'つの', 'リボン', 'かんむり', 'めだまやき', 'アフロ', 'ちょんまげ', 'シルクハット', 'プロペラ', 'バナナのかわ', 'ソフトクリーム', 'うんち', 'はっぱ', 'さかな', 'ケーキ', 'でんきゅう', 'パトランプ', 'モヒカン', 'おなべ', 'ひよこ', 'ふうせん', '天使のわ', 'サンタ'] },
  back: { name: 'せなか', words: ['なし', 'マント', '天使のはね', 'こうもりのはね', 'ランドセル', 'ロケット', 'カメのこうら', 'きつねのしっぽ', 'ぜんまい', 'サメのひれ', 'ギター', '大きなリボン', '赤ちゃんモコ', 'おでん'] },
  tool: { name: 'もちもの', words: ['ハンマー', 'ピコピコハンマー', 'ねぎ', 'だいこん', 'フライパン', '大きなえんぴつ', 'さかな', 'バナナ', 'ギター', 'ハリセン', 'つるはし', 'フランスパン', 'ぺろぺろキャンディ', 'ほうき', 'マイク', '大きな手'] },
  form: { name: '体つき', words: ['ふつう', 'でかあたま', 'ひょろなが', 'ぺちゃんこ', 'まんまる', 'ちび'] },
  coat: { name: 'メイン', colors: ['#f2b71f', '#d9503f', '#3b86c9', '#5fa84a', '#9a6fd0', '#f08fb0', '#f4f0e6', '#3c4258', '#ff8a3c', '#4fc4b8', '#b4dc4a', 'rainbow'] },
  pants: { name: '足', colors: ['#2c3e66', '#7d5226', '#3f6f5a', '#8a3a30', '#8b95ad', '#2a2a33', '#e9dcc0', '#c05f90', '#ff8a3c', '#4fc4b8'] },
  skin: { name: 'はだ', colors: ['#f3c9a0', '#ffe0c4', '#d79f72', '#9a6544', '#a9d3a0', '#a9c6ea', '#f0a8c8', '#c8b0ee'] },
  dance: { name: 'ゴールのおどり', words: ['バンザイ', 'くるくる', 'ロボットダンス', 'でんぐりがえし', '頭でくるくる', 'ゆらゆら', 'のびちぢみ', '大ジャンプ'] },
  voice: { name: 'ジャンプの音', words: ['ふつう', 'ピコッ', 'ボヨーン', 'プニュ', 'ニャー', 'ケロケロ', 'ロボット', 'おなら', 'ギター'] },
  trail: { name: '走ったあと', words: ['すな', '星', 'ハート', 'あわ', 'にじ', 'ほのお', '花びら', '雪'] },
};
/** えらぶ画面のタブ */
export const TABS = [['なかま', ['kind']], ['顔', ['face']], ['ぼうし', ['hat']], ['せなか', ['back']], ['もちもの', ['tool']], ['体つき', ['form']], ['色', ['coat', 'pants', 'skin']], ['動きと音', ['dance', 'voice', 'trail']]];
const size = k => (PARTS[k].colors || PARTS[k].words).length;
/** はだの色が見えるなかま */
export const bare = () => [0, 24, 27].includes(chara.kind);
export const chara = (() => { let a; try { a = JSON.parse(localStorage.getItem('blockjump-chara')); } catch { /* こわれていたら、はじめの姿 */ } const o = {}; for (const k in PARTS) { const v = a?.[k]; o[k] = Number.isInteger(v) && v >= 0 && v < size(k) ? v : 0; } return o; })();
const save = () => { try { localStorage.setItem('blockjump-chara', JSON.stringify(chara)); } catch { /* 残せなくても遊べる */ } };
export function pick(k, v) { if (!PARTS[k] || !(v >= 0 && v < size(k))) return; chara[k] = v; save(); }
export function shuffle() { for (const k in PARTS) chara[k] = Math.floor(Math.random() * size(k)); save(); }
/** 今のすがたの、長い名前 */
export function title(c = chara) { const w = k => PARTS[k].words[c[k]]; return `${c.form ? w('form') + 'の ' : ''}${c.hat ? w('hat') + 'の ' : ''}${c.tool ? w('tool') + 'をもった ' : ''}${w('kind')}`; }
