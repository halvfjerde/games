/* 쇼기 — CPU: 잡는 수를 끝까지 보는 알파베타. 말의 값에 자리와 왕 둘레의 지킴·노림을 더해 셈한다 */
import { CELLS, UP, DROP, FU, KY, KE, GI, KI, KA, HI, OU, attacked, pseudo, apply, undo, reach, moves as legal } from './engine.js';
import { search, keys, strength, WIN } from '../search.js';

const VALUE = [0, 90, 260, 290, 420, 500, 760, 940, 0, 480, 470, 470, 490, 0, 1020, 1220];
/** 손에 든 말은 어디에든 놓을 수 있어 조금 더 친다 */
const HELD = [0, 105, 290, 310, 460, 545, 850, 1040];
/* 자리의 값 (先手가 아래에서 본 것) */
const SPOT = Array.from({ length: 16 }, (_, k) => Array.from({ length: CELLS }, (_, i) => {
  const r = 8 - ((i / 9) | 0), c = i % 9, mid = 4 - Math.abs(c - 4);   // r: 제 쪽에서 몇째 줄
  if (k === FU) return r * 4 + (c === 7 && r > 2 ? 10 : 0) + (mid >= 2 && r === 3 ? 4 : 0);
  if (k === GI) return r === 0 ? -12 : Math.min(r, 5) * 5 + mid * 2;
  if (k === KI) return (r === 1 ? 14 : r === 2 ? 6 : r === 0 ? 0 : -4) + (c < 5 ? 5 : 0);
  if (k === KE) return r >= 2 ? 6 : 0;
  if (k === OU) return (r === 0 ? 30 : r === 1 ? 16 : -26 * r) + (c <= 2 ? 34 - c * 5 : c >= 6 ? 20 : 0);
  if (k === KA) return mid * 2;
  if (k === HI) return r === 1 ? (c === 7 || c <= 4 ? 10 : 2) : 4;
  if (k >= 9) return mid * 3 + (r >= 6 ? 6 : 0);
  return 0;
}));
const rnd = keys(), two = () => [rnd(), rnd()], Z = Array.from({ length: 31 }, () => Array.from({ length: CELLS }, two)), ZH = [0, 1].map(() => Array.from({ length: 8 }, () => Array.from({ length: 19 }, two))), ZT = two();
const AROUND = Array.from({ length: CELLS }, (_, i) => { const o = []; for (let r = -2; r <= 2; r++) for (let c = -1; c <= 1; c++) { const y = ((i / 9) | 0) + r, x = (i % 9) + c; if ((r || c) && y >= 0 && y < 9 && x >= 0 && x < 9) o.push(y * 9 + x); } return o; });
let b, hand, turn, h1, h2, kings, stack, buf = [];

const x = (z) => { h1 ^= z[0]; h2 ^= z[1]; };
const hash = (m, s, cap) => {   // 두기 전의 판에서, 바뀔 것을 모두 뒤집는다. 되돌릴 때도 같은 것을 부른다
  const d = s > 0 ? 0 : 1, h = hand[d];
  if (m >= DROP) { const k = ((m - DROP) / 81 | 0) + 1; x(ZH[d][k][h[k]]); x(ZH[d][k][h[k] - 1]); x(Z[s * k + 15][(m - DROP) % 81]); return; }
  const n = m % UP, from = (n / 81) | 0, to = n % 81, v = b[from];
  x(Z[v + 15][from]); x(Z[v + (m >= UP ? 8 * s : 0) + 15][to]);
  if (cap) { x(Z[cap + 15][to]); const c = Math.abs(cap), k = c > 8 ? c - 8 : c; if (k !== OU) { x(ZH[d][k][h[k]]); x(ZH[d][k][h[k] + 1]); } }
};
const key = () => (turn > 0 ? [h1, h2] : [h1 ^ ZT[0], h2 ^ ZT[1]]);
const g = {
  quiet: true,
  moves: (noisy) => pseudo(b, hand, turn, [], noisy),
  make(m) {
    const [a, c] = key(), cap = m >= DROP ? 0 : b[(m % UP) % 81];
    stack.push([m, cap, h1, h2, kings[0], kings[1], a, c]);
    hash(m, turn, cap);
    apply(b, hand, m, turn);
    const to = m >= DROP ? (m - DROP) % 81 : (m % UP) % 81;
    if (b[to] * turn === OU) kings[turn > 0 ? 0 : 1] = to;
    if (Math.abs(cap) === OU) kings[turn > 0 ? 1 : 0] = -1;
    turn = -turn;
  },
  unmake() {
    const [m, cap, a, c, k0, k1] = stack.pop();
    turn = -turn;
    undo(b, hand, m, turn, cap);
    h1 = a; h2 = c; kings[0] = k0; kings[1] = k1;
  },
  over(ply) {
    if (kings[turn > 0 ? 0 : 1] < 0) return ply - WIN;
    if (kings[turn > 0 ? 1 : 0] < 0) return WIN - ply;
    if (stack.length >= 4) { const [a, c] = key(); for (let k = stack.length - 4; k >= 0; k -= 2) if (stack[k][6] === a && stack[k][7] === c) return 0; }
    return null;
  },
  eval() {
    let v = 0;
    const near = [0, 0];
    for (let i = 0; i < CELLS; i++) {
      const p = b[i];
      if (!p) continue;
      const s = p > 0 ? 1 : -1, k = p * s;
      v += s * (VALUE[k] + SPOT[k][s > 0 ? i : 80 - i]);
      if (k === KA || k === HI || k >= 14) { buf.length = 0; reach(b, i, buf); v += s * buf.length * 3; }
    }
    // 왕 둘레: 제 금·은은 지킴, 상대의 말은 노림
    for (const s of [1, -1]) for (const j of AROUND[kings[s > 0 ? 0 : 1]]) {
      const k = b[j] * s;
      if (k === KI || k === GI || (k >= 9 && k <= 12)) v += s * 16; else if (k === FU) v += s * 7; else if (k < 0) near[s > 0 ? 0 : 1] += k <= -9 ? 45 : k === -FU ? 14 : 28;
    }
    let held = [0, 0];
    for (let k = 1; k <= 7; k++) { v += (hand[0][k] - hand[1][k]) * HELD[k]; if (k > 1) { held[0] += hand[0][k]; held[1] += hand[1][k]; } }
    v -= near[0] * (1 + Math.min(4, held[1]) * .35); v += near[1] * (1 + Math.min(4, held[0]) * .35);
    return (v * turn | 0) + 12;
  },
  key,
  rank(m) {
    if (m >= DROP) { const to = (m - DROP) % 81, k = kings[turn > 0 ? 1 : 0]; return k >= 0 && Math.abs((to % 9) - (k % 9)) <= 1 && Math.abs(((to / 9) | 0) - ((k / 9) | 0)) <= 2 ? 6 : 0; }
    const n = m % UP, cap = Math.abs(b[n % 81]), k = Math.abs(b[(n / 81) | 0]);
    return (cap === OU ? 900 : cap ? 40 + (VALUE[cap] >> 3) - (VALUE[k] >> 6) : 0) + (m >= UP ? (k === FU || k >= KA ? 30 : 8) : 0);
  },
  check: () => attacked(b, kings[turn > 0 ? 0 : 1], -turn),
};

export function choose(st, { ms = 900, level = 2 } = {}) {
  b = new Int8Array(st.b); hand = st.hand.map((h) => h.slice()); h1 = h2 = 0; stack = []; turn = st.turn;
  for (let i = 0; i < CELLS; i++) if (b[i]) x(Z[b[i] + 15][i]);
  for (const d of [0, 1]) for (let k = 1; k <= 7; k++) x(ZH[d][k][hand[d][k]]);
  kings = [b.indexOf(OU), b.indexOf(-OU)];
  const r = search(g, st.ply < 8 && level > 0 ? { ms, depth: 3, noise: 40 } : strength(level, ms * 1.6, [1, 2], [320, 90]));
  const ok = legal(st);
  if (ok.includes(r.move)) return r;
  // 두지 못하는 수(보 놓아 외통 따위)를 골랐으면 한 수 앞만 보고 고른다
  let best = ok[0], top = -Infinity;
  for (const m of ok) { g.make(m); const v = g.over(1) ?? -g.eval(); g.unmake(); if (v > top) { top = v; best = m; } }
  return { ...r, move: best };
}
