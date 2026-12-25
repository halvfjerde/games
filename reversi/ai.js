/* 리버시 — CPU: 귀, 둘 수 있는 수, 드러난 돌을 셈하는 알파베타. 남은 칸이 적으면 끝까지 센다 */
import { CELLS, RAYS, moves, canPlay } from './engine.js';
import { search, keys, strength, WIN } from '../search.js';

const PASS = 64;
const W = [
  100, -24, 10, 6, 6, 10, -24, 100, -24, -40, -3, -3, -3, -3, -40, -24, 10, -3, 3, 1, 1, 3, -3, 10, 6, -3, 1, 1, 1, 1, -3, 6,
  6, -3, 1, 1, 1, 1, -3, 6, 10, -3, 3, 1, 1, 3, -3, 10, -24, -40, -3, -3, -3, -3, -40, -24, 100, -24, 10, 6, 6, 10, -24, 100];
const CORNER = [[0, 1, 8, 9], [7, 6, 15, 14], [56, 57, 48, 49], [63, 62, 55, 54]];
const rnd = keys(), Z = Array.from({ length: 2 }, () => Array.from({ length: CELLS }, () => [rnd(), rnd()])), ZT = [rnd(), rnd()];
let b, turn, h1, h2, stack, empty;

const put = (i, s) => { if (b[i]) { const z = Z[b[i] > 0 ? 0 : 1][i]; h1 ^= z[0]; h2 ^= z[1]; } b[i] = s; if (s) { const z = Z[s > 0 ? 0 : 1][i]; h1 ^= z[0]; h2 ^= z[1]; } };
const g = {
  moves() { const m = moves(b, turn); return m.length ? m : [PASS]; },
  make(i) {
    const f = [];
    if (i !== PASS) {
      for (const r of RAYS[i]) {
        if (b[r[0]] !== -turn) continue;
        let k = 1;
        while (k < r.length && b[r[k]] === -turn) k++;
        if (k < r.length && b[r[k]] === turn) for (let n = 0; n < k; n++) f.push(r[n]);
      }
      put(i, turn);
      for (const j of f) put(j, turn);
      empty--;
    }
    stack.push([i, f]);
    turn = -turn;
  },
  unmake() {
    const [i, f] = stack.pop();
    turn = -turn;
    if (i === PASS) return;
    put(i, 0);
    for (const j of f) put(j, -turn);
    empty++;
  },
  over(ply) {
    if (empty && (any(turn) || any(-turn))) return null;
    let d = 0;
    for (let i = 0; i < CELLS; i++) d += b[i];
    d *= turn;
    return d > 0 ? WIN - 100 + d - ply * .001 : d < 0 ? 100 - WIN + d + ply * .001 : 0;
  },
  eval() {
    let v = 0, mine = 0, his = 0, edge = 0;
    for (let i = 0; i < CELLS; i++) {
      if (b[i]) {
        v += W[i] * b[i] * turn;
        for (const r of RAYS[i]) if (!b[r[0]]) { edge += b[i] === turn ? -1 : 1; break; }
      } else { if (canPlay(b, i, turn)) mine++; if (canPlay(b, i, -turn)) his++; }
    }
    // 귀를 차지했으면 그 둘레는 나쁜 자리가 아니다
    for (const [c, ...near] of CORNER) if (b[c]) for (const j of near) if (b[j]) v += (-W[j] + 12) * b[j] * turn;
    return v + 9 * (mine - his) + 5 * edge;
  },
  key: () => (turn > 0 ? [h1, h2] : [h1 ^ ZT[0], h2 ^ ZT[1]]),
  rank: (i) => (i === PASS ? 0 : W[i]),
};
function any(s) { for (let i = 0; i < CELLS; i++) if (canPlay(b, i, s)) return true; return false; }

export function choose(st, { ms = 900, level = 2 } = {}) {
  b = new Int8Array(CELLS); h1 = h2 = 0; stack = []; empty = 0; turn = st.turn;
  for (let i = 0; i < CELLS; i++) { if (st.b[i]) put(i, st.b[i]); else empty++; }
  return search(g, strength(level, ms, [1, 3], [90, 20]));
}
