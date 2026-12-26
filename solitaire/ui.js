/* 솔리테어 — 화면. 끌어 옮기거나, 누르면 갈 만한 곳으로 간다 */
import * as E from './engine.js';
import { solo, mmss } from '../solo.js';
import { $, $$, FAST, rules, buttons } from '../kit.js';
import { face, back, nameOf, SHAPE } from '../cards.js';
import { drawPlate } from './plate.js';

drawPlate($('#plate'));
rules(L(`<ul>
  <li>쌓는 곳에는 무늬마다 A부터 K까지 차례로 올린다. 넷을 다 쌓으면 이긴다.</li>
  <li>일곱 줄에는 색을 번갈아 하나씩 작은 수를 붙인다. 앞면이 이어진 카드는 한꺼번에 옮길 수 있다.</li>
  <li>빈 줄에는 K만 놓는다.</li>
  <li>남은 패는 눌러서 넘긴다. 다 넘기면 처음부터 다시 넘길 수 있다.</li>
  <li>끌어서 옮기거나, 누르면 갈 수 있는 곳으로 간다.</li>
</ul>`, `<ul>
  <li>組札には、マークごとにAからKまで順に積む。四つともそろえば勝ち。</li>
  <li>七つの列には、色を交互にして一つずつ小さい数を重ねる。表向きに続いたカードはまとめて動かせる。</li>
  <li>空いた列にはKだけを置ける。</li>
  <li>山札は押してめくる。最後までめくったら、もう一度はじめからめくれる。</li>
  <li>引っぱって動かすか、押せば置ける所へ動く。</li>
</ul>`));

const G = { st: null, hist: [], drag: null, tip: null, busy: false };
const S = solo({ id: 'solitaire', begin, resume, tick: (s) => { $('#clock').textContent = mmss(s); }, names: { 1: L('한 장씩', '1枚ずつ'), 3: L('세 장씩', '3枚ずつ') } });

function begin(level) { G.hist = []; G.st = S.open(level, E.deal(+level)); render(); }
function resume(st, level, sec) { G.hist = []; G.st = S.open(level, st, sec); render(); }

/* ── 그림 ── */
const card = (c, at, n, cls = '') => `<div class="card ${cls}" data-at="${at}"${n == null ? '' : ` data-n="${n}"`} role="button" aria-label="${nameOf(c)}">${face(c)}</div>`;
const hole = (at, inner = '') => `<div class="hole" data-at="${at}">${inner}</div>`;

function render() {
  const st = G.st;
  $('#stock').innerHTML = st.stock.length ? `<div class="card" data-at="s" role="button" aria-label="${L(`남은 패 ${st.stock.length}장`, `山札 ${st.stock.length}枚`)}">${back()}</div><span class="n">${st.stock.length}</span>`
    : hole('s', st.waste.length ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18.5 8.5A7.5 7.5 0 1 0 19.5 12M19 4v5h-5"/></svg>' : '');
  const w = st.waste.slice(-3);
  $('#waste').innerHTML = w.length ? w.map((c, k) => card(c, k === w.length - 1 ? 'w' : '-', null, k === w.length - 1 ? '' : 'under')).join('') : hole('-');
  $('#homes').innerHTML = st.home.map((n, s) => (n ? card(s * 13 + n - 1, `h${s}`) : hole(`h${s}`, `<svg viewBox="0 0 10 10" aria-hidden="true"><path d="${SHAPE[s]}"/></svg>`))).join('');
  $('#cols').innerHTML = st.col.map((c, k) => {
    const all = c.down.length + c.up.length;
    return `<div class="col" data-to="c${k}" style="--n:${Math.max(1, c.down.length * .45 + c.up.length)}">${all ? '' : hole(`c${k}`)}${c.down.map(() => `<div class="card down">${back()}</div>`).join('')}${c.up.map((x, n) => card(x, `c${k}`, n)).join('')}</div>`;
  }).join('');
  if (G.tip) for (const at of [G.tip.from, G.tip.to]) { const els = $$(`[data-at="${at}"]`); const el = at === G.tip.from && G.tip.n != null ? els[G.tip.n] : els[els.length - 1]; if (el) el.classList.add('tip'); }
  G.tip = null;
  $('#count').textContent = L(`${st.moves}수`, `${st.moves}手`);
  buttons($('#bar'), [
    [L('무르기', '戻す'), undo, { off: !G.hist.length || G.busy }],
    [L('도움', 'ヒント'), () => { G.tip = E.hint(st); if (G.tip) render(); }, { off: G.busy || E.won(st), tip: L('옮길 수 있는 카드 하나를 짚어 준다', '動かせるカードを一つ示す') }],
    E.open(st) ? [L('모두 쌓기', 'すべて積む'), finish, { off: G.busy }] : null,
    [L('새 판', '新しく'), S.menu],
  ]);
}

/* ── 진행 ── */
function act(fn) {
  if (G.busy) return false;
  const was = E.clone(G.st);
  if (!fn(G.st)) return false;
  G.hist.push(was);
  if (G.hist.length > 400) G.hist.shift();
  S.run(true);
  render();
  if (E.won(G.st)) { G.hist = []; S.done(true, { title: L('다 쌓았다', 'すべて積んだ'), sub: L(`${G.st.moves}수`, `${G.st.moves}手`) }); render(); } else S.keep(G.st);
  return true;
}
function undo() { if (!G.hist.length) return; const m = G.st.moves; G.st = G.hist.pop(); G.st.moves = m + 1; S.keep(G.st); render(); }
/** 앞면이 다 드러났으면 작은 수부터 저절로 */
async function finish() {
  G.busy = true;
  while (!E.won(G.st)) {
    const c = [0, 1, 2, 3, 4, 5, 6].find((k) => { const x = E.lift(G.st, `c${k}`); return x.length && E.fits(G.st, x, `h${(x[0] / 13) | 0}`); });
    if (c == null) break;
    E.move(G.st, `c${c}`, null, `h${(E.lift(G.st, `c${c}`)[0] / 13) | 0}`);
    render();
    await new Promise((r) => setTimeout(r, FAST ? 0 : 60));
  }
  G.busy = false;
  G.hist = [];
  render();
  if (E.won(G.st)) S.done(true, { title: L('다 쌓았다', 'すべて積んだ'), sub: L(`${G.st.moves}수`, `${G.st.moves}手`) });
}

/* ── 누르기와 끌기 ── */
const table = $('#felt');
table.addEventListener('pointerdown', (e) => {
  const el = e.target.closest('[data-at]');
  if (!el || G.busy || e.button) return;
  const at = el.dataset.at;
  if (at === '-') return;
  const n = el.dataset.n == null ? undefined : +el.dataset.n;
  G.drag = { at, n, el, x: e.clientX, y: e.clientY, id: e.pointerId, ghost: null };
});
addEventListener('pointermove', (e) => {
  const d = G.drag;
  if (!d || e.pointerId !== d.id) return;
  const dx = e.clientX - d.x, dy = e.clientY - d.y;
  if (!d.ghost) {
    if (Math.hypot(dx, dy) < 6 || d.at === 's' || !d.el.classList.contains('card')) return;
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
  const d = G.drag;
  if (!d || e.pointerId !== d.id) return;
  G.drag = null;
  if (!d.ghost) {
    if (e.type !== 'pointerup') return;
    if (d.at === 's') act((st) => E.flip(st));
    else { const to = E.best(G.st, d.at, d.n); if (to) act((st) => E.move(st, d.at, d.n, to)); else if (d.el.classList.contains('card')) d.el.animate([{ transform: 'none' }, { transform: 'translateX(-3px)' }, { transform: 'translateX(3px)' }, { transform: 'none' }], 160); }
    return;
  }
  // 가장 많이 겹친 자리에 놓는다
  const g = d.ghost.firstElementChild.getBoundingClientRect();
  d.ghost.remove();
  let top = null, most = 0;
  for (const el of $$('[data-to], #homes > *')) {
    const r = el.getBoundingClientRect(), to = el.dataset.to || el.dataset.at;
    const w = Math.min(g.right, r.right) - Math.max(g.left, r.left), h = Math.min(g.bottom, r.bottom + 30) - Math.max(g.top, r.top);
    if (w > 0 && h > 0 && w * h > most && to !== d.at && E.fits(G.st, E.lift(G.st, d.at, d.n), to)) { most = w * h; top = to; }
  }
  if (!(top && e.type === 'pointerup' && act((st) => E.move(st, d.at, d.n, top)))) render();
}
addEventListener('pointerup', drop);
addEventListener('pointercancel', drop);

window.solitaire = G;
