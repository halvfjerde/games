/* 프리셀 — 화면. 카드를 쥐는 것은 ../felt.js */
import * as E from './engine.js';
import { solo, mmss } from '../solo.js';
import { $, $$, FAST, rules, buttons } from '../kit.js';
import { suit, face, nameOf, SHAPE } from '../cards.js';
import { felt } from '../felt.js';
import { drawPlate } from './plate.js';

drawPlate($('#plate'));
rules(L(`<ul>
  <li>카드 52장이 모두 앞면으로 배열된다. 무늬가 표시된 칸에 무늬별로 A부터 K까지 쌓으면 승리한다.</li>
  <li>여덟 줄에서는 색이 다르고 숫자가 하나 작은 카드를 이어 붙인다. 빈 줄에는 어떤 카드든 놓을 수 있다.</li>
  <li>왼쪽 위의 빈칸 넷에는 카드를 한 장씩 임시로 보관할 수 있다.</li>
  <li>연속된 카드는 빈칸과 빈 줄의 수에 따라 한 번에 이동할 수 있다.</li>
  <li>카드를 끌어서 이동하거나, 누르면 가능한 위치로 자동으로 이동한다. 번호가 같은 판은 배열이 항상 동일하다.</li>
</ul>`, `<ul>
  <li>52枚がすべて表向きに並んでいる。組札にマークごとにAからKまで積めば勝ち。</li>
  <li>八つの列には、色を交互にして一つずつ小さい数を重ねる。空いた列には何でも置ける。</li>
  <li>左上の四つの空き枠には、カードを1枚ずつ一時的に置ける。</li>
  <li>続いたカードは、空き枠と空いた列の分だけまとめて動かせる。</li>
  <li>引っぱって動かすか、押せば置ける所へ動く。同じ番号の盤面はいつも同じ。</li>
</ul>`));

const G = { st: null, hist: [], tip: null, busy: false };
const S = solo({ id: 'freecell', begin, resume, tick: (s) => { $('#clock').textContent = mmss(s); }, names: { r: L('무작위', 'おまかせ'), d: L('오늘의 판', '今日の盤面') } });
/** 날마다 하나. 풀리지 않는 11982 번은 건너뛴다 */
const today = () => { const d = new Date(), n = (d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate()) * 7919 % 32000 + 1; return n === 11982 ? 1 : n; };
const any = () => { let n; do n = 1 + ((Math.random() * 32000) | 0); while (n === 11982); return n; };

function begin(level) { G.hist = []; G.st = S.open(level, E.deal(level === 'd' ? today() : any())); render(); }
function resume(st, level, sec) { G.hist = []; G.st = S.open(level, st, sec); render(); }

const card = (c, at, n) => `<div class="card" data-at="${at}"${n == null ? '' : ` data-n="${n}"`} role="button" aria-label="${nameOf(c)}">${face(c)}</div>`;
const hole = (at, inner = '') => `<div class="hole" data-at="${at}">${inner}</div>`;

function render() {
  const st = G.st;
  $('#free').innerHTML = st.free.map((c, k) => (c == null ? hole(`f${k}`) : card(c, `f${k}`))).join('');
  $('#homes').innerHTML = st.home.map((n, s) => (n ? card(s * 13 + n - 1, `h${s}`) : hole(`h${s}`, `<svg viewBox="0 0 10 10" aria-hidden="true"><path d="${SHAPE[s]}"/></svg>`))).join('');
  $('#cols').innerHTML = st.col.map((c, k) => `<div class="col" data-to="c${k}" style="--n:${Math.max(1, c.length)}">${c.length ? '' : hole(`c${k}`)}${c.map((x, n) => card(x, `c${k}`, n)).join('')}</div>`).join('');
  if (G.tip) for (const at of [G.tip.from, G.tip.to]) { const els = $$(`[data-at="${at}"]`), el = at === G.tip.from && G.tip.n != null ? els[G.tip.n] : els[els.length - 1]; if (el) el.classList.add('tip'); }
  G.tip = null;
  $('#no').textContent = L(`${st.no}번 판`, `${st.no}番`);
  $('#count').textContent = L(`${st.moves}수`, `${st.moves}手`);
  buttons($('#bar'), [
    [L('무르기', '戻す'), undo, { off: !G.hist.length || G.busy }],
    [L('힌트', 'ヒント'), () => { G.tip = E.hint(st); if (G.tip) render(); }, { off: G.busy || E.won(st), tip: L('이동할 만한 카드 하나를 표시한다', '動かせそうなカードを一つ示す') }],
    E.open(st) ? [L('자동 완성', 'すべて積む'), finish, { off: G.busy }] : [L('재시작', '最初から'), () => { G.hist = []; G.st = E.deal(st.no); S.keep(G.st); render(); }, { off: !st.moves || G.busy, tip: L('같은 판을 다시 시작한다', '同じ盤面を最初から') }],
    [L('새 판', '新しく'), S.menu],
  ]);
}

function end() { G.hist = []; S.done(true, { title: L('완성', 'すべて積んだ'), sub: L(`${G.st.no}번 판, ${G.st.moves}수`, `${G.st.no}番、${G.st.moves}手`) }); render(); }
function act(fn) {
  if (G.busy) return false;
  const was = E.clone(G.st);
  if (!fn(G.st)) return false;
  G.hist.push(was);
  if (G.hist.length > 400) G.hist.shift();
  S.run(true);
  render();
  if (E.won(G.st)) end(); else S.keep(G.st);
  return true;
}
function undo() { if (!G.hist.length) return; const m = G.st.moves; G.st = G.hist.pop(); G.st.moves = m + 1; S.keep(G.st); render(); }
async function finish() {
  G.busy = true;
  while (!E.won(G.st)) {
    const at = [...G.st.free.map((_, k) => `f${k}`), ...G.st.col.map((_, k) => `c${k}`)].find((a) => { const x = E.lift(G.st, a); return x.length && E.fits(G.st, x, `h${suit(x[0])}`); });
    if (!at) break;
    E.move(G.st, at, undefined, `h${suit(E.lift(G.st, at)[0])}`);
    render();
    await new Promise((r) => setTimeout(r, FAST ? 0 : 60));
  }
  G.busy = false;
  if (E.won(G.st)) end(); else render();
}
felt($('#felt'), G, E, { act, render });
window.freecell = G;
