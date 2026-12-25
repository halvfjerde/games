/* 장기 — CPU: 잡는 수를 끝까지 보는 알파베타. 말의 값에 자리의 값과 차·포의 길을 더해 셈한다 */
import { CELLS, PASS, POINT, JOL, SA, SANG, MA, PO, CHA, WANG, DEUM, reach, attacked, facing, moves as legal, points } from './engine.js';
import { search, keys, strength, WIN } from '../search.js';

const VALUE = [0, 220, 300, 330, 510, 700, 1300, 0];
/* 자리의 값 (초가 아래에서 본 것) */
const SPOT = Array.from({ length: 8 }, (_, k) => Array.from({ length: CELLS }, (_, i) => {
  const r = (i / 9) | 0, c = i % 9, mid = 4 - Math.abs(c - 4);
  if (k === JOL) return (r <= 2 ? 10 : (6 - r) * 7) + mid * 5;
  if (k === MA) return mid * 6 + (r < 8 ? 14 : 0) + (r <= 5 ? 10 : 0) - (c === 0 || c === 8 ? 14 : 0);
  if (k === SANG) return mid * 3 + (r < 9 ? 8 : 0) - (r < 4 ? 8 : 0);
  if (k === PO) return (c === 4 ? 14 : 0) + (r >= 7 ? 12 : 0);
  if (k === CHA) return r < 9 ? 6 : 0;
  if (k === SA) return (r === 9 ? 4 : r === 8 ? 8 : 0) + (c === 4 ? 4 : 0);
  if (k === WANG) return (r === 9 ? 26 : r === 8 ? 8 : -20) + (c === 4 ? 4 : 0);
  return 0;
}));
const rnd = keys(), Z = Array.from({ length: 15 }, () => Array.from({ length: CELLS }, () => [rnd(), rnd()])), ZT = [rnd(), rnd()], ZF = [rnd(), rnd()];
let b, turn, h1, h2, base, kings, stack, bik, done, buf = [];

const at = (i, v) => {
  if (b[i]) { const o = b[i], z = Z[o + 7][i]; h1 ^= z[0]; h2 ^= z[1]; base -= o > 0 ? VALUE[o] + SPOT[o][i] : -(VALUE[-o] + SPOT[-o][89 - i]); }
  b[i] = v;
  if (v) { const z = Z[v + 7][i]; h1 ^= z[0]; h2 ^= z[1]; base += v > 0 ? VALUE[v] + SPOT[v][i] : -(VALUE[-v] + SPOT[-v][89 - i]); }
};
const g = {
  quiet: true,
  moves(noisy) {
    const out = [];
    for (let i = 0; i < CELLS; i++) {
      if (b[i] * turn <= 0) continue;
      buf.length = 0;
      reach(b, i, buf);
      for (const j of buf) if (!noisy || b[j]) out.push(i * 90 + j);
    }
    if (!noisy) out.push(PASS);
    return out;
  },
  make(m) {
    const was = [m, 0, bik, done, kings[0], kings[1]];
    if (m !== PASS) {
      const from = (m / 90) | 0, to = m % 90, v = b[from];
      was[1] = b[to];
      at(to, v); at(from, 0);
      if (v === WANG) kings[0] = to; else if (v === -WANG) kings[1] = to;
      if (was[1] === WANG) kings[0] = -1; else if (was[1] === -WANG) kings[1] = -1;
    }
    stack.push(was);
    const f = kings[0] >= 0 && kings[1] >= 0 && kings[0] % 9 === kings[1] % 9 && facing(b);
    done = bik && f;            // 빅장을 풀지 않았다: 점수로 끝난다
    bik = f;
    turn = -turn;
  },
  unmake() {
    const [m, cap, k, d, k0, k1] = stack.pop();
    turn = -turn;
    if (m !== PASS) { const from = (m / 90) | 0, to = m % 90; at(from, b[to]); at(to, cap); }
    bik = k; done = d; kings[0] = k0; kings[1] = k1;
  },
  over(ply) {
    if (kings[turn > 0 ? 0 : 1] < 0) return ply - WIN;
    if (kings[turn > 0 ? 1 : 0] < 0) return WIN - ply;
    if (done) return (points(b, turn) > points(b, -turn) ? 1 : -1) * (WIN - 500 - ply);
    return null;
  },
  eval() {
    let v = base - DEUM * 40;
    for (let i = 0; i < CELLS; i++) {
      const p = b[i];
      if (p === CHA || p === -CHA || p === PO || p === -PO) { buf.length = 0; reach(b, i, buf); v += (p > 0 ? 3 : -3) * buf.length; }
      else if (p === MA || p === -MA) { buf.length = 0; reach(b, i, buf); v += (p > 0 ? 4 : -4) * buf.length; }
      else if (p === JOL && ((i % 9 < 8 && b[i + 1] === JOL))) v += 12;
      else if (p === -JOL && ((i % 9 < 8 && b[i + 1] === -JOL))) v -= 12;
    }
    return v * turn;
  },
  key() { let a = h1, c = h2; if (turn < 0) { a ^= ZT[0]; c ^= ZT[1]; } if (bik) { a ^= ZF[0]; c ^= ZF[1]; } return [a, c]; },
  rank(m) {
    if (m === PASS) return -1;
    const cap = Math.abs(b[m % 90]);
    return cap === WANG ? 500 : cap ? 20 + POINT[cap] * 10 - POINT[Math.abs(b[(m / 90) | 0])] : 0;
  },
  check: () => attacked(b, kings[turn > 0 ? 0 : 1], -turn),
};

export function choose(st, { ms = 900, level = 2 } = {}) {
  b = new Int8Array(CELLS); h1 = h2 = base = 0; stack = []; bik = st.bik; done = false; turn = st.turn;
  for (let i = 0; i < CELLS; i++) if (st.b[i]) at(i, st.b[i]);
  kings = [b.indexOf(WANG), b.indexOf(-WANG)];
  // 첫머리 몇 수는 비슷한 수 가운데서 고른다
  const r = search(g, st.ply < 6 && level > 0 ? { ms, depth: 3, noise: 40 } : strength(level, ms * 1.3, [1, 2], [300, 90]));
  const ok = legal(st);
  return ok.includes(r.move) ? r : { ...r, move: ok[0] };
}
