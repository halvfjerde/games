/* 고누 — CPU: 말의 수, 이어 놓은 둘, 움직일 자리를 셈하는 알파베타 */
import { LINES, ADJ, dec, moves, step, verdict, clone } from './engine.js';
import { search, keys, strength, WIN } from '../search.js';

const rnd = keys(), Z = Array.from({ length: 3 }, () => Array.from({ length: 24 }, () => [rnd(), rnd()])), ZT = [rnd(), rnd()], ZP = [rnd(), rnd()];
let st, stack;
const g = {
  moves: () => moves(st),
  make(m) { stack.push(st); st = { ...st, b: st.b.slice(), x: st.putting ? st.x.slice() : st.x, hand: st.hand.slice() }; step(st, m); },
  unmake() { st = stack.pop(); },
  over(ply) { const v = verdict(st); return v ? (v.winner ? (v.winner === st.turn ? WIN - ply : ply - WIN) : 0) : null; },
  eval() {
    const { b, x, hand, turn } = st;
    let v = 0, free = 0;
    for (let i = 0; i < 24; i++) if (b[i]) { v += 100 * b[i]; for (const j of ADJ[i]) if (!b[j] && !x[j]) free += b[i]; }
    v += 100 * (hand[0] - hand[1]);
    for (const [p, q, r] of LINES) {
      const n = b[p] + b[q] + b[r], full = (b[p] ? 1 : 0) + (b[q] ? 1 : 0) + (b[r] ? 1 : 0), dead = x[p] || x[q] || x[r];
      if (full === 2 && !dead && Math.abs(n) === 2) v += 18 * Math.sign(n);
      else if (Math.abs(n) === 3) v += (st.putting ? 6 : 14) * Math.sign(n);
    }
    return (v + (st.putting ? 2 : 5) * free) * turn;
  },
  key() {
    let a = st.turn > 0 ? ZT[0] : 0, c = st.turn > 0 ? ZT[1] : 0;
    for (let i = 0; i < 24; i++) { const k = st.b[i] === 1 ? 0 : st.b[i] === -1 ? 1 : st.x[i] ? 2 : -1; if (k >= 0) { a ^= Z[k][i][0]; c ^= Z[k][i][1]; } }
    if (st.putting) { a ^= ZP[0]; c ^= ZP[1]; }
    return [a ^ (st.quiet >> 3), c];
  },
  rank: (m) => (dec(m).cap < 24 ? 5 : 0),
};
export function choose(s, { ms = 900, level = 2 } = {}) {
  st = clone(s); stack = [];
  return search(g, strength(level, ms, [1, 3], [130, 30]));
}
