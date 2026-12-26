/*
 * 카드 놀이의 손: 끌어 옮기기와 누르기 (솔리테어, 프리셀)
 *   G: { st, busy }   E: lift(st, 자리, n), fits(st, 카드들, 자리), move(st, 자리, n, 자리), best(st, 자리, n)
 *   act(fn): 상태를 바꾸는 유일한 길 (무르기와 끝을 거기서 본다)   tap(자리): 눌렀을 때 따로 할 일이 있으면 하고 true
 *   화면: 카드와 빈자리에 data-at, 줄에서는 몇 번째인지 data-n. 놓을 수 있는 곳은 data-to 또는 .drops 의 자식
 */
import { $$ } from './kit.js';

export function felt(table, G, E, { act, render, tap }) {
  let drag = null;
  table.addEventListener('pointerdown', (e) => {
    const el = e.target.closest('[data-at]');
    if (!el || G.busy || e.button || el.dataset.at === '-') return;
    drag = { at: el.dataset.at, n: el.dataset.n == null ? undefined : +el.dataset.n, el, x: e.clientX, y: e.clientY, id: e.pointerId, ghost: null };
  });
  addEventListener('pointermove', (e) => {
    const d = drag;
    if (!d || e.pointerId !== d.id) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.ghost) {
      if (Math.hypot(dx, dy) < 6 || !d.el.classList.contains('card') || !E.lift(G.st, d.at, d.n).length) return;
      // 들어 올린 카드: 그 위에 겹친 것까지
      const els = d.n == null ? [d.el] : $$('.card:not(.down)', d.el.parentElement).slice(d.n);
      const r = d.el.getBoundingClientRect();
      d.ghost = document.createElement('div');
      d.ghost.className = 'ghost';
      d.ghost.style.cssText = `left:${r.left}px;top:${r.top}px;--w:${r.width}px`;
      d.ghost.append(...els.map((x) => { const c = x.cloneNode(true); c.style.top = `${x.getBoundingClientRect().top - r.top}px`; return c; }));
      document.body.append(d.ghost);
      els.forEach((x) => x.classList.add('lifted'));
    }
    d.ghost.style.transform = `translate(${dx}px, ${dy}px)`;
  }, { passive: true });
  function drop(e) {
    const d = drag;
    if (!d || e.pointerId !== d.id) return;
    drag = null;
    if (!d.ghost) {
      if (e.type !== 'pointerup' || (tap && tap(d.at, d.n))) return;
      const to = E.best(G.st, d.at, d.n);
      if (to) act((st) => E.move(st, d.at, d.n, to));
      else if (d.el.classList.contains('card')) d.el.animate([{ transform: 'none' }, { transform: 'translateX(-3px)' }, { transform: 'translateX(3px)' }, { transform: 'none' }], 160);
      return;
    }
    // 가장 많이 겹친 자리에 놓는다
    const g = d.ghost.firstElementChild.getBoundingClientRect();
    d.ghost.remove();
    let top = null, most = 0;
    for (const el of $$('[data-to], .drops > *', table)) {
      const r = el.getBoundingClientRect(), to = el.dataset.to || el.dataset.at;
      const w = Math.min(g.right, r.right) - Math.max(g.left, r.left), h = Math.min(g.bottom, r.bottom + 30) - Math.max(g.top, r.top);
      if (w > 0 && h > 0 && w * h > most && to !== d.at && E.fits(G.st, E.lift(G.st, d.at, d.n), to)) { most = w * h; top = to; }
    }
    if (!(top && e.type === 'pointerup' && act((st) => E.move(st, d.at, d.n, top)))) render();
  }
  addEventListener('pointerup', drop);
  addEventListener('pointercancel', drop);
}
