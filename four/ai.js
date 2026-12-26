/* 사목 — CPU: 줄마다 모인 돌을 셈하는 알파베타 */
import { W, CELLS, LINES, THROUGH, land, moves } from './engine.js';
import { search, keys, strength, WIN } from '../search.js';

const rnd = keys(), Z = [0, 1].map(() => Array.from({ length: CELLS }, () => [rnd(), rnd()]));
const id = new Map(LINES.map((l, k) => [l, k])), VIA = THROUGH.map((ls) => ls.map((l) => id.get(l)));
const WORTH = [0, 2, 9, 34, 0];
let b, turn, h1, h2, stack, mine, his, base, won, n;
const worth = (k) => (his[k] ? (mine[k] ? 0 : -WORTH[his[k]]) : WORTH[mine[k]]);
const g = {
  moves: () => moves(b),
  make(c) {
    const i = land(b, c), z = Z[turn > 0 ? 0 : 1][i], side = turn > 0 ? mine : his;
    stack.push([i, won]);
    b[i] = turn; h1 ^= z[0]; h2 ^= z[1]; n++;
    for (const k of VIA[i]) { base -= worth(k); if (++side[k] === 4) won = turn; base += worth(k); }
    turn = -turn;
  },
  unmake() {
    const [i, w] = stack.pop();
    turn = -turn;
    const z = Z[turn > 0 ? 0 : 1][i], side = turn > 0 ? mine : his;
    for (const k of VIA[i]) { base -= worth(k); side[k]--; base += worth(k); }
    b[i] = 0; h1 ^= z[0]; h2 ^= z[1]; n--; won = w;
  },
  over: (ply) => (won ? (won === turn ? WIN - ply : ply - WIN) : n === CELLS ? 0 : null),
  eval: () => base * turn + 3,
  key: () => [h1, h2],
  rank: (c) => 3 - Math.abs(c - 3),
};
export function choose(st, { ms = 900, level = 2 } = {}) {
  b = new Int8Array(CELLS); mine = new Int8Array(LINES.length); his = new Int8Array(LINES.length); stack = []; h1 = h2 = base = won = n = 0; turn = 1;
  for (let i = 0; i < CELLS; i++) if (st.b[i]) { const s = st.b[i], z = Z[s > 0 ? 0 : 1][i]; b[i] = s; h1 ^= z[0]; h2 ^= z[1]; n++; for (const k of VIA[i]) (s > 0 ? mine : his)[k]++; }
  for (let k = 0; k < LINES.length; k++) base += worth(k);
  turn = st.turn;
  if (st.ply < 2 && level) return { move: st.ply ? 3 : [2, 3, 3, 4][(Math.random() * 4) | 0] };
  return search(g, strength(level, ms, [2, 4], [40, 8]));
}
export { W };
