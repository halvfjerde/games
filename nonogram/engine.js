/*
 * 노노그램 — 풀기와 만들기. 판은 줄마다의 비트. 칸: 0 모름, 1 칠함, 2 비움(×)
 *   만든 판은 한 줄씩 보는 것만으로 끝까지 풀리는 것만 낸다 (찍지 않아도 된다. 그래서 답도 하나뿐이다)
 */
/** 한 줄의 수: [칠한 칸이 이어진 길이…], 하나도 없으면 [0] */
export function clue(line) {
  const out = [];
  let n = 0;
  for (const x of line) if (x === 1) n++; else if (n) { out.push(n); n = 0; }
  if (n) out.push(n);
  return out.length ? out : [0];
}
/** 그 줄에서 확실한 칸을 채운다. 맞는 놓기가 없으면 null */
export function squeeze(line, cl) {
  const n = line.length, runs = cl[0] ? cl : [], m = runs.length;
  // fit[k][i]: i 칸부터 끝까지에 runs[k..] 를 놓을 수 있는가
  const memo = new Map();
  const canFill = (i, len) => { if (i + len > n) return false; for (let j = i; j < i + len; j++) if (line[j] === 2) return false; return i + len === n || line[i + len] !== 1; };
  const fit = (k, i) => {
    if (k === m) { for (let j = i; j < n; j++) if (line[j] === 1) return false; return true; }
    if (i >= n) return false;
    const key = k * 64 + i;
    if (memo.has(key)) return memo.get(key);
    const ok = (line[i] !== 1 && fit(k, i + 1)) || (canFill(i, runs[k]) && fit(k + 1, Math.min(n, i + runs[k] + 1)));
    memo.set(key, ok);
    return ok;
  };
  if (!fit(0, 0)) return null;
  const on = new Uint8Array(n), off = new Uint8Array(n), seen = new Set();
  const go = (k, i) => {
    const key = k * 64 + i;
    if (seen.has(key)) return;
    seen.add(key);
    if (k === m) { for (let j = i; j < n; j++) off[j] = 1; return; }
    if (i >= n) return;
    if (line[i] !== 1 && fit(k, i + 1)) { off[i] = 1; go(k, i + 1); }
    if (canFill(i, runs[k]) && fit(k + 1, Math.min(n, i + runs[k] + 1))) {
      for (let j = i; j < i + runs[k]; j++) on[j] = 1;
      if (i + runs[k] < n) off[i + runs[k]] = 1;
      go(k + 1, Math.min(n, i + runs[k] + 1));
    }
  };
  go(0, 0);
  return line.map((x, i) => (x || (on[i] && off[i] ? 0 : on[i] ? 1 : 2)));
}
export const cluesOf = (sol, n) => ({ rows: Array.from({ length: n }, (_, r) => clue(sol.slice(r * n, r * n + n))), cols: Array.from({ length: n }, (_, c) => clue(Array.from({ length: n }, (_, r) => sol[r * n + c]))) });
/** 한 줄씩만 보아 끝까지 풀리는가. 풀리면 몇 바퀴 돌았는지, 아니면 0 */
export function solve({ rows, cols }, n, start = null) {
  const v = start ? start.slice() : Array(n * n).fill(0);
  for (let turn = 1; turn < 99; turn++) {
    let moved = false;
    for (let k = 0; k < 2 * n; k++) {
      const at = (j) => (k < n ? k * n + j : j * n + k - n), line = Array.from({ length: n }, (_, j) => v[at(j)]);
      if (!line.includes(0)) continue;
      const got = squeeze(line, k < n ? rows[k] : cols[k - n]);
      if (!got) return { turns: 0, v };
      got.forEach((x, j) => { if (x && !v[at(j)]) { v[at(j)] = x; moved = true; } });
    }
    if (!v.includes(0)) return { turns: turn, v };
    if (!moved) return { turns: 0, v };
  }
  return { turns: 0, v };
}
/** 무늬: 흩뿌린 칸을 이웃끼리 뭉치게 하고 좌우나 가운데를 두고 맞춘다 */
export function pattern(n, rnd = Math.random) {
  for (;;) {
    const kind = (rnd() * 3) | 0, mid = (n - 1) / 2;
    const fold = (g) => g.map((_, i) => { const r = (i / n) | 0, c = i % n, x = Math.min(c, n - 1 - c), y = Math.min(r, n - 1 - r); return kind === 0 ? g[r * n + x] : kind === 1 ? g[y * n + x] : g[Math.min(x, y) * n + Math.max(x, y)]; });
    let g = fold(Array.from({ length: n * n }, (_, i) => { const r = (i / n) | 0, c = i % n, d = Math.hypot(r - mid, c - mid) / n; return rnd() < .66 - d * .42 ? 1 : 0; }));
    for (let t = 0; t < 2; t++) {
      g = fold(g.map((x, i) => {
        const r = (i / n) | 0, c = i % n;
        let k = 0;
        for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) if ((y || z) && r + y >= 0 && r + y < n && c + z >= 0 && c + z < n) k += g[(r + y) * n + c + z];
        return k >= 5 ? 1 : k <= 2 ? 0 : x;
      }));
    }
    // 뭉친 덩어리에 구멍을 내어 무늬를 만든다
    g = fold(g.map((x) => (rnd() < .12 ? 1 - x : x)));
    const fill = g.reduce((a, b) => a + b) / (n * n);
    if (fill < .42 || fill > .72) continue;
    const { turns } = solve(cluesOf(g, n), n);
    if (turns >= (n > 10 ? 3 : 2)) return g;
  }
}
