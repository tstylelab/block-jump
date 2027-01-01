// このファイルは _tools/make-sw.js が作る（手で直さない）。ゲームを端末に入れておき、電波がなくても開けるようにする
const NAME = 'blockjump-0302e1f45a';
const FILES = ["./","style.css","manifest.webmanifest","js/body.js","js/chara.js","js/core.js","js/deco.js","js/main.js","js/sound.js","js/stage.js","js/version.js","js/view.js","js/zoom.js","lib/three.core.js","lib/three.module.js","icons/apple-180.png","icons/icon-192.png","icons/icon-512.png","icons/mask-512.png","sounds/bgm_boss.mp3","sounds/bgm_cave.mp3","sounds/bgm_hill.mp3","sounds/bgm_sky.mp3","sounds/boom1.mp3","sounds/boom2.mp3","sounds/break1.mp3","sounds/break2.mp3","sounds/gem1.mp3","sounds/gem2.mp3","sounds/goal1.mp3","sounds/goal2.mp3","sounds/jump1.mp3","sounds/jump2.mp3","sounds/miss1.mp3","sounds/miss2.mp3","sounds/put1.mp3","sounds/put2.mp3","sounds/stomp1.mp3","sounds/stomp2.mp3"];
self.addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
// 古い版の入れ物を片づける（このゲームの物だけ）
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('blockjump-') && n !== NAME).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const key = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith(caches.open(NAME).then(c => c.match(key, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
