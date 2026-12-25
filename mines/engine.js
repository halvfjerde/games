/* 지뢰찾기 — 규칙. 처음 여는 칸과 그 둘레에는 지뢰가 없다 */
export const SIZES = {
  wide: [[9, 9, 10], [16, 16, 40], [30, 16, 99]],
  tall: [[9, 9, 10], [10, 16, 28], [11, 21, 48]],
};
export const newGame = ([w, h, m]) => ({ w, h, m, mine: null, seen: Array(w * h).fill(0), flag: Array(w * h).fill(0), num: null, over: 0, hit: -1 });
export function around(st, i) {
  const x = i % st.w, y = (i / st.w) | 0, out = [];
  for (let v = Math.max(0, y - 1); v <= Math.min(st.h - 1, y + 1); v++) for (let u = Math.max(0, x - 1); u <= Math.min(st.w - 1, x + 1); u++) if (u !== x || v !== y) out.push(v * st.w + u);
  return out;
}
function lay(st, first, rnd) {
  const keep = new Set([first, ...around(st, first)]), cells = [];
  for (let i = 0; i < st.w * st.h; i++) if (!keep.has(i)) cells.push(i);
  for (let i = cells.length - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; [cells[i], cells[j]] = [cells[j], cells[i]]; }
  st.mine = Array(st.w * st.h).fill(0);
  for (const i of cells.slice(0, st.m)) st.mine[i] = 1;
  st.num = st.mine.map((_, i) => around(st, i).reduce((n, j) => n + st.mine[j], 0));
}
/** 연다. 열린 숫자를 누르면, 깃발이 그 수만큼 있을 때 둘레의 나머지를 연다 */
export function dig(st, i, rnd = Math.random) {
  if (st.over || st.flag[i]) return false;
  if (!st.mine) lay(st, i, rnd);
  let todo = [i];
  if (st.seen[i]) {
    const near = around(st, i);
    if (!st.num[i] || near.reduce((n, j) => n + st.flag[j], 0) !== st.num[i]) return false;
    todo = near.filter((j) => !st.flag[j] && !st.seen[j]);
    if (!todo.length) return false;
  }
  while (todo.length) {
    const j = todo.pop();
    if (st.seen[j] || st.flag[j]) continue;
    st.seen[j] = 1;
    if (st.mine[j]) { st.over = -1; st.hit = j; return true; }
    if (!st.num[j]) todo.push(...around(st, j).filter((k) => !st.seen[k]));
  }
  if (st.seen.every((v, j) => v || st.mine[j])) { st.over = 1; st.flag = st.mine.slice(); }
  return true;
}
export function mark(st, i) { if (st.over || st.seen[i]) return false; st.flag[i] ^= 1; return true; }
export const left = (st) => st.m - st.flag.reduce((a, b) => a + b, 0);
