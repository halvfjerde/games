/*
 * 알파베타 탐색: 반복 심화, 置換表, 정지 탐색. 판놀이의 CPU 가 함께 쓴다.
 *
 * g 가 주는 것 (수는 정수 하나)
 *   moves(noisy) → 둘 수 있는 수. noisy 면 잡는 수처럼 크게 바뀌는 것만 (정지 탐색을 쓸 때)
 *   make(m) / unmake()
 *   over(ply) → 끝난 판이면 지금 둘 차례인 편에서 본 점수, 아니면 null
 *   eval() → 지금 둘 차례인 편에서 본 점수
 *   key() → [정수, 정수]   (없으면 置換表를 쓰지 않는다)
 *   none(ply) → 둘 수 있는 수가 없을 때의 점수 (moves 가 빈 목록을 줄 수 있는 놀이: 체스의 외통과 스테일메이트)
 *   rank(m) → 먼저 볼 만한 정도   quiet: 정지 탐색을 할 것인가   check(): 왕이 노려지고 있는가 (한 수 더 본다)
 */
export const WIN = 1000000;
const NEAR = WIN - 1000, INF = 1 << 29;
const BITS = 18, SIZE = 1 << BITS;
const K1 = new Int32Array(SIZE), K2 = new Int32Array(SIZE), SC = new Int32Array(SIZE), MV = new Int32Array(SIZE), DP = new Int8Array(SIZE), FL = new Int8Array(SIZE);

export function search(g, { ms = 800, depth = 64, noise = 0 } = {}) {
  const until = performance.now() + ms;
  let nodes = 0, stop = false;
  DP.fill(-1);
  const hist = new Map(), kill = [];

  const sorted = (moves, first, ply) => {
    const k = kill[ply], sc = new Map();
    for (const m of moves) sc.set(m, m === first ? INF : (g.rank ? g.rank(m) : 0) * 1000 + (m === k ? 900 : 0) + Math.min(899, hist.get(m) || 0));
    return moves.sort((a, b) => sc.get(b) - sc.get(a));
  };

  function calm(a, b, ply, left) {
    nodes++;
    const t = g.over(ply);
    if (t != null) return t;
    const now = g.eval();
    if (now >= b || !left) return now;
    if (now > a) a = now;
    for (const m of sorted(g.moves(true), -1, ply)) {
      g.make(m);
      const v = -calm(-b, -a, ply + 1, left - 1);
      g.unmake();
      if (v >= b) return v;
      if (v > a) a = v;
    }
    return a;
  }

  function ab(d, a, b, ply) {
    if ((++nodes & 127) === 0 && performance.now() > until) stop = true;
    if (stop) return 0;
    const t = g.over(ply);
    if (t != null) return t;
    if (g.check && ply < 40 && g.check()) d++;
    if (d <= 0) return g.quiet ? calm(a, b, ply, 6) : g.eval();
    let first = -1, slot = 0, k1 = 0, k2 = 0;
    if (g.key) {
      [k1, k2] = g.key();
      slot = k1 & (SIZE - 1);
      if (DP[slot] >= 0 && K1[slot] === k1 && K2[slot] === k2) {
        first = MV[slot];
        if (DP[slot] >= d) {
          let v = SC[slot];
          if (v > NEAR) v -= ply; else if (v < -NEAR) v += ply;
          if (FL[slot] === 0 || (FL[slot] === 1 && v >= b) || (FL[slot] === 2 && v <= a)) return v;
        }
      }
    }
    const a0 = a;
    let best = -INF, pick = -1;
    const list = sorted(g.moves(false), first, ply);
    if (!list.length) return g.none(ply);
    for (let n = 0; n < list.length; n++) {
      const m = list[n];
      g.make(m);
      let v;
      if (n && b - a > 1) { v = -ab(d - 1, -a - 1, -a, ply + 1); if (v > a && v < b && !stop) v = -ab(d - 1, -b, -a, ply + 1); }
      else v = -ab(d - 1, -b, -a, ply + 1);
      g.unmake();
      if (stop) return 0;
      if (v > best) { best = v; pick = m; }
      if (v > a) a = v;
      if (a >= b) { kill[ply] = m; hist.set(m, (hist.get(m) || 0) + d * d); break; }
    }
    if (g.key) {
      K1[slot] = k1; K2[slot] = k2; DP[slot] = Math.min(d, 100); MV[slot] = pick;
      SC[slot] = best > NEAR ? best + ply : best < -NEAR ? best - ply : best;
      FL[slot] = best >= b ? 1 : best <= a0 ? 2 : 0;
    }
    return best;
  }

  let list = sorted(g.moves(false), -1, 0), best = list[0], score = 0, reached = 0;
  if (list.length > 1) for (let d = 1; d <= depth && !stop; d++) {
    let a = -INF, top = -1, seen = [];
    for (const m of list) {
      g.make(m);
      // 흔들어 고를 때는 수마다 제 점수가 있어야 한다
      let v = noise ? -ab(d - 1, -INF, INF, 1) : a === -INF ? -ab(d - 1, -INF, INF, 1) : -ab(d - 1, -a - 1, -a, 1);
      if (!noise && !stop && a !== -INF && v > a) v = -ab(d - 1, -INF, -a, 1);
      g.unmake();
      if (stop) break;
      seen.push([m, v]);
      if (v > a) { a = v; top = m; }
    }
    if (stop && !seen.length) break;
    if (!stop || top !== -1) { if (!stop || a > score) { best = top; score = a; } }
    if (stop) break;
    reached = d;
    list = seen.sort((x, y) => y[1] - x[1]).map((x) => x[0]);
    if (noise && d === depth) {
      const shaken = seen.map(([m, v]) => [m, v + (Math.abs(v) > NEAR ? 0 : (Math.random() - .5) * noise)]).sort((x, y) => y[1] - x[1]);
      [best, score] = shaken[0];
    }
    if (Math.abs(a) > NEAR && WIN - Math.abs(a) <= d) break;
  }
  return { move: best, score, depth: reached, nodes };
}

/** 32비트 난수 (置換表의 열쇠) */
export function keys(seed = 0x9e3779b9) {
  let s = seed;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return s | 0; };
}
/** 세기마다의 깊이와 흔들림. deep: [쉬움, 보통]. 어려움은 시간을 다 쓴다 */
export const strength = (level, ms, deep, noise) => (level >= 2 ? { ms } : { ms: ms * 2, depth: deep[level], noise: noise[level] });
