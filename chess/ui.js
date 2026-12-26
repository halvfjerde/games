/* 체스 — 화면. 진행은 ../duel.js */
import * as E from './engine.js';
import { duel } from '../duel.js';
import { $, rules } from '../kit.js';
import { piece } from './pieces.js';
import { drawPlate } from './plate.js';

const C = 46, PAD = 24;

drawPlate($('#plate'));
rules(L(`<ul>
  <li>백이 먼저 둔다. 상대의 킹을 체크메이트, 즉 체크를 피할 수 없는 상태로 만들면 승리한다.</li>
  <li>킹은 모든 방향으로 한 칸. 퀸은 모든 방향, 룩은 직선, 비숍은 대각선으로 거리 제한 없이 이동한다.</li>
  <li>나이트는 직선으로 두 칸 간 뒤 옆으로 한 칸 이동한다. 다른 기물을 뛰어넘을 수 있다.</li>
  <li>폰은 전방으로 한 칸(처음에는 두 칸까지) 이동하고, 대각선 전방의 기물을 잡는다. 마지막 줄에 도달하면 다른 기물로 승격한다.</li>
  <li>캐슬링: 킹과 룩이 한 번도 이동하지 않았고 사이가 비어 있으면, 킹이 룩 방향으로 두 칸 이동하고 룩이 그 안쪽에 선다. 체크 상태이거나 공격받는 칸을 지날 때는 할 수 없다.</li>
  <li>앙파상: 상대의 폰이 두 칸 전진해 자신의 폰 옆에 서면, 바로 다음 수에 한해 한 칸 전진한 것으로 보고 잡을 수 있다.</li>
  <li>체크가 아닌데 둘 수가 없거나(스테일메이트), 동일 국면이 3회 나오거나, 50수 동안 잡은 기물과 폰의 이동이 모두 없으면 무승부이다.</li>
</ul>`, `<ul>
  <li>白が先に指す。相手のキングを、どうしても逃げられないようにすれば（チェックメイト）勝ち。</li>
  <li>キングはどの向きにも1マス。クイーンはどの向きにも、ルークは縦横に、ビショップは斜めにどこまでも。</li>
  <li>ナイトは縦横に2マス進んで横に1マス。ほかの駒を飛び越える。</li>
  <li>ポーンは前に1マス（最初だけ2マスまで）進み、斜め前の駒を取る。一番奥に着くとほかの駒になる（昇格）。</li>
  <li>キャスリング：キングとルークがまだ動いておらず、間が空いていれば、キングがルークのほうへ2マス進み、ルークがその内側に立つ。チェックされているときや、狙われたマスを通るときはできない。</li>
  <li>アンパッサン：相手のポーンが2マス進んで自分のポーンの横に来たら、すぐ次の手で、1マス進んだものとして取れる。</li>
  <li>チェックではないのに動かせる駒がない（ステイルメイト）、同じ局面が三回現れる、50手のあいだ取りもポーンの動きもない、のどれかで引き分け。</li>
</ul>`));

const FULL = [0, 8, 2, 2, 2, 1], WORTH = [0, 1, 3, 3, 5, 9, 0];
/** 처음에 있던 것 가운데 없어진 상대의 말 (승격으로 늘어난 것은 셈하지 않는다) */
function took(st, s) {
  const left = FULL.slice();
  for (const v of st.b) if (v * s < 0 && -v * s < 6) left[-v * s]--;
  return [5, 4, 3, 2, 1].flatMap((k) => Array(Math.max(0, left[k])).fill(-s * k));
}
const lead = (st, s) => st.b.reduce((a, v) => a + Math.sign(v) * s * WORTH[Math.abs(v)], 0);
const PRO = [[5, L('퀸', 'クイーン')], [4, L('룩', 'ルーク')], [3, L('비숍', 'ビショップ')], [2, L('나이트', 'ナイト')]];

window.chess = duel({
  id: 'chess',
  names: { 1: L('백', '白'), '-1': L('흑', '黒') },
  ai: new URL('./ai.js', import.meta.url).href,
  levels: L(['쉬움', '보통', '어려움'], ['やさしい', 'ふつう', 'むずかしい']),
  setup: E.newGame, clone: E.clone, play: E.play,
  plain: ({ b, turn, ply, rights, ep, quiet }) => ({ b, turn, ply, rights, ep, quiet }),
  size: [C * 8 + PAD * 2, C * 8 + PAD * 2], cell: C, ring: 21,
  points: (flip) => Array.from({ length: 64 }, (_, i) => { const k = flip ? 63 - i : i; return [PAD + ((k & 7) + .5) * C, PAD + ((k >> 3) + .5) * C]; }),
  grid(flip) {
    const a = PAD, z = PAD + 8 * C;
    let s = '';
    for (let k = 0; k < 64; k++) if (((k >> 3) + k) & 1) s += `<rect class="sq" x="${a + (k & 7) * C}" y="${a + (k >> 3) * C}" width="${C}" height="${C}"/>`;
    s += `<rect class="edge" x="${a}" y="${a}" width="${8 * C}" height="${8 * C}"/>`;
    for (let k = 0; k < 8; k++) { const f = flip ? 7 - k : k; s += `<text class="coord" x="${a + (k + .5) * C}" y="${z + 17}">${'abcdefgh'[f]}</text><text class="coord" x="${a - 12}" y="${a + (k + .5) * C + 4}">${8 - f}</text>`; }
    return s;
  },
  icon: (s) => piece(s * E.K),
  piece: (st, i) => (st.b[i] ? piece(st.b[i], 1.08) : ''),
  marks(st, P) {
    if (st.result && !st.result.winner) return '';
    if (!E.inCheck(st)) return '';
    const [x, y] = P[E.king(st.b, st.turn)];
    return `<circle class="danger" cx="${x}" cy="${y}" r="21.5"/>`;
  },
  targets(st, sel) {
    if (sel == null) return [];
    if (sel.to != null) return [{ i: sel.from, k: 'sel' }, { i: sel.to, k: 'sel' }];
    return [{ i: sel, k: 'sel' }, ...E.targets(st, sel).map((i) => ({ i, k: st.b[i] ? 'hit' : 'to' }))];
  },
  tap(st, sel, i) {
    if (typeof sel === 'number' && E.targets(st, sel).includes(i)) {
      const up = Math.abs(st.b[sel]) === E.P && (i < 8 || i > 55);
      return up ? { sel: { from: sel, to: i } } : { move: sel * 64 + i };   // 승격은 무엇이 될지 고른 다음에
    }
    return st.b[i] * st.turn > 0 && i !== sel ? { sel: i } : {};
  },
  who(st, s) { const d = lead(st, s); return `<span class="took" aria-hidden="true">${took(st, s).map((v) => `<svg viewBox="-20 -20 40 40">${piece(v)}</svg>`).join('')}</span>${d > 0 ? `<span class="pt" data-tip="${L('잡은 기물의 점수 차이', '取った駒の価値の差')}">+${d}</span>` : ''}`; },
  msg: (st, sel) => (sel && sel.to != null ? L('승격할 기물을 선택한다', '何に昇格するか選ぶ') : !st.result && E.inCheck(st) ? `<span class="warn">${L('체크다', 'チェック')}</span>` : ''),
  acts: (st, G, move) => (G.sel && G.sel.to != null ? PRO.map(([k, name]) => [name, () => move(G.sel.from * 64 + G.sel.to + k * 4096)]) : []),
  info: (st) => L(`${(st.ply >> 1) + 1}수째`, `${(st.ply >> 1) + 1}手目`),
  log: (r) => r.san,
});
