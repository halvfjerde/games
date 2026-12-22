/*
 * 진 — CPU
 * 알파베타 탐색(반복 심화, 置換表, 잡는 수만 더 보는 정지 탐색)을 정해진 시간 안에서 한다.
 * 승패 규칙은 engine.js 의 play() 와 같게 따로 적었다 (빠르게 두고 무르기 위해).
 *
 * 평가: 돌 수(판정과 같은 셈) + 왕이 상대 쪽 첫째 줄에 가까운 정도 + 움직일 수 있는 수 − 왕 둘레의 위험.
 */
import {
  CELLS, SIZE, BLACK, WHITE, QUIET_LIMIT, KING_FORM, ORTH, STEP8, KNIGHT, RAY,
  formOf, targetsOf, reaches, dropPoints, rowOf, goalRow, sideIdx,
} from './engine.js';

const WIN = 1000000;
const NEAR_WIN = WIN - 1000;
const DROP = 6561;   // 수 번호: 행은 from * 81 + to, 착은 DROP + to

/* ── 置換表 (Zobrist, 32비트 두 개) ──────────────────────────────── */
let seed = 0x9e3779b9;
const rnd32 = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed | 0; };
const Z = Array.from({ length: 4 }, () => Array.from({ length: CELLS }, () => [rnd32(), rnd32()]));
const ZR = Array.from({ length: 2 }, () => Array.from({ length: 13 }, () => [rnd32(), rnd32()]));
const ZSIDE = [rnd32(), rnd32()];
const ZPEND = [[rnd32(), rnd32()], [rnd32(), rnd32()]];
const ZQ = Array.from({ length: QUIET_LIMIT + 1 }, () => [rnd32(), rnd32()]);
const pieceIdx = (v) => (v === 1 ? 0 : v === 2 ? 1 : v === -1 ? 2 : 3);

const TT_BITS = 18, TT_SIZE = 1 << TT_BITS, TT_MASK = TT_SIZE - 1;
const ttK2 = new Int32Array(TT_SIZE), ttDepth = new Int8Array(TT_SIZE).fill(-1), ttFlag = new Int8Array(TT_SIZE);
const ttScore = new Int32Array(TT_SIZE), ttMove = new Int32Array(TT_SIZE);
const EXACT = 0, LOWER = 1, UPPER = 2;

/* ── 탐색 상태 ────────────────────────────────────────────────────── */
let B, res, turn, quiet, pending, kings, h1, h2;
let nodes, deadline, stopped;
const killers = [];
const history = new Int32Array(DROP + CELLS);

function load(st) {
  B = st.board.slice();
  res = st.reserve.slice();
  turn = st.turn;
  quiet = st.quiet;
  pending = st.pending;
  kings = [B.indexOf(2), B.indexOf(-2)];
  h1 = 0; h2 = 0;
  for (let i = 0; i < CELLS; i++) if (B[i]) { const z = Z[pieceIdx(B[i])][i]; h1 ^= z[0]; h2 ^= z[1]; }
  hashExtras(1);
}
/** 놓인 것 말고 상태에 든 것: 차례, 지석, 입성, 판정까지 남은 수 */
function hashExtras(sign) {
  void sign;   // XOR 이라 넣고 빼는 것이 같다
  const parts = [ZR[0][res[0]], ZR[1][res[1]], ZQ[Math.min(quiet, QUIET_LIMIT)]];
  if (turn === WHITE) parts.push(ZSIDE);
  if (pending) parts.push(ZPEND[sideIdx(pending)]);
  for (const z of parts) { h1 ^= z[0]; h2 ^= z[1]; }
}
const setSq = (i, v) => {
  if (B[i]) { const z = Z[pieceIdx(B[i])][i]; h1 ^= z[0]; h2 ^= z[1]; }
  B[i] = v;
  if (v) { const z = Z[pieceIdx(v)][i]; h1 ^= z[0]; h2 ^= z[1]; }
};

/* 무르기용 */
const U = [];

/** 수를 둔다. 돌려줌: 승패가 정해졌으면 이긴 편, 아니면 0 */
function make(m) {
  const s = turn;
  hashExtras(-1);
  const u = { m, cap: 0, quiet, pending, kings0: kings[0], kings1: kings[1], res0: res[0], res1: res[1] };
  let term = 0, kingMoved = false, to;
  if (m < DROP) {
    const from = (m / CELLS) | 0;
    to = m - from * CELLS;
    const v = B[from];
    u.cap = B[to];
    setSq(to, v);
    setSq(from, 0);
    if (v === 2 * s) { kings[sideIdx(s)] = to; kingMoved = true; }
    if (u.cap === -2 * s) kings[sideIdx(-s)] = -1;
  } else {
    to = m - DROP;
    setSq(to, s);
    res[sideIdx(s)]--;
  }
  if (u.cap === -2 * s) term = s;                    // 포왕
  else if (pending === -s) term = -s;                // 상대의 입성이 살아남았다
  else {
    pending = kingMoved && rowOf(to) === goalRow(s) ? s : 0;
    quiet = u.cap !== 0 || m >= DROP ? 0 : quiet + 1;
    if (quiet >= QUIET_LIMIT) term = judge();        // 판정
  }
  turn = -s;
  hashExtras(1);
  U.push(u);
  return term;
}

function unmake() {
  const u = U.pop();
  hashExtras(-1);
  turn = -turn;
  const s = turn;
  const m = u.m;
  if (m < DROP) {
    const from = (m / CELLS) | 0, to = m - from * CELLS;
    setSq(from, B[to]);
    setSq(to, u.cap);
  } else {
    setSq(m - DROP, 0);
  }
  void s;
  quiet = u.quiet; pending = u.pending;
  kings[0] = u.kings0; kings[1] = u.kings1;
  res[0] = u.res0; res[1] = u.res1;
  hashExtras(1);
}

function judge() {
  let b = res[0], w = res[1];
  for (let i = 0; i < CELLS; i++) { if (B[i] === 1) b++; else if (B[i] === -1) w++; }
  return b > w ? BLACK : WHITE;   // 같으면 백
}

/** s 가 sq 의 것을 잡을 수 있는가 */
function canHit(s, sq) {
  for (let i = 0; i < CELLS; i++) if (B[i] * s > 0 && reaches(B, i, sq)) return true;
  return false;
}

const tg = [];
function genMoves(s, capsOnly = false) {
  const out = [];
  for (let i = 0; i < CELLS; i++) {
    if (B[i] * s <= 0) continue;
    tg.length = 0;
    targetsOf(B, i, tg);
    for (const j of tg) if (!capsOnly || B[j] !== 0) out.push(i * CELLS + j);
  }
  if (!capsOnly && res[sideIdx(s)] > 0) {
    tg.length = 0;
    dropPoints(B, s, tg);
    for (const j of tg) out.push(DROP + j);
  }
  return out;
}

/* ── 평가 ─────────────────────────────────────────────────────────── */
const ADV = [0, 4, 9, 15, 22, 32, 46, 64, 80];   // 왕이 상대 쪽 첫째 줄에 다가간 정도
const seen = [new Uint8Array(CELLS), new Uint8Array(CELLS)];

/** 둘 차례인 편에서 본 점수 */
function evaluate() {
  let score = 0;
  const mob = [0, 0];
  seen[0].fill(0); seen[1].fill(0);
  for (let i = 0; i < CELLS; i++) {
    const v = B[i];
    if (!v) continue;
    const si = v > 0 ? 0 : 1, sg = v > 0 ? 1 : -1;
    if (v === 1 || v === -1) {
      score += 100 * sg;
      const f = formOf(B, i);
      if (f === 5) score -= 6 * sg;   // 움직이지 못한다
    }
    tg.length = 0;
    targetsOf(B, i, tg);
    mob[si] += tg.length;
    for (const j of tg) seen[si][j] = 1;
  }
  score += 90 * (res[0] - res[1]);
  score += 3 * (mob[0] - mob[1]);
  for (const s of [BLACK, WHITE]) {
    const k = kings[sideIdx(s)];
    if (k < 0) continue;
    const dist = Math.abs(rowOf(k) - goalRow(s));
    let v = ADV[SIZE - 1 - dist];
    // 왕 둘레: 상대가 닿는 점이 많을수록, 같은 편이 적을수록 위험
    const opp = seen[sideIdx(-s)];
    let danger = opp[k] ? 3 : 0, guard = 0;
    for (const j of STEP8[k]) { if (opp[j]) danger++; if (B[j] * s > 0) guard++; }
    v -= danger * 14 - Math.min(guard, 3) * 6;
    score += v * s;
  }
  return turn === BLACK ? score : -score;
}

/* ── 탐색 ─────────────────────────────────────────────────────────── */

function order(moves, ttm, ply) {
  const k = killers[ply] || [];
  const sc = new Int32Array(moves.length);
  for (let n = 0; n < moves.length; n++) {
    const m = moves[n];
    let v = history[m];
    if (m === ttm) v = 1 << 30;
    else if (m < DROP && B[m % CELLS] !== 0) v = (1 << 28) + 10;   // 잡는 수
    else if (m === k[0] || m === k[1]) v = 1 << 27;
    sc[n] = v;
  }
  const idx = moves.map((_, n) => n).sort((a, b) => sc[b] - sc[a]);
  return idx.map((n) => moves[n]);
}

const toTT = (v, ply) => (v > NEAR_WIN ? v + ply : v < -NEAR_WIN ? v - ply : v);
const fromTT = (v, ply) => (v > NEAR_WIN ? v - ply : v < -NEAR_WIN ? v + ply : v);

function quiesce(alpha, beta, ply, qd) {
  const s = turn;
  const ek = kings[sideIdx(-s)];
  if (ek >= 0 && canHit(s, ek)) return WIN - ply;
  if (pending === -s) return -(WIN - ply);
  const stand = evaluate();
  if (stand >= beta || qd <= 0) return stand;
  if (stand > alpha) alpha = stand;
  for (const m of genMoves(s, true)) {
    const term = make(m);
    const v = term ? (term === s ? WIN - ply - 1 : -(WIN - ply - 1)) : -quiesce(-beta, -alpha, ply + 1, qd - 1);
    unmake();
    if (v >= beta) return v;
    if (v > alpha) alpha = v;
  }
  return alpha;
}

function search(depth, alpha, beta, ply) {
  if ((++nodes & 1023) === 0 && performance.now() > deadline) stopped = true;
  if (stopped) return 0;
  const s = turn;
  // 상대 왕을 잡을 수 있으면 이긴다. 상대 왕이 바로 앞에 입성했는데 잡지 못하면 진다
  const ek = kings[sideIdx(-s)];
  if (ek >= 0 && canHit(s, ek)) return WIN - ply;
  if (pending === -s) return -(WIN - ply);
  if (depth <= 0) return quiesce(alpha, beta, ply, 4);

  const a0 = alpha;
  const slot = h1 & TT_MASK;
  let ttm = -1;
  if (ttK2[slot] === h2 && ttDepth[slot] >= 0) {
    ttm = ttMove[slot];
    if (ttDepth[slot] >= depth) {
      const v = fromTT(ttScore[slot], ply), f = ttFlag[slot];
      if (f === EXACT) return v;
      if (f === LOWER && v >= beta) return v;
      if (f === UPPER && v <= alpha) return v;
    }
  }
  const moves = genMoves(s);
  if (!moves.length) return -(WIN - ply);   // 봉쇄
  let best = -Infinity, bestM = moves[0];
  for (const m of order(moves, ttm, ply)) {
    const term = make(m);
    const v = term ? (term === s ? WIN - ply - 1 : -(WIN - ply - 1)) : -search(depth - 1, -beta, -alpha, ply + 1);
    unmake();
    if (stopped) return 0;
    if (v > best) { best = v; bestM = m; }
    if (v > alpha) alpha = v;
    if (alpha >= beta) {
      if (!(m < DROP && B[m % CELLS] !== 0)) {
        const k = killers[ply] || (killers[ply] = [-1, -1]);
        if (k[0] !== m) { k[1] = k[0]; k[0] = m; }
        history[m] += depth * depth;
      }
      break;
    }
  }
  ttK2[slot] = h2;
  ttDepth[slot] = depth;
  ttScore[slot] = toTT(best, ply);
  ttMove[slot] = bestM;
  ttFlag[slot] = best <= a0 ? UPPER : best >= beta ? LOWER : EXACT;
  return best;
}

const decode = (m) => (m < DROP ? { t: 'move', from: (m / CELLS) | 0, to: m % CELLS } : { t: 'drop', to: m - DROP });

/**
 * st 의 차례인 편이 둘 수를 고른다. ms: 생각할 시간.
 * 돌려줌: { move, score, depth, nodes }
 */
export function choose(st, { ms = 700, maxDepth = 12 } = {}) {
  load(st);
  U.length = 0;
  killers.length = 0;
  history.fill(0);
  nodes = 0;
  stopped = false;
  const t0 = performance.now();
  deadline = t0 + ms;
  const s = turn;
  // 뿌리의 수를 섞어 두어, 점수가 같은 수 가운데서는 그때그때 다른 것을 고른다
  let root = genMoves(s);
  for (let i = root.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [root[i], root[j]] = [root[j], root[i]]; }
  let bestM = root[0], bestV = -Infinity, doneDepth = 0;
  for (let depth = 1; depth <= maxDepth; depth++) {
    let alpha = -Infinity, curM = root[0], curV = -Infinity;
    const scored = [];
    for (const m of root) {
      const term = make(m);
      const v = term ? (term === s ? WIN - 1 : -(WIN - 1)) : -search(depth - 1, -Infinity, -alpha, 1);
      unmake();
      if (stopped) break;
      scored.push([m, v]);
      if (v > curV) { curV = v; curM = m; }
      if (v > alpha) alpha = v;
    }
    if (stopped && depth > 1) break;
    bestM = curM; bestV = curV; doneDepth = depth;
    // 다음 깊이에서는 좋은 수부터 본다
    const rest = root.filter((m) => !scored.some(([x]) => x === m));
    root = scored.sort((a, b) => b[1] - a[1]).map(([m]) => m).concat(rest);
    if (Math.abs(bestV) > NEAR_WIN) break;   // 이기거나 지는 길이 보였다
    if (performance.now() - t0 > ms * 0.45) break;   // 다음 깊이는 시간 안에 끝나지 않는다
  }
  return { move: decode(bestM), score: bestV, depth: doneDepth, nodes };
}

export { evaluate as _evaluate, load as _load, KING_FORM, ORTH, KNIGHT, RAY };
