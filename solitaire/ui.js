/* 솔리테어 — 화면. 끌어 옮기거나, 누르면 갈 만한 곳으로 간다 */
import * as E from './engine.js';
import { solo, mmss } from '../solo.js';
import { $, $$, FAST, rules, buttons } from '../kit.js';
import { face, back, nameOf, SHAPE } from '../cards.js';
import { felt } from '../felt.js';
import { drawPlate } from './plate.js';

drawPlate($('#plate'));
rules(L(`<ul>
  <li>무늬가 표시된 칸에 무늬별로 A부터 K까지 순서대로 쌓는다. 네 무늬를 모두 완성하면 승리한다.</li>
  <li>일곱 줄에서는 색이 다르고 숫자가 하나 작은 카드를 이어 붙인다. 앞면으로 연속된 카드는 한 번에 이동할 수 있다.</li>
  <li>빈 줄에는 K만 놓을 수 있다.</li>
  <li>남은 패는 눌러서 넘긴다. 모두 넘기면 처음부터 다시 넘길 수 있다.</li>
  <li>카드를 끌어서 이동하거나, 누르면 가능한 위치로 자동으로 이동한다.</li>
</ul>`, `<ul>
  <li>組札には、マークごとにAからKまで順に積む。四つともそろえば勝ち。</li>
  <li>七つの列には、色を交互にして一つずつ小さい数を重ねる。表向きに続いたカードはまとめて動かせる。</li>
  <li>空いた列にはKだけを置ける。</li>
  <li>山札は押してめくる。最後までめくったら、もう一度はじめからめくれる。</li>
  <li>引っぱって動かすか、押せば置ける所へ動く。</li>
</ul>`));

const G = { st: null, hist: [], tip: null, busy: false };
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
    [L('힌트', 'ヒント'), () => { G.tip = E.hint(st); if (G.tip) render(); }, { off: G.busy || E.won(st), tip: L('이동할 수 있는 카드 하나를 표시한다', '動かせるカードを一つ示す') }],
    E.open(st) ? [L('자동 완성', 'すべて積む'), finish, { off: G.busy }] : null,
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
  if (E.won(G.st)) { G.hist = []; S.done(true, { title: L('완성', 'すべて積んだ'), sub: L(`${G.st.moves}수`, `${G.st.moves}手`) }); render(); } else S.keep(G.st);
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
  if (E.won(G.st)) S.done(true, { title: L('완성', 'すべて積んだ'), sub: L(`${G.st.moves}수`, `${G.st.moves}手`) });
}

felt($('#felt'), G, E, { act, render, tap: (at) => at === 's' && (act((st) => E.flip(st)), true) });

window.solitaire = G;
