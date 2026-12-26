/* 고누 — 화면. 진행은 ../duel.js. 고르기는 (옮길 말) → 갈 곳 → 꼰이면 떼어 낼 말 */
import * as E from './engine.js';
import { duel } from '../duel.js';
import { $, rules, stone } from '../kit.js';
import { drawPlate } from './plate.js';

const MID = 200, S = [164, 109, 54];
const DX = [-1, 0, 1, 1, 1, 0, -1, -1], DY = [-1, -1, -1, 0, 1, 1, 1, 0];
const xy = (i) => [MID + DX[i & 7] * S[i >> 3], MID + DY[i & 7] * S[i >> 3]];

drawPlate($('#plate'));
rules(L(`<ul>
  <li>배치: 말을 12개씩, 번갈아 교차점에 하나씩 놓는다.</li>
  <li>선 위에 자신의 말 셋이 나란하면 「꼰」이다. 상대의 말 하나를 선택해 제거한다.</li>
  <li>배치하는 동안 말이 제거된 자리는 표시해 두고, 아무도 놓을 수 없다.</li>
  <li>이동: 배치가 끝나면 표시를 지우고, 선을 따라 한 칸씩 이동한다. 꼰이 될 때마다 상대의 말을 제거한다.</li>
  <li>상대의 말이 둘만 남거나 이동할 말이 없으면 승리한다. ${E.QUIET}수 동안 제거한 말이 없으면 무승부이다.</li>
</ul>`, `<ul>
  <li>置く：12個ずつの駒を、交互に交点へ一つずつ置く。</li>
  <li>線の上に自分の駒が三つ並べば「コン」。相手の駒を一つ選んで取る。</li>
  <li>置いているあいだは、駒を取った所に印を付け、誰も置けない。</li>
  <li>動かす：全部置いたら印を片付け、線に沿って1マスずつ動かす。コンができるたびに取る。</li>
  <li>相手の駒が二つだけになるか、動かせる駒がなくなれば勝ち。${E.QUIET}手のあいだ取れなければ引き分け。</li>
</ul>`));

window.gonu = duel({
  id: 'gonu',
  names: { 1: L('흑', '黒'), '-1': L('백', '白') },
  ai: new URL('./ai.js', import.meta.url).href,
  levels: L(['쉬움', '보통', '어려움'], ['やさしい', 'ふつう', 'むずかしい']),
  setup: E.newGame, clone: E.clone, play: E.play,
  size: [400, 400], cell: 50, ring: 20,
  points: () => Array.from({ length: 24 }, (_, i) => xy(i)),
  grid(_, P) {
    const l = (a, b) => `<line x1="${P[a][0]}" y1="${P[a][1]}" x2="${P[b][0]}" y2="${P[b][1]}"/>`;
    let s = '';
    for (const d of S) s += `<rect class="edge" x="${MID - d}" y="${MID - d}" width="${2 * d}" height="${2 * d}"/>`;
    for (let k = 0; k < 8; k++) s += l(k, 16 + k);
    return s + P.map(([x, y]) => `<circle class="node" cx="${x}" cy="${y}" r="3.4"/>`).join('');
  },
  icon: (s) => stone(s),
  piece: (st, i) => (st.b[i] ? stone(st.b[i], 16.5) : st.x[i] ? '<path class="x" d="M-7 -7L7 7M7 -7L-7 7"/>' : ''),
  targets(st, sel) {
    if (sel && sel.to != null) return [...(sel.from < 24 ? [{ i: sel.from, k: 'sel' }] : []), { i: sel.to, k: 'sel' }, ...cells((i) => st.b[i] === -st.turn).map((i) => ({ i, k: 'hit' }))];
    if (sel) return [{ i: sel.from, k: 'sel' }, ...E.steps(st).filter(([f]) => f === sel.from).map(([, i]) => ({ i, k: 'to' }))];
    return [];
  },
  tap(st, sel, i) {
    const go = (from) => {
      if (E.mills(st.b, from, i, st.turn) && cells((c) => st.b[c] === -st.turn).length) return { sel: { from, to: i } };   // 꼰: 떼어 낼 말을 고른다
      return { move: E.enc(from, i) };
    };
    if (sel && sel.to != null) return st.b[i] === -st.turn ? { move: E.enc(sel.from, sel.to, i) } : {};
    if (st.putting) return !st.b[i] && !st.x[i] ? go(E.HAND) : {};
    if (sel && E.ADJ[sel.from].includes(i) && !st.b[i]) return go(sel.from);
    return st.b[i] === st.turn && !(sel && sel.from === i) ? { sel: { from: i } } : {};
  },
  who: (st, s) => (st.putting ? `<span class="hand ${s > 0 ? 'b' : 'w'}" aria-hidden="true">${'<i></i>'.repeat(st.hand[s > 0 ? 0 : 1])}</span>` : '') + `<span class="pt">${E.pieces(st.b, s)}<small>${L('판 위', '盤上')}</small></span>`,
  msg: (st, sel) => (sel && sel.to != null ? L('꼰이다. 제거할 말을 선택한다', 'コン。取る駒を選ぶ') : st.putting ? '' : sel ? L('선을 따라 한 칸', '線に沿って1マス') : ''),
  log: (r) => `${r.from < 24 ? `${E.coord(r.from)}–` : ''}${E.coord(r.to)}${r.cap < 24 ? ` ×${E.coord(r.cap)}` : ''}`,
});
function cells(ok) { const out = []; for (let i = 0; i < 24; i++) if (ok(i)) out.push(i); return out; }
