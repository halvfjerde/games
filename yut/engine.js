/*
 * 윷놀이 — 규칙. 두 편이 말 넷씩
 *   말밭: 바깥 0–19 (0 참먹이, 5 모, 10 뒷모, 15 찌모), 모에서 찌모로 21 22 23 24 25, 뒷모에서 참먹이로 26 27 23 28 29. 23 이 한가운데(방)
 *   말의 자리 p: −1 아직 안 나감, 1–29 말밭, 0 한 바퀴를 돌아 참먹이에 선 것, 99 났다. v 는 바로 앞의 자리 (뒷도로 물러날 곳)
 *   모·뒷모·방에 멈추었다가 떠날 때만 지름길로 든다. 참먹이를 지나야 난다
 *   던지기 결과: 1 도 2 개 3 걸 4 윷 5 모 −1 뒷도. 윷과 모, 그리고 상대의 말을 잡으면 한 번 더 던진다
 * 수: { t: 'throw' } | { t: 'go', from: 자리(−1 은 새 말), n: 던진 것 } | { t: 'pass' }
 */
import '../lang.js';
export const NAME = { 1: L('도', 'ト'), 2: L('개', 'ケ'), 3: L('걸', 'コル'), 4: L('윷', 'ユッ'), 5: L('모', 'モ'), '-1': L('뒷도', '後ろト') };
export const OUT = 99, MEN = 4, CENTER = 23;
const NEXT = { 19: 0, 21: 22, 22: 23, 24: 25, 25: 15, 26: 27, 27: 23, 28: 29, 29: 0 };
const BACK = { 0: 19, 1: 0, 21: 5, 22: 21, 23: 27, 24: 23, 25: 24, 26: 10, 27: 26, 28: 23, 29: 28 };
/** p 에서 n 만큼 간 자리와 지나는 길 */
export function walk(p, v, n) {
  if (n < 0) { const q = p === 0 || p === CENTER || p === 15 ? v : BACK[p] ?? p - 1; return { p: q, v: BACK[q] ?? q - 1, path: [q] }; }
  let at = p < 0 ? 0 : p, from = v;
  const path = [];
  for (let k = 0; k < n; k++) {
    if (at === 0 && !(p < 0 && k === 0)) return { p: OUT, v: at, path: [...path, OUT] };
    let to;
    if (k === 0 && at === 5 && p === 5) to = 21; else if (k === 0 && at === 10 && p === 10) to = 26;
    else if (at === CENTER) to = k === 0 || from === 27 ? 28 : 24;
    else to = at === 0 ? 1 : NEXT[at] ?? at + 1;
    from = at; at = to; path.push(at);
  }
  return { p: at, v: from, path };
}
/** 네 가락. 하나(첫째)에는 뒷도 표가 있다. 엎어지고 젖혀지는 것은 반반보다 젖혀지는 쪽이 조금 많다 */
export function toss(rnd = Math.random) {
  const flat = [0, 1, 2, 3].map(() => rnd() < .57), n = flat.filter(Boolean).length;
  return { flat, n: n === 0 ? 5 : n === 1 && flat[0] ? -1 : n };
}
const men = () => Array.from({ length: MEN }, () => ({ p: -1, v: -1 }));
export const side = (s) => (s > 0 ? 0 : 1);
export const newGame = () => ({ men: [men(), men()], turn: Math.random() < .5 ? 1 : -1, ply: 0, rolls: 1, pool: [], sticks: null, last: null, result: null, log: [], note: '' });
export const clone = (st) => ({ ...st, men: st.men.map((m) => m.map((x) => ({ ...x }))), pool: st.pool.slice(), log: st.log.slice() });
/** 지금 옮길 수 있는 것: [{ from, n }] (같은 자리의 말은 함께 간다) */
export function moves(st) {
  if (st.result || st.rolls) return [];
  const out = [], mine = st.men[side(st.turn)];
  for (const n of new Set(st.pool)) for (const from of new Set(mine.map((m) => m.p))) if (from !== OUT && !(n < 0 && from < 0)) out.push({ t: 'go', from, n });
  return out;
}
export const home = (st, s) => st.men[side(s)].filter((m) => m.p === OUT).length;
function settle(st) {   // 던질 것도 옮길 것도 없으면 차례가 넘어간다
  if (st.result || st.rolls) return;
  if (!st.pool.length || !moves(st).length) { st.pool = []; st.turn = -st.turn; st.rolls = 1; }
}
export function play(st, m, rnd) {
  const s = st.turn;
  st.note = '';
  if (m.t === 'throw') {
    const { flat, n } = m.sticks || toss(rnd);
    st.sticks = { flat, n, s }; st.rolls--; st.pool.push(n);
    if (n >= 4) st.rolls++;
    st.ply++;
    st.last = { t: 'throw' };
    st.log.push({ s, n });
    if (!st.rolls && !moves(st).length) st.note = L(`${NAME[n]}. 후퇴할 말이 없어 차례가 넘어간다`, `${NAME[n]}。下がる馬がないので番が移る`);
    settle(st);
    return st;
  }
  const mine = st.men[side(s)], his = st.men[side(-s)], group = mine.filter((x) => x.p === m.from), go = m.from < 0 ? group.slice(0, 1) : group;
  const { p, v, path } = walk(m.from, go[0].v, m.n);
  for (const x of go) { x.p = p; x.v = v; }
  st.pool.splice(st.pool.indexOf(m.n), 1);
  const caught = p === OUT ? [] : his.filter((x) => x.p === p);
  for (const x of caught) { x.p = -1; x.v = -1; }
  if (caught.length) st.rolls++;
  st.last = { t: 'go', from: m.from, to: p, path, s, caught: caught.length };
  st.log.push({ s, go: m.n, from: m.from, to: p, caught: caught.length, many: go.length });
  if (mine.every((x) => x.p === OUT)) { st.result = { winner: s, how: L('말 넷이 모두 완주했다', '四つとも上がった') }; st.rolls = 0; st.pool = []; }
  settle(st);
  return st;
}
