/*
 * 만칼라 (칼라) — 규칙. 구멍은 0–13: 0–5 아래(1)의 구멍, 6 아래의 곳간, 7–12 위(−1)의 구멍, 13 위의 곳간. 씨는 번호가 커지는 쪽으로 하나씩 뿌린다
 *   마지막 씨가 제 곳간에 들어가면 한 번 더. 비어 있던 제 구멍에 떨어지면 맞은편의 씨까지 거둔다. 한쪽이 다 비면 남은 씨는 그 구멍의 임자가 갖는다
 */
import '../lang.js';
export const CELLS = 14;
export const store = (s) => (s > 0 ? 6 : 13);
export const pits = (s) => (s > 0 ? [0, 1, 2, 3, 4, 5] : [7, 8, 9, 10, 11, 12]);
export const newGame = () => ({ b: [4, 4, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 4, 0], turn: 1, ply: 0, again: false, last: null, result: null, log: [] });
export const clone = (st) => ({ ...st, b: st.b.slice(), log: st.log.slice() });
export const moves = (b, s) => pits(s).filter((i) => b[i]);
/** 씨를 뿌린다. b 를 바꾸고 { path 지난 구멍, took 거둔 씨, again } 을 돌려준다 */
export function sow(b, i, s) {
  const mine = store(s), his = store(-s), path = [];
  let n = b[i], j = i, took = 0;
  b[i] = 0;
  while (n) { j = (j + 1) % 14; if (j === his) continue; b[j]++; n--; path.push(j); }
  if (j !== mine && b[j] === 1 && (s > 0 ? j < 6 : j > 6) && b[12 - j]) { took = b[12 - j] + 1; b[mine] += took; b[j] = b[12 - j] = 0; }
  return { path, took, again: j === mine };
}
export const ended = (b) => !moves(b, 1).length || !moves(b, -1).length;
/** 끝나면 남은 씨를 곳간에 넣는다 */
export function sweep(b) { for (const s of [1, -1]) for (const i of pits(s)) { b[store(s)] += b[i]; b[i] = 0; } }
export function play(st, i) {
  const s = st.turn, n = st.b[i], { path, took, again } = sow(st.b, i, s);
  st.ply++;
  st.log.push({ s, i, n, took, again });
  st.last = { from: i, path, took };
  st.again = again;
  if (ended(st.b)) {
    sweep(st.b);
    const d = st.b[6] - st.b[13];
    st.again = false;
    st.result = { winner: Math.sign(d), how: L(`${st.b[6]} 대 ${st.b[13]}`, `${st.b[6]}対${st.b[13]}`) };
  }
  if (!st.again) st.turn = -s;
  return st;
}
