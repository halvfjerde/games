/* 오목 — 화면. 진행은 ../duel.js */
import * as E from './engine.js';
import { duel } from '../duel.js';
import { $, rules, stone } from '../kit.js';
import { drawPlate } from './plate.js';

const C = 26, PAD = 24, R = 11.6;
const STARS = [3, 7, 11].flatMap((y) => [3, 7, 11].map((x) => y * E.N + x)).filter((_, k) => k % 2 === 0);

drawPlate($('#plate'));
rules(L(`<ul>
  <li>가로, 세로, 대각선으로 정확히 다섯을 먼저 연결하면 승리한다. 여섯 이상은 인정하지 않는다.</li>
  <li>열린 셋을 동시에 둘 만드는 자리(쌍삼)는 흑과 백 모두 금지된다. 그 수로 다섯이 완성되면 허용된다.</li>
  <li>열린 셋이란 한 점을 추가하면 양쪽이 열린 넷이 되는 셋이다.</li>
</ul>`, `<ul>
  <li>縦・横・斜めのどれかに、ちょうど五つを先に並べれば勝ち。六つ以上は数えない。</li>
  <li>開いた三を同時に二つ作る所（三三）には、黒も白も打てない。その手で五つになるなら打てる。</li>
  <li>開いた三とは、もう一つ打つと両端の空いた四になる三のこと。</li>
</ul>`));

window.omok = duel({
  id: 'omok',
  names: { 1: L('흑', '黒'), '-1': L('백', '白') },
  ai: new URL('./ai.js', import.meta.url).href,
  levels: L(['쉬움', '보통', '어려움'], ['やさしい', 'ふつう', 'むずかしい']),
  setup: E.newGame, clone: E.clone, play: E.play,
  size: [C * 14 + PAD * 2, C * 14 + PAD * 2], cell: C, ring: R + 2.4, dot: 3.4, place: true,
  points: () => Array.from({ length: E.CELLS }, (_, i) => [PAD + (i % E.N) * C, PAD + ((i / E.N) | 0) * C]),
  grid(_, P) {
    const a = PAD, z = PAD + 14 * C;
    let s = '';
    for (let k = 1; k < 14; k++) s += `<line x1="${a}" y1="${a + k * C}" x2="${z}" y2="${a + k * C}"/><line x1="${a + k * C}" y1="${a}" x2="${a + k * C}" y2="${z}"/>`;
    return `${s}<rect class="edge" x="${a}" y="${a}" width="${14 * C}" height="${14 * C}"/>${STARS.map((i) => `<circle class="star" cx="${P[i][0]}" cy="${P[i][1]}" r="2.6"/>`).join('')}`;
  },
  icon: (s) => stone(s),
  piece: (st, i) => (st.b[i] ? stone(st.b[i], R) : ''),
  marks: (st, P, G) => (st.line ? st.line.map((i) => `<circle class="last" cx="${P[i][0]}" cy="${P[i][1]}" r="${R + 2.4}"/>`).join('') : '')
    + (G.no == null ? '' : `<path class="no" d="M${P[G.no][0] - 6} ${P[G.no][1] - 6}l12 12m0 -12l-12 12"/>`),
  targets: () => [],
  tap(st, sel, i) {
    this.warn = '';
    window.omok.no = null;
    if (st.b[i]) return {};
    if (E.forbidden(st.b, i, st.turn)) { this.warn = L('쌍삼이므로 놓을 수 없다', '三三なので打てない'); window.omok.no = i; return {}; }
    return { move: i };
  },
  msg() { return this.warn && `<span class="warn">${this.warn}</span>`; },
  log: (r) => E.coord(r.i),
});
