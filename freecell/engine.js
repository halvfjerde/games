/*
 * 프리셀 — 규칙. 여덟 줄(col)에 모두 앞면으로, 빈칸 넷(free), 쌓는 곳 넷(home)
 *   자리 이름은 솔리테어와 같다: 'f0'–'f3' 빈칸, 'h0'–'h3' 쌓는 곳(무늬별), 'c0'–'c7' 줄
 *   이어진 카드는 (빈칸 + 1) × 2^(빈 줄) 장까지 한꺼번에 옮길 수 있다
 */
import { suit, rank, red } from '../cards.js';

/** 번호로 정해지는 판. 1–32000 은 널리 쓰이는 프리셀 번호와 같다 (11982 번만 풀리지 않는다) */
export function deal(no) {
  let s = no;
  const rnd = () => { s = (Math.imul(s, 214013) + 2531011) & 0x7fffffff; return s >> 16; };
  const deck = Array.from({ length: 52 }, (_, i) => i), col = Array.from({ length: 8 }, () => []);
  for (let k = 0; k < 52; k++) {
    const j = rnd() % (52 - k), c = deck[j];
    deck[j] = deck[51 - k];
    col[k % 8].push([2, 3, 1, 0][c & 3] * 13 + (c >> 2));   // 클럽 다이아 하트 스페이드 순서를 cards.js 의 무늬로
  }
  return { no, col, free: [null, null, null, null], home: [0, 0, 0, 0], moves: 0 };
}
export const clone = (st) => ({ ...st, col: st.col.map((c) => c.slice()), free: st.free.slice(), home: st.home.slice() });
export const won = (st) => st.home.every((n) => n === 13);
const follows = (t, c) => red(t) !== red(c) && rank(t) === rank(c) + 1;
/** 줄 끝에서 이어진 장수 */
export function run(c) { let n = c.length ? 1 : 0; while (n < c.length && follows(c[c.length - n - 1], c[c.length - n])) n++; return n; }
/** 모든 줄이 큰 수부터 작은 수로 놓였으면 나머지는 저절로 */
export const open = (st) => !won(st) && st.col.every((c) => c.every((x, k) => !k || rank(c[k - 1]) >= rank(x)));

/** n: 줄에서 몇 번째 카드부터 */
export function lift(st, at, n) {
  const k = +at[1];
  if (at[0] === 'f') return st.free[k] == null ? [] : [st.free[k]];
  if (at[0] === 'h') return st.home[k] ? [k * 13 + st.home[k] - 1] : [];
  const c = st.col[k], from = n ?? c.length - 1;
  return c.length - from <= run(c) ? c.slice(from) : [];
}
/** 한꺼번에 옮길 수 있는 장수. 빈 줄로 옮길 때는 그 줄을 빼고 센다 */
export const room = (st, toEmpty) => (st.free.filter((x) => x == null).length + 1) * 2 ** (st.col.filter((c) => !c.length).length - (toEmpty ? 1 : 0));
export function fits(st, cards, to) {
  if (!cards.length) return false;
  const c = cards[0], k = +to[1];
  if (to[0] === 'h') return cards.length === 1 && suit(c) === k && rank(c) === st.home[k];
  if (to[0] === 'f') return cards.length === 1 && st.free[k] == null;
  const col = st.col[k];
  return (!col.length || follows(col[col.length - 1], c)) && cards.length <= room(st, !col.length);
}
export function move(st, from, n, to) {
  const cards = lift(st, from, n), k = +from[1];
  if (from === to || !fits(st, cards, to)) return false;
  if (from[0] === 'f') st.free[k] = null; else if (from[0] === 'h') st.home[k]--; else st.col[k].splice(st.col[k].length - cards.length);
  if (to[0] === 'h') st.home[+to[1]]++; else if (to[0] === 'f') st.free[+to[1]] = cards[0]; else st.col[+to[1]].push(...cards);
  st.moves++;
  return true;
}
/** 누른 카드가 갈 만한 곳: 쌓는 곳, 이어 붙일 줄, 빈 줄, 빈칸 */
export function best(st, from, n) {
  const cards = lift(st, from, n);
  if (!cards.length) return null;
  const h = `h${suit(cards[0])}`;
  if (from[0] !== 'h' && fits(st, cards, h)) return h;
  const all = from[0] === 'c' && cards.length === st.col[+from[1]].length;
  let empty = null;
  for (let c = 0; c < 8; c++) {
    const to = `c${c}`;
    if (to === from || !fits(st, cards, to)) continue;
    if (st.col[c].length) return to;
    if (!all) empty ??= to;
  }
  if (empty) return empty;
  if (from[0] === 'c' && cards.length === 1) { const f = st.free.indexOf(null); if (f >= 0) return `f${f}`; }
  return null;
}
/** 할 만한 수 하나: 쌓기 → 줄에 붙이기 → 빈칸으로 */
export function hint(st) {
  const from = [...st.free.map((_, k) => `f${k}`), ...st.col.map((_, k) => `c${k}`)];
  for (const at of from) { const c = lift(st, at); if (c.length && fits(st, c, `h${suit(c[0])}`)) return { from: at, to: `h${suit(c[0])}` }; }
  const tries = [];
  for (const at of from) {
    const col = at[0] === 'c' ? st.col[+at[1]] : null;
    if (col ? !col.length : st.free[+at[1]] == null) continue;
    const n = col ? col.length - run(col) : undefined;
    for (let c = 0; c < 8; c++) {
      const to = `c${c}`;
      if (to === at || !st.col[c].length || !fits(st, lift(st, at, n), to)) continue;
      // 이미 이어져 있는 것을 같은 처지의 줄로 옮기는 것은 헛수고
      tries.push([col ? (n === 0 ? 50 : 20 - n) : 40, { from: at, n, to }]);
    }
  }
  tries.sort((a, b) => b[0] - a[0]);
  if (tries.length) return tries[0][1];
  const f = st.free.indexOf(null);
  if (f < 0) return null;
  // 가장 작은 수를 덮고 있는 줄에서
  const low = st.col.map((c, k) => [Math.min(99, ...c.map((x, i) => (rank(x) - st.home[suit(x)]) * 3 + c.length - i)), k]).filter(([, k]) => st.col[k].length).sort((a, b) => a[0] - b[0])[0];
  return low ? { from: `c${low[1]}`, to: `f${f}` } : null;
}
