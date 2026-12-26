/*
 * 고누 — 참고누 (곤질고누)
 *   네모 셋을 겹쳐 그리고 모서리와 변의 한가운데를 이은 말밭. 교차점은 스물넷.
 *   놓기: 말 열둘씩을 번갈아 하나씩 놓는다. 셋이 한 줄에 나란하면 「꼰」, 상대의 말 하나를 떼어 낸다.
 *         떼어 낸 자리에는 표를 해 두고, 놓기가 끝날 때까지 아무도 놓지 못한다.
 *   옮기기: 다 놓았으면 표를 치우고, 선을 따라 한 칸씩 옮기며 꼰을 만든다.
 *   상대의 말이 둘만 남으면 이긴다. 옮길 말이 없으면 진다.
 */
import '../lang.js';
export const HANDS = 12, QUIET = 80, HAND = 24, NONE = 24;
const at = (r, k) => r * 8 + ((k + 8) % 8);   // r 겉(0)에서 안(2), k 왼쪽 위에서 시계 방향으로 여덟
export const ADJ = Array.from({ length: 24 }, (_, i) => {
  const r = i >> 3, k = i & 7, out = [at(r, k - 1), at(r, k + 1)];
  if (r) out.push(at(r - 1, k));
  if (r < 2) out.push(at(r + 1, k));
  return out;
});
export const LINES = [];
for (let r = 0; r < 3; r++) for (let k = 0; k < 8; k += 2) LINES.push([at(r, k), at(r, k + 1), at(r, k + 2)]);
for (let k = 0; k < 8; k++) LINES.push([at(0, k), at(1, k), at(2, k)]);
export const THRU = Array.from({ length: 24 }, (_, i) => LINES.filter((l) => l.includes(i)));

/* 수: from (24 면 손에서) · to · cap (24 면 떼지 않음) 을 한 정수로 */
export const enc = (from, to, cap = NONE) => (from * 25 + to) * 25 + cap;
export const dec = (m) => ({ from: (m / 625) | 0, to: ((m / 25) | 0) % 25, cap: m % 25 });

/** from 의 말을 to 로 (24 면 손에서) 두면 꼰이 되는가 */
export const mills = (b, from, to, s) => THRU[to].some((l) => l.every((c) => c === to || (c !== from && b[c] === s)));
export const pieces = (b, s) => { let n = 0; for (let i = 0; i < 24; i++) if (b[i] === s) n++; return n; };

/** 갈 수 있는 [from, to] */
export function steps(st, s = st.turn) {
  const out = [];
  if (st.putting) { for (let i = 0; i < 24; i++) if (!st.b[i] && !st.x[i]) out.push([HAND, i]); return out; }
  for (let i = 0; i < 24; i++) if (st.b[i] === s) for (const j of ADJ[i]) if (!st.b[j]) out.push([i, j]);
  return out;
}
export function moves(st) {
  const s = st.turn, out = [];
  for (const [from, to] of steps(st)) {
    if (!mills(st.b, from, to, s)) { out.push(enc(from, to)); continue; }
    let any = false;
    for (let c = 0; c < 24; c++) if (st.b[c] === -s) { out.push(enc(from, to, c)); any = true; }
    if (!any) out.push(enc(from, to));
  }
  return out;
}

export const newGame = () => ({ b: new Int8Array(24), x: new Uint8Array(24), hand: [HANDS, HANDS], putting: true, turn: 1, ply: 0, quiet: 0, last: null, result: null, log: [] });
export const clone = (st) => ({ ...st, b: st.b.slice(), x: st.x.slice(), hand: st.hand.slice(), log: st.log.slice() });

/** 수를 둔다. 화면과 CPU 가 함께 쓴다 */
export function step(st, m) {
  const { from, to, cap } = dec(m), s = st.turn;
  if (from < 24) st.b[from] = 0; else st.hand[s > 0 ? 0 : 1]--;
  st.b[to] = s;
  if (cap < 24) { st.b[cap] = 0; if (st.putting) st.x[cap] = 1; }
  st.quiet = cap < 24 || from === HAND ? 0 : st.quiet + 1;
  st.ply++;
  st.turn = -s;
  if (st.putting && ((!st.hand[0] && !st.hand[1]) || st.b.every((v, i) => v || st.x[i]))) { st.putting = false; st.x.fill(0); st.hand = [0, 0]; }
}
/** 끝났으면 { winner, how } */
export function verdict(st) {
  if (st.putting) return null;
  const t = st.turn;
  if (pieces(st.b, t) < 3) return { winner: -t, how: L('말이 둘만 남았다', '駒が二つだけになった') };
  if (!steps(st).length) return steps(st, -t).length ? { winner: -t, how: L('이동할 말이 없다', '動かせる駒がない') } : { winner: 0, how: L('쌍방 이동 불가', '二人とも動かせない') };
  if (pieces(st.b, -t) < 3) return { winner: t, how: L('말이 둘만 남았다', '駒が二つだけになった') };
  if (st.quiet >= QUIET) return { winner: 0, how: L(`${QUIET}수 동안 제거한 말이 없었다`, `${QUIET}手のあいだ取れなかった`) };
  return null;
}
export function play(st, m) {
  const { from, to, cap } = dec(m), s = st.turn;
  step(st, m);
  st.last = { to, ...(from < 24 ? { from } : {}), cap: cap < 24 ? cap : null };
  st.log.push({ s, from, to, cap });
  st.result = verdict(st);
}
const LET = 'abcdefgh';
export const coord = (i) => `${LET[i & 7]}${(i >> 3) + 1}`;
