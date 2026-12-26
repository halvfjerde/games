/* 만칼라 — CPU: 곳간의 차를 보는 알파베타. 한 번 더 두는 수가 있어 차례가 늘 바뀌지는 않으므로 따로 쓴다 */
import { moves, sow, ended, sweep, store } from './engine.js';

let until, stop, nodes;
/** 1 편에서 본 점수 */
const score = (b) => (b[6] - b[13]) * 10 + b[0] + b[1] + b[2] + b[3] + b[4] + b[5] - b[7] - b[8] - b[9] - b[10] - b[11] - b[12];
function look(b, s, d, lo, hi) {
  if ((++nodes & 255) === 0 && performance.now() > until) stop = true;
  if (stop) return 0;
  if (ended(b)) { const e = b.slice(); sweep(e); return (e[6] - e[13]) * 1000; }
  if (d <= 0) return score(b);
  let best = s > 0 ? -1e9 : 1e9;
  const list = moves(b, s).sort((x, y) => ((y + b[y]) % 14 === store(s)) - ((x + b[x]) % 14 === store(s)) || y - x);
  for (const i of list) {
    const c = b.slice(), r = sow(c, i, s), v = look(c, r.again ? s : -s, d - 1, lo, hi);
    if (s > 0) { if (v > best) best = v; if (v > lo) lo = v; } else { if (v < best) best = v; if (v < hi) hi = v; }
    if (lo >= hi) break;
  }
  return best;
}
export function choose(st, { ms = 900, level = 2 } = {}) {
  until = performance.now() + (level < 2 ? 4000 : ms); stop = false; nodes = 0;
  const s = st.turn, list = moves(st.b, s), top = [1, 4, 40][level], shake = [60, 12, 0][level];
  let best = list[0], depth = 0;
  for (let d = level < 2 ? top : 1; d <= top && !stop; d++) {
    let pick = -1, most = -1e9;
    for (const i of list) {
      const c = st.b.slice(), r = sow(c, i, s), v = look(c, r.again ? s : -s, d - 1, -1e9, 1e9) * s + (Math.random() - .5) * shake;
      if (stop) break;
      if (v > most) { most = v; pick = i; }
    }
    if (stop) break;
    best = pick; depth = d;
    if (Math.abs(most) >= 1000 && level === 2 && depth > 12) break;
  }
  return { move: best, depth, nodes };
}
