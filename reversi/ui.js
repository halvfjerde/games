/* 리버시 — 화면. 진행은 ../duel.js */
import * as E from './engine.js';
import { duel } from '../duel.js';
import { $, rules, stone, store } from '../kit.js';
import { drawPlate } from './plate.js';

const C = 46, PAD = 24, NAME = { 1: L('흑', '黒'), '-1': L('백', '白') };

drawPlate($('#plate'));
rules(L(`<ul>
  <li>상대의 돌을 자신의 돌 사이에 끼울 수 있는 자리에만 놓을 수 있다. 가로, 세로, 대각선 모든 방향에서 끼운 돌을 전부 뒤집는다.</li>
  <li>놓을 곳이 없으면 차례가 상대에게 넘어간다.</li>
  <li>쌍방 모두 놓을 곳이 없으면 종료된다. 돌이 많은 쪽이 승리한다.</li>
</ul>`, `<ul>
  <li>相手の石を自分の石ではさめる所にだけ打てる。縦・横・斜めのどの向きでも、はさんだ石はすべて裏返す。</li>
  <li>打てる所がなければ、番は相手に移る。</li>
  <li>二人とも打てる所がなくなれば終わり。石の多いほうの勝ち。</li>
</ul>`));
let hints = store.get('reversi.hints', true);

window.reversi = duel({
  id: 'reversi',
  names: NAME,
  ai: new URL('./ai.js', import.meta.url).href,
  levels: L(['쉬움', '보통', '어려움'], ['やさしい', 'ふつう', 'むずかしい']),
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
  msg: (st) => (st.passed ? L(`${NAME[st.passed]}은 놓을 곳이 없어 ${NAME[st.turn]}이 이어서 둔다`, `${NAME[st.passed]}は打てる所がなく、${NAME[st.turn]}が続けて打つ`) : ''),
  bar: (st, G, render) => [[L('놓을 곳', '打てる所'), () => { hints = !hints; store.set('reversi.hints', hints); render(); }, { on: hints, tip: L('놓을 수 있는 자리를 점으로 표시한다', '打てる所を点で示す') }]],
  log: (r) => (r.pass ? L('놓을 곳이 없다', '打てる所がない') : `${E.coord(r.i)} (${r.n})`),
  over: (st) => ({ body: `<ul class="toc"><li><span>${NAME[1]}</span><i></i><span>${E.count(st.b, 1)}</span></li><li><span>${NAME[-1]}</span><i></i><span>${E.count(st.b, -1)}</span></li></ul>`, sub: L('돌의 수', '石の数') }),
});
