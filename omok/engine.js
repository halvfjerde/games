/*
 * 오목 — 규칙 (15줄)
 *   가로·세로·대각선으로 꼭 다섯을 이으면 이긴다. 여섯 이상은 이긴 것으로 치지 않는다.
 *   한 수로 열린 셋을 둘 이상 만드는 자리(쌍삼)에는 흑도 백도 놓지 못한다. 다섯이 되는 수면 놓을 수 있다.
 */
import '../lang.js';
export const N = 15, CELLS = N * N;
export const DIRS = [1, N, N + 1, N - 1];
const DX = [1, 0, 1, -1], DY = [0, 1, 1, 1];

export const newGame = () => ({ b: new Int8Array(CELLS), turn: 1, ply: 0, last: null, result: null, log: [], line: null });
export const clone = (st) => ({ ...st, b: st.b.slice(), log: st.log.slice() });
export const coord = (i) => `${'ABCDEFGHIJKLMNO'[i % N]}${N - ((i / N) | 0)}`;

/** i 에서 d 방향으로 k 걸음. 판을 벗어나면 −1 */
function go(i, d, k) {
  const x = i % N + DX[d] * k, y = ((i / N) | 0) + DY[d] * k;
  return x < 0 || y < 0 || x >= N || y >= N ? -1 : y * N + x;
}
/** i 를 지나는 s 의 이어진 돌의 양 끝 [뒤로 몇, 앞으로 몇] (i 는 s 의 돌로 친다) */
function run(b, i, d, s) {
  let p = 0, q = 0, j;
  while ((j = go(i, d, -(p + 1))) >= 0 && b[j] === s) p++;
  while ((j = go(i, d, q + 1)) >= 0 && b[j] === s) q++;
  return [p, q];
}
/** i 에 놓인 s 의 돌로 꼭 다섯이 되었으면 그 다섯 자리 */
export function five(b, i, s) {
  for (let d = 0; d < 4; d++) {
    const [p, q] = run(b, i, d, s);
    if (p + q + 1 === 5) return Array.from({ length: 5 }, (_, k) => go(i, d, k - p));
  }
  return null;
}
/** 빈 자리 e 에 놓으면 d 방향으로 꼭 다섯이 되는가 */
const makesFive = (b, e, d, s) => { if (e < 0 || b[e]) return false; const [p, q] = run(b, e, d, s); return p + q + 1 === 5; };

/** i 에 s 를 놓아 (이미 놓였다고 본다) d 방향으로 열린 셋이 되는가: 한 점을 더하면 양쪽이 열린 넷이 되는 셋 */
function openThree(b, i, d, s) {
  for (let k = -3; k <= 3; k++) {
    if (!k) continue;
    const e = go(i, d, k);
    if (e < 0 || b[e]) continue;
    b[e] = s;
    const [p, q] = run(b, e, d, s);
    const near = k < 0 ? q >= -k : p >= k;   // 그 넷에 i 가 들어 있어야 한다
    const ok = near && p + q + 1 === 4 && makesFive(b, go(e, d, -(p + 1)), d, s) && makesFive(b, go(e, d, q + 1), d, s);
    b[e] = 0;
    if (ok) return true;
  }
  return false;
}
/** 쌍삼이라 놓지 못하는 자리인가 */
export function forbidden(b, i, s) {
  b[i] = s;
  let n = 0;
  if (!five(b, i, s)) for (let d = 0; d < 4; d++) if (openThree(b, i, d, s)) n++;
  b[i] = 0;
  return n > 1;
}

export function play(st, i) {
  const s = st.turn;
  st.b[i] = s;
  st.ply++;
  st.log.push({ s, i });
  st.last = { to: i };
  st.line = five(st.b, i, s);
  if (st.line) st.result = { winner: s, how: L('오목', '五つ並んだ') };
  else if (st.ply === CELLS) st.result = { winner: 0, how: L('판이 다 찼다', '盤が埋まった') };
  st.turn = -s;
}
