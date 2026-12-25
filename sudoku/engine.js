/*
 * 스도쿠 — 문제 만들기와 풀기. 후보는 비트(1<<0 … 1<<8)로 센다.
 * 답은 언제나 하나뿐이다. 쉬움·보통은 한 칸씩만 따져도 풀리고, 어려움은 짝이나 줄·네모의 겹침까지 보아야 풀린다.
 */
export const ROW = [], COL = [], BOX = [], UNITS = [];
for (let i = 0; i < 81; i++) { ROW.push((i / 9) | 0); COL.push(i % 9); BOX.push(((i / 27) | 0) * 3 + (((i % 9) / 3) | 0)); }
for (const of of [ROW, COL, BOX]) for (let k = 0; k < 9; k++) UNITS.push([...Array(81).keys()].filter((i) => of[i] === k));
export const PEERS = Array.from({ length: 81 }, (_, i) => [...Array(81).keys()].filter((j) => j !== i && (ROW[j] === ROW[i] || COL[j] === COL[i] || BOX[j] === BOX[i])));
const ALL = 511, bits = (m) => { let n = 0; while (m) { m &= m - 1; n++; } return n; }, num = (m) => 32 - Math.clz32(m);

/** 답의 수 (limit 까지만). rnd 를 주면 무작위로 채워 grid 에 남긴다 */
function solve(grid, limit, rnd) {
  const r = Array(9).fill(0), c = Array(9).fill(0), b = Array(9).fill(0);
  for (let i = 0; i < 81; i++) if (grid[i]) { const m = 1 << (grid[i] - 1); r[ROW[i]] |= m; c[COL[i]] |= m; b[BOX[i]] |= m; }
  let found = 0;
  const go = () => {
    let at = -1, few = 10, cand = 0;
    for (let i = 0; i < 81; i++) {
      if (grid[i]) continue;
      const m = ALL & ~(r[ROW[i]] | c[COL[i]] | b[BOX[i]]), n = bits(m);
      if (n < few) { few = n; at = i; cand = m; if (n < 2) break; }
    }
    if (at < 0) return ++found >= limit;
    const tries = [];
    for (let m = cand; m; m &= m - 1) tries.push(m & -m);
    if (rnd) tries.sort(() => rnd() - .5);
    for (const m of tries) {
      grid[at] = num(m); r[ROW[at]] |= m; c[COL[at]] |= m; b[BOX[at]] |= m;
      if (go()) return true;
      grid[at] = 0; r[ROW[at]] ^= m; c[COL[at]] ^= m; b[BOX[at]] ^= m;
    }
    return false;
  };
  go();
  return found;
}
export const answers = (grid) => solve(grid.slice(), 2);

/** 사람처럼 풀어 본다. 1: 한 칸씩만으로 풀린다, 2: 짝·겹침까지, 3: 그 이상 */
export function grade(puzzle) {
  const g = puzzle.slice(), cand = g.map((v, i) => (v ? 0 : PEERS[i].reduce((m, j) => (g[j] ? m & ~(1 << (g[j] - 1)) : m), ALL)));
  let level = 1, left = g.filter((v) => !v).length;
  const set = (i, m) => { g[i] = num(m); cand[i] = 0; for (const j of PEERS[i]) cand[j] &= ~m; left--; };
  const single = () => {
    for (let i = 0; i < 81; i++) if (!g[i] && bits(cand[i]) === 1) { set(i, cand[i]); return true; }
    for (const u of UNITS) for (let m = 1; m <= 256; m <<= 1) { const w = u.filter((i) => cand[i] & m); if (w.length === 1) { set(w[0], m); return true; } }
    return false;
  };
  const harder = () => {
    let did = false;
    const cut = (cells, m) => { for (const i of cells) if (cand[i] & m) { cand[i] &= ~m; did = true; } };
    for (const u of UNITS) {
      for (let m = 1; m <= 256; m <<= 1) {   // 겹침: 한 줄·네모 안의 후보가 다른 줄·네모에 다 들어간다
        const w = u.filter((i) => cand[i] & m);
        if (w.length < 2 || w.length > 3) continue;
        for (const v of UNITS) if (v !== u && w.every((i) => v.includes(i))) cut(v.filter((i) => !w.includes(i)), m);
      }
      const e = u.filter((i) => !g[i]);
      for (let a = 0; a < e.length; a++) for (let b = a + 1; b < e.length; b++) {   // 짝
        const m = cand[e[a]];
        if (m === cand[e[b]] && bits(m) === 2) cut(e.filter((i) => i !== e[a] && i !== e[b]), m);
      }
      if (did) return true;
    }
    return did;
  };
  while (left) { if (single()) continue; level = 2; if (!harder()) return 3; }
  return level;
}

/** level 0 쉬움 · 1 보통 · 2 어려움 */
export function make(level, rnd = Math.random) {
  const floor = [38, 30, 24][level];
  let spare = null;
  for (let t = 0; t < 60; t++) {
    const full = Array(81).fill(0);
    solve(full, 1, rnd);
    const p = full.slice(), order = [...Array(41).keys()].sort(() => rnd() - .5);
    let clues = 81;
    for (const i of order) {   // 한가운데를 두고 마주 보는 두 칸씩 지운다
      const j = 80 - i, n = i === j ? 1 : 2;
      if (clues - n < floor) continue;
      const a = p[i], b = p[j];
      p[i] = p[j] = 0;
      if (answers(p) !== 1 || (level < 2 && grade(p) > 1)) { p[i] = a; p[j] = b; } else clues -= n;
    }
    if (level < 2 || grade(p) === 2) return { given: p, answer: full };
    spare = spare || { given: p, answer: full };
  }
  return spare;
}
