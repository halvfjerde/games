/*
 * 솔리테어 — 클론다이크
 *   일곱 줄(col), 쌓는 곳 넷(home), 남은 패(stock)와 넘긴 패(waste). 줄에서는 색을 번갈아 하나씩 작은 수를, 빈 줄에는 K 만.
 *   자리 이름: 'w' 넘긴 패, 'h0'–'h3' 쌓는 곳(무늬별), 'c0'–'c6' 줄
 */
import { suit, rank, red, shuffled } from '../cards.js';

export function deal(draw, rnd = Math.random) {
  const d = shuffled(52, rnd), col = [];
  for (let c = 0; c < 7; c++) col.push({ down: d.splice(0, c), up: d.splice(0, 1) });
  return { draw, col, home: [0, 0, 0, 0], stock: d, waste: [], moves: 0 };
}
export const clone = (st) => ({ ...st, col: st.col.map((c) => ({ down: c.down.slice(), up: c.up.slice() })), home: st.home.slice(), stock: st.stock.slice(), waste: st.waste.slice() });
export const won = (st) => st.home.every((n) => n === 13);
/** 뒤집힌 것이 남지 않았으면 나머지는 저절로 쌓을 수 있다 */
export const open = (st) => !won(st) && !st.stock.length && !st.waste.length && st.col.every((c) => !c.down.length);

/** 그 자리에서 들어 올릴 카드들. n: 줄에서 몇 번째 앞면부터 */
export function lift(st, at, n) {
  if (at === 'w') return st.waste.slice(-1);
  if (at[0] === 'h') { const s = +at[1]; return st.home[s] ? [s * 13 + st.home[s] - 1] : []; }
  const up = st.col[+at[1]].up;
  return up.slice(n ?? up.length - 1);
}
export function fits(st, cards, to) {
  if (!cards.length) return false;
  const c = cards[0];
  if (to[0] === 'h') return cards.length === 1 && suit(c) === +to[1] && rank(c) === st.home[+to[1]];
  if (to[0] !== 'c') return false;
  const { up, down } = st.col[+to[1]], t = up[up.length - 1];
  return t == null ? !down.length && rank(c) === 12 : red(t) !== red(c) && rank(t) === rank(c) + 1;
}
export function move(st, from, n, to) {
  const cards = lift(st, from, n);
  if (from === to || !fits(st, cards, to)) return false;
  if (from === 'w') st.waste.pop();
  else if (from[0] === 'h') st.home[+from[1]]--;
  else { const c = st.col[+from[1]]; c.up.splice(c.up.length - cards.length); if (!c.up.length && c.down.length) c.up.push(c.down.pop()); }
  if (to[0] === 'h') st.home[+to[1]]++;
  else st.col[+to[1]].up.push(...cards);
  st.moves++;
  return true;
}
/** 남은 패를 넘긴다. 다 넘겼으면 처음부터 다시 */
export function flip(st) {
  if (st.stock.length) { for (let k = 0; k < st.draw && st.stock.length; k++) st.waste.push(st.stock.pop()); } else if (st.waste.length) st.stock = st.waste.splice(0).reverse(); else return false;
  st.moves++;
  return true;
}
/** 누른 카드가 갈 만한 곳: 쌓는 곳, 그다음 줄. 빈 줄로 K 를 옮겨 봐야 달라질 것이 없으면 두지 않는다 */
export function best(st, from, n) {
  const cards = lift(st, from, n);
  if (!cards.length) return null;
  const h = `h${suit(cards[0])}`;
  if (from[0] !== 'h' && fits(st, cards, h)) return h;
  const idle = from[0] === 'c' && !st.col[+from[1]].down.length && cards.length === st.col[+from[1]].up.length;
  let empty = null;
  for (let c = 0; c < 7; c++) {
    const to = `c${c}`;
    if (to === from || !fits(st, cards, to)) continue;
    if (st.col[c].up.length) return to;
    if (!idle) empty ??= to;
  }
  return empty;
}
/** 할 수 있는 수 하나 (힌트). 없으면 null */
export function hint(st) {
  const tries = [];
  for (const from of ['w', 'c0', 'c1', 'c2', 'c3', 'c4', 'c5', 'c6']) {
    const last = lift(st, from);
    if (last.length && fits(st, last, `h${suit(last[0])}`)) return { from, to: `h${suit(last[0])}` };
    if (from === 'w' || !st.col[+from[1]].up.length) { const to = last.length && best(st, from); if (to) tries.push({ from, to }); continue; }
    const c = st.col[+from[1]], to = best(st, from, 0);
    if (to && to[0] === 'c' && (c.down.length || st.col[+to[1]].up.length)) tries.unshift({ from, n: 0, to });
  }
  return tries[0] || (st.stock.length || st.waste.length ? { from: 's' } : null);
}
