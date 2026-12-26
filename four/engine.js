/* 사목 — 규칙. 일곱 줄 여섯 층. 줄을 고르면 맨 아래의 빈칸으로 떨어진다. 칸은 0–41 (왼쪽 위가 0), 흑(1)이 먼저 */
import '../lang.js';
export const W = 7, H = 6, CELLS = 42;
const at = (r, c) => r * W + c;
/** 넷이 될 수 있는 줄 모두, 그리고 칸마다 지나는 줄 */
export const LINES = [];
for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) for (const [y, x] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
  if (r + 3 * y < H && c + 3 * x < W && c + 3 * x >= 0) LINES.push([0, 1, 2, 3].map((k) => at(r + k * y, c + k * x)));
}
export const THROUGH = Array.from({ length: CELLS }, (_, i) => LINES.filter((l) => l.includes(i)));
/** 줄 c 에서 돌이 멈출 칸. 찼으면 −1 */
export function land(b, c) { for (let r = H - 1; r >= 0; r--) if (!b[at(r, c)]) return at(r, c); return -1; }
export const moves = (b) => [3, 2, 4, 1, 5, 0, 6].filter((c) => !b[c]);
export const newGame = () => ({ b: Array(CELLS).fill(0), turn: 1, ply: 0, last: null, line: null, result: null, log: [] });
export const clone = (st) => ({ ...st, b: st.b.slice(), log: st.log.slice() });
export function play(st, c) {
  const s = st.turn, i = land(st.b, c);
  st.b[i] = s; st.ply++; st.last = { to: i, fall: true };
  st.log.push({ s, c });
  const four = THROUGH[i].filter((l) => l.every((j) => st.b[j] === s));
  if (four.length) { st.line = [...new Set(four.flat())]; st.result = { winner: s, how: L('사목', '四つ並んだ') }; } else if (st.ply === CELLS) st.result = { winner: 0, how: L('판이 다 찼다', '盤が埋まった') };
  st.turn = -s;
  return st;
}
