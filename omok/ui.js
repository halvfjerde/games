/* 오목 — 화면. 진행은 ../duel.js */
import * as E from './engine.js';
import { duel } from '../duel.js';
import { $, rules, stone } from '../kit.js';
import { drawPlate } from './plate.js';

const C = 26, PAD = 24, R = 11.6;
const STARS = [3, 7, 11].flatMap((y) => [3, 7, 11].map((x) => y * E.N + x)).filter((_, k) => k % 2 === 0);

drawPlate($('#plate'));
rules(`<ul>
  <li>가로, 세로, 대각선으로 꼭 다섯을 먼저 이으면 이긴다. 여섯 이상은 치지 않는다.</li>
  <li>열린 셋을 한꺼번에 둘 만드는 자리(쌍삼)에는 흑도 백도 놓지 못한다. 그 수로 다섯이 되면 놓을 수 있다.</li>
  <li>열린 셋이란 한 점을 더하면 양쪽이 뚫린 넷이 되는 셋이다.</li>
</ul>`);

window.omok = duel({
  id: 'omok',
  names: { 1: '흑', '-1': '백' },
  ai: new URL('./ai.js', import.meta.url).href,
  levels: ['쉬움', '보통', '어려움'],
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
    if (E.forbidden(st.b, i, st.turn)) { this.warn = '쌍삼이라 놓지 못한다'; window.omok.no = i; return {}; }
    return { move: i };
  },
  msg() { return this.warn && `<span class="warn">${this.warn}</span>`; },
  log: (r) => E.coord(r.i),
});
