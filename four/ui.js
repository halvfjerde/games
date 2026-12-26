/* 사목 — 화면. 진행은 ../duel.js */
import * as E from './engine.js';
import { duel } from '../duel.js';
import { $, rules, stone } from '../kit.js';
import { drawPlate } from './plate.js';

const C = 54, PAD = 14;

drawPlate($('#plate'));
rules(L(`<ul>
  <li>번갈아 한 줄을 선택해 돌을 떨어뜨린다. 돌은 그 줄의 가장 아래 빈칸에 쌓인다.</li>
  <li>가로, 세로, 대각선으로 넷을 먼저 연결하면 승리한다.</li>
  <li>판이 가득 찰 때까지 아무도 연결하지 못하면 무승부이다.</li>
</ul>`, `<ul>
  <li>交互に列を一つ選んで石を落とす。石はその列の一番下の空きに積まれる。</li>
  <li>縦・横・斜めのどれかに、先に四つ並べれば勝ち。</li>
  <li>だれも並べられないまま盤が埋まれば引き分け。</li>
</ul>`));

window.four = duel({
  id: 'four',
  names: { 1: L('흑', '黒'), '-1': L('백', '白') },
  ai: new URL('./ai.js', import.meta.url).href,
  levels: L(['쉬움', '보통', '어려움'], ['やさしい', 'ふつう', 'むずかしい']),
  setup: E.newGame, clone: E.clone, play: E.play,
  plain: ({ b, turn, ply }) => ({ b, turn, ply }),
  size: [C * E.W + PAD * 2, C * E.H + PAD * 2], cell: C, ring: 10,
  points: () => Array.from({ length: E.CELLS }, (_, i) => [PAD + (i % E.W + .5) * C, PAD + (((i / E.W) | 0) + .5) * C]),
  grid: (_, P) => `<rect class="edge" x="${PAD - 4}" y="${PAD - 4}" width="${C * E.W + 8}" height="${C * E.H + 8}"/>${P.map(([x, y]) => `<circle class="cup" cx="${x}" cy="${y}" r="22"/>`).join('')}`,
  icon: (s) => stone(s),
  piece: (st, i) => (st.b[i] ? stone(st.b[i], 21, st.line && st.line.includes(i) ? '<circle class="win" r="8"/>' : '') : ''),
  targets: (st) => E.moves(st.b).map((c) => ({ i: E.land(st.b, c), k: 'to' })),
  tap: (st, sel, i) => (st.b[i % E.W] ? {} : { move: i % E.W }),
  log: (r) => L(`${r.c + 1}번째 줄`, `${r.c + 1}列目`),
});
