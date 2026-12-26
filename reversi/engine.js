/* 리버시 — 규칙: 상대의 돌을 사이에 끼울 수 있는 자리에만 놓고, 끼운 돌은 모두 뒤집는다. 놓을 곳이 없으면 차례를 넘긴다 */
import '../lang.js';
export const N = 8, CELLS = 64;
const DIR = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]];
/* 자리마다 여덟 방향으로 뻗은 줄 */
export const RAYS = Array.from({ length: CELLS }, (_, i) => DIR.map(([dx, dy]) => {
  const out = [];
  for (let x = i % N + dx, y = (i >> 3) + dy; x >= 0 && y >= 0 && x < N && y < N; x += dx, y += dy) out.push(y * N + x);
  return out;
}).filter((r) => r.length > 1));

export function flips(b, i, s) {
  const out = [];
  if (b[i]) return out;
  for (const r of RAYS[i]) {
    let k = 0;
    while (k < r.length && b[r[k]] === -s) k++;
    if (k && k < r.length && b[r[k]] === s) for (let n = 0; n < k; n++) out.push(r[n]);
  }
  return out;
}
export function canPlay(b, i, s) {
  if (b[i]) return false;
  for (const r of RAYS[i]) {
    if (b[r[0]] !== -s) continue;
    let k = 1;
    while (k < r.length && b[r[k]] === -s) k++;
    if (k < r.length && b[r[k]] === s) return true;
  }
  return false;
}
export const moves = (b, s) => { const out = []; for (let i = 0; i < CELLS; i++) if (canPlay(b, i, s)) out.push(i); return out; };
export const count = (b, s) => { let n = 0; for (let i = 0; i < CELLS; i++) if (b[i] === s) n++; return n; };
export const coord = (i) => `${'abcdefgh'[i % N]}${(i >> 3) + 1}`;

export function newGame() {
  const b = new Int8Array(CELLS);
  b[27] = b[36] = -1; b[28] = b[35] = 1;
  return { b, turn: 1, ply: 0, last: null, result: null, log: [], passed: 0 };
}
export const clone = (st) => ({ ...st, b: st.b.slice(), log: st.log.slice() });

export function play(st, i) {
  const s = st.turn, f = flips(st.b, i, s);
  st.b[i] = s;
  for (const j of f) st.b[j] = s;
  st.ply++;
  st.last = { to: i, turned: f };
  st.log.push({ s, i, n: f.length });
  st.passed = 0;
  if (moves(st.b, -s).length) st.turn = -s;
  else if (moves(st.b, s).length) { st.passed = -s; st.log.push({ s: -s, pass: true }); }   // 상대는 놓을 곳이 없다
  else {
    const d = count(st.b, 1) - count(st.b, -1);
    st.result = { winner: Math.sign(d), how: L(`${count(st.b, 1)} 대 ${count(st.b, -1)}`, `${count(st.b, 1)}対${count(st.b, -1)}`) };
  }
}
