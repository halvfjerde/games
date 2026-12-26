/* 2048 — 규칙. 칸마다 null 또는 { id, v }. 밀면 끝까지 미끄러지고, 같은 수 둘이 만나면 하나가 된다 (한 번 밀 때 한 번씩만) */
export function newGame(n, rnd = Math.random) {
  const st = { n, b: Array(n * n).fill(null), next: 1, score: 0, moves: 0, won: false, over: false };
  spawn(st, rnd); spawn(st, rnd);
  return st;
}
export const clone = (st) => ({ ...st, b: st.b.slice() });
function spawn(st, rnd) {
  const empty = st.b.map((x, i) => (x ? -1 : i)).filter((i) => i >= 0);
  if (empty.length) st.b[empty[(rnd() * empty.length) | 0]] = { id: st.next++, v: rnd() < .9 ? 2 : 4 };
}
/* 미는 쪽부터 센 줄들: 0 왼쪽 1 위 2 오른쪽 3 아래 */
const lines = (n, d) => Array.from({ length: n }, (_, a) => Array.from({ length: n }, (_, k) => { const x = d >= 2 ? n - 1 - k : k; return d % 2 ? x * n + a : a * n + x; }));
/** 민다. 움직였으면 { gone: [{ id, to }] 합쳐져 사라진 것, made: [id] 새로 커진 것 }, 아니면 null */
export function push(st, d, rnd = Math.random) {
  const b = Array(st.n * st.n).fill(null), gone = [], made = [];
  let moved = false, gain = 0;
  for (const l of lines(st.n, d)) {
    let k = 0, last = null;
    for (const i of l) {
      const t = st.b[i];
      if (!t) continue;
      if (last && last.v === t.v) {
        const to = l[k - 1];
        b[to] = { id: last.id, v: t.v * 2 };
        gone.push({ id: t.id, to }); made.push(last.id); gain += t.v * 2;
        last = null; moved = true;
      } else { b[l[k]] = t; if (l[k] !== i) moved = true; last = t; k++; }
    }
  }
  if (!moved) return null;
  st.b = b; st.score += gain; st.moves++;
  spawn(st, rnd);
  st.over = ![0, 1, 2, 3].some((x) => can(st, x));
  return { gone, made, gain };
}
export function can(st, d) {
  return lines(st.n, d).some((l) => l.some((i, k) => st.b[i] && k && (!st.b[l[k - 1]] || st.b[l[k - 1]].v === st.b[i].v)));
}
export const top = (st) => Math.max(...st.b.map((x) => (x ? x.v : 0)));
