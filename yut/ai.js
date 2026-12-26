/* 윷놀이 — CPU: 옮길 수 있는 차례를 모두 두어 보고, 남은 거리·잡힐 위험·업힌 말을 셈해 가장 나은 것을 고른다 */
import { OUT, CENTER, side, moves, clone, play, walk } from './engine.js';

/* 그 자리에서 날 때까지 남은 걸음 (지름길로 든 것) */
const LEFT = {};
for (let p = 1; p < 20; p++) LEFT[p] = 21 - p;
Object.assign(LEFT, { 0: 1, 5: 12, 10: 7 + .5, 21: 11, 22: 10, 23: 4, 24: 8, 25: 7, 26: 6, 27: 5, 28: 3, 29: 2, [-1]: 21, [OUT]: 0 });
/* 한 번 던져 그 걸음이 나올 만한 정도 */
const ODDS = { 1: .11, 2: .37, 3: .32, 4: .11, 5: .04, '-1': .04 };
function value(st, s) {
  let v = 0;
  for (const t of [1, -1]) {
    const w = t === s ? 1 : -1, groups = {};
    for (const m of st.men[side(t)]) { v -= w * LEFT[m.p] * 10; if (m.p === OUT) v += w * 24; else if (m.p >= 0) (groups[m.p] ||= []).push(m); }
    for (const [p, g] of Object.entries(groups)) {
      v += w * (g.length - 1) * 14;
      let risk = 0;   // 상대가 바로 잡으러 올 만한 정도
      for (const e of st.men[side(-t)]) if (e.p !== OUT) for (const n of [1, 2, 3, 4, 5]) if (walk(e.p, e.v, n).p === +p) risk = Math.max(risk, ODDS[n]) + ODDS[n] * .2;
      v -= w * risk * g.length * (21 - LEFT[p] + 6) * (t === s ? 9 : 5);
    }
  }
  return v + (st.turn === s && st.rolls ? 45 : 0);
}
export function choose(st, { level = 2 } = {}) {
  if (st.rolls) return { move: { t: 'throw' } };
  const s = st.turn, noise = [90, 26, 0][level];
  const deep = (x) => {   // 이번 차례에 남은 것까지
    if (x.turn !== s || x.rolls || x.result) return x.result ? 1e6 : value(x, s);
    let top = -Infinity;
    for (const m of moves(x)) top = Math.max(top, deep(play(clone(x), m)));
    return top === -Infinity ? value(x, s) : top;
  };
  let best = null, most = -Infinity;
  for (const m of moves(st)) { const v = (level ? deep(play(clone(st), m)) : value(play(clone(st), m), s)) + (Math.random() - .5) * noise; if (v > most) { most = v; best = m; } }
  return { move: best };
}
