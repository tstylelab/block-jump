// iPad・iPhone の Safari で、連打や2本指でページが拡大されるのを止める（Safari は viewport の user-scalable=no を見ない）。
// もし拡大されてしまったら、止めるのを休んで、2本指でちぢめて戻せるようにする
const vv = window.visualViewport, big = () => !!vv && vv.scale > 1.01, QUICK = 400;
const look = () => document.documentElement.classList.toggle('zoomed', big());
vv?.addEventListener('resize', look); look();
const on = (t, f) => document.addEventListener(t, f, { passive: false }), stop = e => { if (!big() && e.cancelable) e.preventDefault(); };
for (const t of ['gesturestart', 'gesturechange', 'dblclick']) on(t, stop);
on('touchmove', e => { if (e.touches.length > 1) stop(e); });
let from = null, last = -9999;
on('touchstart', e => { const t = e.changedTouches[0]; from = e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null; });
on('touchend', e => {
  if (big()) return; const q = e.target, now = e.timeStamp, fast = now - last < QUICK; last = now;
  if (q.closest?.('#pad, #view')) return stop(e); // あそぶボタンは pointer で動くので、止めてもだいじょうぶ
  if (!fast || !e.cancelable) return; e.preventDefault(); // メニューは、すばやい2回目だけ止めて、かわりに自分でおす
  const t = e.changedTouches[0], b = q.closest?.('button'); if (!b || !from || Math.hypot(t.clientX - from.x, t.clientY - from.y) > 10) return;
  if (b.contains(document.elementFromPoint(t.clientX, t.clientY))) b.click();
});
