/* 리버시 — 화면. 진행은 ../duel.js */
import * as E from './engine.js';
import { duel } from '../duel.js';
import { $, rules, stone, store } from '../kit.js';
import { drawPlate } from './plate.js';

const C = 46, PAD = 24, NAME = { 1: '흑', '-1': '백' };

drawPlate($('#plate'));
rules(`<ul>
  <li>상대의 돌을 내 돌 사이에 끼울 수 있는 자리에만 놓는다. 가로, 세로, 대각선 어느 쪽이든 끼운 돌은 모두 뒤집는다.</li>
  <li>놓을 곳이 없으면 차례가 상대에게 넘어간다.</li>
  <li>둘 다 놓을 곳이 없으면 끝난다. 돌이 많은 쪽이 이긴다.</li>
</ul>`);
let hints = store.get('reversi.hints', true);

window.reversi = duel({
  id: 'reversi',
  names: NAME,
  ai: new URL('./ai.js', import.meta.url).href,
  levels: ['쉬움', '보통', '어려움'],
  setup: E.newGame, clone: E.clone, play: E.play,
  size: [C * 8 + PAD * 2, C * 8 + PAD * 2], cell: C, ring: 20,
  points: () => Array.from({ length: 64 }, (_, i) => [PAD + (i % 8 + .5) * C, PAD + ((i >> 3) + .5) * C]),
  grid() {
    const a = PAD, z = PAD + 8 * C;
    let s = '';
    for (let k = 1; k < 8; k++) s += `<line x1="${a}" y1="${a + k * C}" x2="${z}" y2="${a + k * C}"/><line x1="${a + k * C}" y1="${a}" x2="${a + k * C}" y2="${z}"/>`;
    s += `<rect class="edge" x="${a}" y="${a}" width="${8 * C}" height="${8 * C}"/>`;
    for (let k = 0; k < 8; k++) s += `<text class="coord" x="${a + (k + .5) * C}" y="${z + 17}">${'abcdefgh'[k]}</text><text class="coord" x="${a - 12}" y="${a + (k + .5) * C + 4}">${k + 1}</text>`;
    return s;
  },
  icon: (s) => stone(s),
  piece: (st, i) => (st.b[i] ? stone(st.b[i], 17.5) : ''),
  targets: (st) => (hints ? E.moves(st.b, st.turn).map((i) => ({ i, k: 'to' })) : []),
  tap: (st, sel, i) => (E.canPlay(st.b, i, st.turn) ? { move: i } : {}),
  who: (st, s) => `<span class="pt">${E.count(st.b, s)}</span>`,
  msg: (st) => (st.passed ? `${NAME[st.passed]}은 놓을 곳이 없어 ${NAME[st.turn]}이 이어서 둔다` : ''),
  bar: (st, G, render) => [['놓을 곳', () => { hints = !hints; store.set('reversi.hints', hints); render(); }, { on: hints, tip: '놓을 수 있는 자리를 점으로 보인다' }]],
  log: (r) => (r.pass ? '놓을 곳이 없다' : `${E.coord(r.i)} (${r.n})`),
  over: (st) => ({ body: `<ul class="toc"><li><span>흑</span><i></i><span>${E.count(st.b, 1)}</span></li><li><span>백</span><i></i><span>${E.count(st.b, -1)}</span></li></ul>`, sub: '돌의 수' }),
});
