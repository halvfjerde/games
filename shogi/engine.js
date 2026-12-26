/*
 * 쇼기 — 규칙. 先手(1)가 아래, 後手(−1)가 위. 칸은 0–80 (왼쪽 위가 ９一)
 *   말: 1 步 2 香 3 桂 4 銀 5 金 6 角 7 飛 8 玉, 승격하면 +8. hand[0] 先手, hand[1] 後手 의 든 말 수 (1–7)
 *   수: from × 81 + to, 승격이면 +6561. 든 말을 놓으면 13122 + (말 − 1) × 81 + to
 *   이보(二步), 갈 곳 없는 자리, 보로 외통을 주는 것(打ち步詰め)은 두지 못한다. 같은 모양 네 번이면 비기고, 그동안 줄곧 장군을 부른 쪽이면 진다
 */
import '../lang.js';
export const CELLS = 81, UP = 6561, DROP = 13122;
export const FU = 1, KY = 2, KE = 3, GI = 4, KI = 5, KA = 6, HI = 7, OU = 8;
/** 판에 적는 한 글자, 기보에 적는 이름 */
export const FACE = ['', '歩', '香', '桂', '銀', '金', '角', '飛', '王', 'と', '杏', '圭', '全', '', '馬', '龍'];
export const NAME = ['', '歩', '香', '桂', '銀', '金', '角', '飛', '玉', 'と', '成香', '成桂', '成銀', '', '馬', '龍'];
const row = (i) => (i / 9) | 0, col = (i) => i % 9;
export const coord = (i) => '９８７６５４３２１'[col(i)] + '一二三四五六七八九'[row(i)];
/** 승격할 수 있는 상대 쪽 세 줄 */
export const zone = (i, s) => (s > 0 ? row(i) < 3 : row(i) > 5);
/** 그 말이 거기 서면 다시는 움직이지 못하는가 */
const stuck = (k, i, s) => { const far = s > 0 ? row(i) : 8 - row(i); return (k === FU || k === KY) ? far === 0 : k === KE && far < 2; };

const GOLD = [[-1, 0], [-1, -1], [-1, 1], [0, -1], [0, 1], [1, 0]];
const STEP = { [FU]: [[-1, 0]], [KE]: [[-2, -1], [-2, 1]], [GI]: [[-1, 0], [-1, -1], [-1, 1], [1, -1], [1, 1]], [KI]: GOLD, 9: GOLD, 10: GOLD, 11: GOLD, 12: GOLD,
  [OU]: [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]], 14: [[-1, 0], [1, 0], [0, -1], [0, 1]], 15: [[-1, -1], [-1, 1], [1, -1], [1, 1]] };
const ORTH = [[-1, 0], [1, 0], [0, -1], [0, 1]], DIAG = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const SLIDE = { [KY]: [[-1, 0]], [KA]: DIAG, [HI]: ORTH, 14: DIAG, 15: ORTH };
const ray = (i, dr, dc, far) => { const o = []; let r = row(i) + dr, c = col(i) + dc; while (r >= 0 && r < 9 && c >= 0 && c < 9 && o.length < far) { o.push(r * 9 + c); r += dr; c += dc; } return o; };
/* [편][말][칸] → 한 걸음에 가는 칸들, 미끄러지는 줄들 */
const table = (map, f) => [1, -1].map((s) => Array.from({ length: 16 }, (_, k) => Array.from({ length: CELLS }, (_, i) => f((map[k] || []).map(([r, c]) => [r * s, c]), i))));
const HOPS = table(STEP, (ds, i) => ds.flatMap(([r, c]) => ray(i, r, c, 1))), RAYS = table(SLIDE, (ds, i) => ds.map(([r, c]) => ray(i, r, c, 8)).filter((x) => x.length));
const side = (s) => (s > 0 ? 0 : 1);

/** i 의 말이 갈 수 있는 칸 (제 말이 있는 칸은 빼고) */
export function reach(b, i, out) {
  const s = b[i] > 0 ? 1 : -1, k = b[i] * s, d = side(s);
  for (const j of HOPS[d][k][i]) if (b[j] * s <= 0) out.push(j);
  for (const r of RAYS[d][k][i]) for (const j of r) { if (b[j] * s > 0) break; out.push(j); if (b[j]) break; }
  return out;
}
/** by 편이 i 를 노리는가: 그 자리에서 거꾸로 본다 (상대 편의 같은 말이 가는 길) */
export function attacked(b, i, by) {
  const d = side(-by);
  for (const k of [FU, KE, GI, KI, OU, 14, 15]) for (const j of HOPS[d][k][i]) { const v = b[j] * by; if (v > 0 && (v === k || (k === KI && v >= 9 && v <= 12))) return true; }
  for (const j of ORTHO[i]) for (const x of j) if (b[x]) { const v = b[x] * by; if (v === HI || v === 15) return true; break; }
  for (const j of DIAGO[i]) for (const x of j) if (b[x]) { const v = b[x] * by; if (v === KA || v === 14) return true; break; }
  for (const r of RAYS[d][KY][i]) for (const x of r) if (b[x]) { if (b[x] * by === KY) return true; break; }
  return false;
}
const ORTHO = Array.from({ length: CELLS }, (_, i) => ORTH.map((d) => ray(i, ...d, 8)).filter((x) => x.length)), DIAGO = Array.from({ length: CELLS }, (_, i) => DIAG.map((d) => ray(i, ...d, 8)).filter((x) => x.length));
export const canUp = (k) => k < 8 && k !== KI;
export const must = (k, to, s) => stuck(k, to, s);

/** 왕의 안전을 따지지 않은 수. noisy: 잡는 수와 승격만 */
export function pseudo(b, hand, s, out, noisy = false) {
  const buf = [];
  for (let i = 0; i < CELLS; i++) {
    const k = b[i] * s;
    if (k <= 0) continue;
    buf.length = 0;
    reach(b, i, buf);
    for (const j of buf) {
      const up = canUp(k) && (zone(i, s) || zone(j, s));
      if (noisy && !b[j] && !(up && (k === FU || k >= KA))) continue;
      if (up) out.push(i * 81 + j + UP);
      if (!stuck(k, j, s) && !(up && noisy && (k === FU || k === KA || k === HI))) out.push(i * 81 + j);
    }
  }
  if (noisy) return out;
  const h = hand[side(s)];
  let fu = null;
  for (let k = 1; k <= 7; k++) {
    if (!h[k]) continue;
    if (k === FU) { fu = Array(9).fill(false); for (let i = 0; i < CELLS; i++) if (b[i] === s * FU) fu[col(i)] = true; }
    for (let i = 0; i < CELLS; i++) if (!b[i] && !stuck(k, i, s) && !(k === FU && fu[col(i)])) out.push(DROP + (k - 1) * 81 + i);
  }
  return out;
}
/** 판에 둔다. 돌려주는 것은 잡은 말 (없으면 0) */
export function apply(b, hand, m, s) {
  const h = hand[side(s)];
  if (m >= DROP) { const k = ((m - DROP) / 81 | 0) + 1; b[(m - DROP) % 81] = s * k; h[k]--; return 0; }
  const up = m >= UP, n = up ? m - UP : m, from = (n / 81) | 0, to = n % 81, cap = b[to];
  b[to] = b[from] + (up ? s * 8 : 0); b[from] = 0;
  if (cap) { const k = Math.abs(cap); if (k !== OU) h[k > 8 ? k - 8 : k]++; }
  return cap;
}
export function undo(b, hand, m, s, cap) {
  const h = hand[side(s)];
  if (m >= DROP) { h[((m - DROP) / 81 | 0) + 1]++; b[(m - DROP) % 81] = 0; return; }
  const up = m >= UP, n = up ? m - UP : m, from = (n / 81) | 0, to = n % 81;
  b[from] = b[to] - (up ? s * 8 : 0); b[to] = cap;
  if (cap) { const k = Math.abs(cap); if (k !== OU) h[k > 8 ? k - 8 : k]--; }
}
export const king = (b, s) => b.indexOf(s * OU);
export const inCheck = (st, s = st.turn) => attacked(st.b, king(st.b, s), -s);
const safe = (b, hand, m, s) => { const cap = apply(b, hand, m, s), ok = !attacked(b, king(b, s), -s); undo(b, hand, m, s, cap); return ok; };
/** 보를 놓아 외통이 되는가 */
function pawnMate(b, hand, m, s) {
  const to = (m - DROP) % 81, k = king(b, -s);
  if (to - 9 * s !== k) return false;
  apply(b, hand, m, s);
  const none = !pseudo(b, hand, -s, []).some((x) => safe(b, hand, x, -s));
  undo(b, hand, m, s, 0);
  return none;
}
export const moves = (st) => pseudo(st.b, st.hand, st.turn, []).filter((m) => safe(st.b, st.hand, m, st.turn) && !(m >= DROP && m < DROP + 81 && pawnMate(st.b, st.hand, m, st.turn)));
/** 고른 말(칸 번호, 또는 든 말이면 'h1'–'h7')이 갈 수 있는 칸 → { 칸: [수…] } */
export function targets(st, sel) {
  const out = {}, drop = typeof sel === 'string' ? +sel[1] : 0;
  for (const m of moves(st)) {
    if (drop ? m < DROP || ((m - DROP) / 81 | 0) + 1 !== drop : m >= DROP || ((m % UP) / 81 | 0) !== sel) continue;
    const to = m >= DROP ? (m - DROP) % 81 : (m % UP) % 81;
    (out[to] ||= []).push(m);
  }
  return out;
}

const keyOf = (st) => `${st.b.join()}/${st.hand.join('/')}/${st.turn}`;
export function newGame() {
  const b = Array(CELLS).fill(0), back = [KY, KE, GI, KI, OU, KI, GI, KE, KY];
  for (let c = 0; c < 9; c++) { b[c] = -back[c]; b[18 + c] = -FU; b[54 + c] = FU; b[72 + c] = back[c]; }
  b[10] = -HI; b[16] = -KA; b[64] = KA; b[70] = HI;
  const st = { b, hand: [Array(8).fill(0), Array(8).fill(0)], turn: 1, ply: 0, seen: {}, result: null, last: null, log: [] };
  st.seen[keyOf(st)] = [0];
  return st;
}
export const clone = (st) => ({ ...st, b: st.b.slice(), hand: st.hand.map((h) => h.slice()), seen: Object.fromEntries(Object.entries(st.seen).map(([k, v]) => [k, v.slice()])), log: st.log.slice() });
const LONG = 512;
export function play(st, m) {
  const s = st.turn, drop = m >= DROP, up = !drop && m >= UP, n = drop ? m - DROP : m % UP;
  const to = n % 81, from = drop ? null : (n / 81) | 0, k = drop ? ((n / 81) | 0) + 1 : st.b[from] * s;
  // 기보: 올릴 수 있는데 올리지 않으면 不成, 판 위의 같은 말도 갈 수 있으면 打
  const stay = !drop && !up && canUp(k) && (zone(from, s) || zone(to, s)), same = drop && moves(st).some((x) => x < DROP && (x % UP) % 81 === to && st.b[(x % UP) / 81 | 0] === s * k);
  const before = st.last && st.last.to === to;
  apply(st.b, st.hand, m, s);
  st.turn = -s; st.ply++;
  st.last = { from, to };
  const check = inCheck(st), key = keyOf(st), at = (st.seen[key] ||= []);
  st.log.push({ s, text: `${before ? '同' : coord(to)}${NAME[k]}${up ? '成' : stay ? '不成' : same ? '打' : ''}`, check });
  at.push(st.ply);
  if (!moves(st).length) st.result = { winner: s, how: L('외통', '詰み') };
  else if (at.length >= 4) {
    // 되풀이하는 동안 한쪽이 줄곧 장군을 불렀으면 그쪽이 진다
    const span = st.log.slice(at[0], st.ply), all = (x) => { const mine = span.filter((r) => r.s === x); return mine.length && mine.every((r) => r.check); };
    st.result = all(s) ? { winner: -s, how: L('줄곧 장군을 불러 되풀이했다', '連続王手の千日手') } : all(-s) ? { winner: s, how: L('줄곧 장군을 불러 되풀이했다', '連続王手の千日手') } : { winner: 0, how: L('같은 모양이 네 번 나왔다', '千日手') };
  } else if (st.ply >= LONG) st.result = { winner: 0, how: L(`${LONG}수가 넘었다`, `${LONG}手を超えた`) };
  return st;
}
