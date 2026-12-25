/*
 * 오목 — CPU
 * 다섯 칸짜리 창(window)마다 한쪽 돌만 들어 있을 때의 수를 세어 판을 셈하고, 그 위에서 알파베타로 본다.
 * 넷을 잇달아 두어 이기는 길(追い詰め)은 따로 깊이 본다.
 */
import { N, CELLS, five, forbidden } from './engine.js';
import { search, keys, strength, WIN } from '../search.js';

/* 창: 이어진 다섯 자리 */
const WINS = [], OF = Array.from({ length: CELLS }, () => []);
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [-1, 1]]) {
  const ex = x + dx * 4, ey = y + dy * 4;
  if (ex < 0 || ex >= N || ey >= N) continue;
  const cells = [0, 1, 2, 3, 4].map((k) => (y + dy * k) * N + x + dx * k);
  for (const c of cells) OF[c].push(WINS.length);
  WINS.push(cells);
}
const NEAR2 = Array.from({ length: CELLS }, (_, i) => {
  const out = [], x = i % N, y = (i / N) | 0;
  for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) if ((u || v) && x + u >= 0 && x + u < N && y + v >= 0 && y + v < N) out.push((y + v) * N + x + u);
  return out;
});
const VAL = [0, 1, 14, 130, 1500, 0];       // 창 하나에 한쪽 돌만 k 개일 때
const PULL = [1, 12, 120, 1400, 100000];    // 놓을 자리를 고를 때, 내 돌 k 개인 창에 하나를 더하는 값
const PUSH = [0, 10, 100, 1200, 40000];     // 상대의 창을 막는 값
const rnd = keys(), Z = Array.from({ length: 2 }, () => Array.from({ length: CELLS }, () => [rnd(), rnd()])), ZT = [rnd(), rnd()];

let b, turn, a1, a2, h1, h2, sum, near, stack, count, won;

function load(st) {
  b = st.b.slice(); turn = st.turn; count = 0; won = 0; stack = [];
  a1 = new Int8Array(WINS.length); a2 = new Int8Array(WINS.length); near = new Int16Array(CELLS);
  h1 = h2 = sum = 0;
  const all = [...b.keys()].filter((i) => b[i]);
  const keep = b.slice();
  b.fill(0);
  for (const i of all) set(i, keep[i]);
}
function set(i, s) {
  const v = s || b[i], on = s ? 1 : -1, mine = v > 0 ? a1 : a2, his = v > 0 ? a2 : a1;
  for (const w of OF[i]) {
    if (!his[w]) sum -= VAL[mine[w]] * v; else if (!mine[w]) sum += VAL[his[w]] * v;
    mine[w] += on;
    if (!his[w]) sum += VAL[mine[w]] * v; else if (!mine[w]) sum -= VAL[his[w]] * v;
  }
  for (const j of NEAR2[i]) near[j] += on;
  const z = Z[v > 0 ? 0 : 1][i];
  h1 ^= z[0]; h2 ^= z[1];
  count += on;
  b[i] = s;
}
/** 자리 i 의 값: 내가 놓아 좋아지는 만큼 + 상대를 막는 만큼 */
function worth(i, s) {
  const mine = s > 0 ? a1 : a2, his = s > 0 ? a2 : a1;
  let v = 0;
  for (const w of OF[i]) { if (!his[w]) v += PULL[mine[w]]; if (!mine[w]) v += PUSH[his[w]]; }
  return v;
}
/** s 가 한 수로 다섯을 만드는 자리들 */
function fives(s) {
  const mine = s > 0 ? a1 : a2, his = s > 0 ? a2 : a1, out = [];
  for (let w = 0; w < WINS.length; w++) if (mine[w] === 4 && !his[w]) {
    const e = WINS[w].find((c) => !b[c]);
    if (!out.includes(e)) { b[e] = s; if (five(b, e, s)) out.push(e); b[e] = 0; }
  }
  return out;
}

const g = {
  WIDTH: 14,
  moves() {
    if (!count) return [(CELLS - 1) / 2];
    const own = fives(turn);
    if (own.length) return own.slice(0, 1);
    const block = fives(-turn);
    const ok = block.filter((i) => !forbidden(b, i, turn));   // 막을 자리가 쌍삼이면 막지 못한다
    if (ok.length) return ok.slice(0, 2);
    const c = [];
    for (let i = 0; i < CELLS; i++) if (!b[i] && near[i]) c.push([i, worth(i, turn)]);
    c.sort((x, y) => y[1] - x[1]);
    const out = [];
    for (const [i] of c) { if (!forbidden(b, i, turn)) out.push(i); if (out.length >= g.WIDTH) break; }
    if (out.length) return out;
    for (let i = 0; i < CELLS; i++) if (!b[i] && !forbidden(b, i, turn)) return [i];
    return [b.indexOf(0)];
  },
  make(i) {
    stack.push(i, won);
    set(i, turn);
    if (five(b, i, turn)) won = turn;
    turn = -turn;
  },
  unmake() { won = stack.pop(); turn = -turn; set(stack.pop(), 0); },
  over: (ply) => (won ? (won === turn ? WIN - ply : ply - WIN) : count === CELLS ? 0 : null),
  eval: () => sum * turn + 60,
  key: () => (turn > 0 ? [h1, h2] : [h1 ^ ZT[0], h2 ^ ZT[1]]),
  rank: (i) => worth(i, turn),
};

/** 넷만 잇달아 두어 이기는 첫 수. 없으면 −1 */
function chase(left, until) {
  const own = fives(turn);
  if (own.length) return own[0];
  if (!left || performance.now() > until) return -1;
  const threat = fives(-turn);
  const mine = turn > 0 ? a1 : a2, his = turn > 0 ? a2 : a1;
  const tries = new Set();
  for (let w = 0; w < WINS.length; w++) if (mine[w] === 3 && !his[w]) for (const c of WINS[w]) if (!b[c]) tries.add(c);
  for (const i of tries) {
    if (threat.length && !threat.includes(i)) continue;
    if (forbidden(b, i, turn)) continue;
    g.make(i);
    const need = fives(-turn);         // 상대가 막아야 하는 자리
    let ok = false;
    if (need.length > 1) ok = !fives(turn).length;
    else if (need.length === 1 && !fives(turn).length) {
      g.make(need[0]);
      ok = !won && chase(left - 1, until) >= 0;
      g.unmake();
    }
    g.unmake();
    if (ok) return i;
  }
  return -1;
}

export function choose(st, { ms = 900, level = 2 } = {}) {
  load(st);
  if (count === 1 && st.b[st.last.to]) {   // 둘째 수: 첫 돌에 붙인다
    const c = NEAR2[st.last.to].filter((i) => Math.abs((i % N) - (st.last.to % N)) < 2 && Math.abs(((i / N) | 0) - ((st.last.to / N) | 0)) < 2);
    return { move: c[(Math.random() * c.length) | 0] };
  }
  if (level > 0) { const v = chase(level > 1 ? 9 : 4, performance.now() + ms * .3); if (v >= 0) return { move: v }; }
  g.WIDTH = level > 1 ? 16 : 10;
  return search(g, strength(level, ms, [1, 3], [500, 120]));
}
