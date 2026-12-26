/*
 * 체스 — 규칙. 백(1)이 아래, 흑(−1)이 위. 칸은 0–63 (왼쪽 위 a8 이 0)
 *   말: 1 폰 2 나이트 3 비숍 4 룩 5 퀸 6 킹. 수: from × 64 + to, 승격이면 거기에 말 × 4096
 *   캐슬링(rights: 1 백 킹쪽, 2 백 퀸쪽, 4 흑 킹쪽, 8 흑 퀸쪽), 앙파상(ep), 스테일메이트, 50수, 세 번 반복, 말 모자람
 */
import '../lang.js';
export const P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6, CELLS = 64;
const row = (i) => i >> 3, col = (i) => i & 7;
export const coord = (i) => 'abcdefgh'[col(i)] + (8 - row(i));

const ray = (i, dr, dc, far = 8) => { const o = []; let r = row(i) + dr, c = col(i) + dc; while (r >= 0 && r < 8 && c >= 0 && c < 8 && o.length < far) { o.push(r * 8 + c); r += dr; c += dc; } return o; };
const ALL = Array.from({ length: 64 }, (_, i) => i);
const ORTH = [[-1, 0], [1, 0], [0, -1], [0, 1]], DIAG = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const HOP = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
export const LINE = ALL.map((i) => ORTH.map((d) => ray(i, ...d)).filter((x) => x.length)), SLANT = ALL.map((i) => DIAG.map((d) => ray(i, ...d)).filter((x) => x.length));
export const KNIGHT = ALL.map((i) => HOP.flatMap((d) => ray(i, ...d, 1))), KING = ALL.map((i) => [...ORTH, ...DIAG].flatMap((d) => ray(i, ...d, 1)));
/** 폰이 잡는 칸. [백, 흑] */
export const BITE = [-1, 1].map((d) => ALL.map((i) => [[d, -1], [d, 1]].flatMap((x) => ray(i, ...x, 1))));

/** by 편이 i 를 노리는가 */
export function attacked(b, i, by) {
  for (const j of BITE[by > 0 ? 1 : 0][i]) if (b[j] === by * P) return true;
  for (const j of KNIGHT[i]) if (b[j] === by * N) return true;
  for (const j of KING[i]) if (b[j] === by * K) return true;
  for (const r of LINE[i]) for (const j of r) if (b[j]) { if (b[j] === by * R || b[j] === by * Q) return true; break; }
  for (const r of SLANT[i]) for (const j of r) if (b[j]) { if (b[j] === by * B || b[j] === by * Q) return true; break; }
  return false;
}
/** 왕의 안전을 따지지 않은 수를 모두. noisy: 잡는 수와 승격만 */
export function pseudo(b, s, rights, ep, out, noisy = false) {
  for (let i = 0; i < 64; i++) {
    const v = b[i] * s;
    if (v <= 0) continue;
    const go = (j) => out.push(i * 64 + j);
    if (v === P) {
      const f = i - 8 * s, last = row(f) === (s > 0 ? 0 : 7);
      const add = (j) => { if (last) for (const p of [Q, N, R, B]) out.push(i * 64 + j + p * 4096); else go(j); };
      if (!b[f] && (!noisy || last)) { add(f); if (!noisy && row(i) === (s > 0 ? 6 : 1) && !b[f - 8 * s]) go(f - 8 * s); }
      for (const j of BITE[s > 0 ? 0 : 1][i]) if (b[j] * s < 0 || (j === ep && !b[j])) add(j);
    } else if (v === N || v === K) {
      for (const j of (v === N ? KNIGHT : KING)[i]) if (b[j] ? b[j] * s < 0 : !noisy) go(j);
      if (v === K && !noisy && rights) {
        const [a, c] = s > 0 ? [1, 2] : [4, 8];
        if ((rights & a) && !b[i + 1] && !b[i + 2] && !attacked(b, i, -s) && !attacked(b, i + 1, -s)) go(i + 2);
        if ((rights & c) && !b[i - 1] && !b[i - 2] && !b[i - 3] && !attacked(b, i, -s) && !attacked(b, i - 1, -s)) go(i - 2);
      }
    } else {
      if (v !== B) for (const r of LINE[i]) for (const j of r) { if (b[j]) { if (b[j] * s < 0) go(j); break; } if (!noisy) go(j); }
      if (v !== R) for (const r of SLANT[i]) for (const j of r) { if (b[j]) { if (b[j] * s < 0) go(j); break; } if (!noisy) go(j); }
    }
  }
  return out;
}
/* 그 칸을 건드리면 사라지는 캐슬링 권리 */
const LOSE = { 60: 3, 63: 1, 56: 2, 4: 12, 7: 4, 0: 8 };
/** 판에 수를 둔다. 되돌릴 것을 돌려준다: [[칸, 앞의 값]…], 그리고 새 rights 와 ep */
export function apply(b, m, rights, ep) {
  const from = (m >> 6) & 63, to = m & 63, pro = m >> 12, v = b[from], s = v > 0 ? 1 : -1, was = [[from, v], [to, b[to]]];
  const set = (i, x) => { b[i] = x; };
  let cap = b[to];
  if (v === s * P && to === ep && !cap) { const j = to + 8 * s; was.push([j, b[j]]); cap = b[j]; set(j, 0); }
  if (v === s * K && Math.abs(to - from) === 2) { const [a, z] = to > from ? [to + 1, to - 1] : [to - 2, to + 1]; was.push([a, b[a]], [z, 0]); set(z, b[a]); set(a, 0); }
  set(to, pro ? s * pro : v); set(from, 0);
  return { was, cap, rights: rights & ~(LOSE[from] || 0) & ~(LOSE[to] || 0), ep: v === s * P && Math.abs(to - from) === 16 ? (from + to) >> 1 : -1 };
}
export const undo = (b, was) => { for (let k = was.length - 1; k >= 0; k--) b[was[k][0]] = was[k][1]; };
export const king = (b, s) => b.indexOf(s * K);
export const inCheck = (st, s = st.turn) => attacked(st.b, king(st.b, s), -s);
export function moves(st) {
  const s = st.turn;
  return pseudo(st.b, s, st.rights, st.ep, []).filter((m) => { const { was } = apply(st.b, m, 0, st.ep), ok = !attacked(st.b, king(st.b, s), -s); undo(st.b, was); return ok; });
}
export const targets = (st, i) => [...new Set(moves(st).filter((m) => ((m >> 6) & 63) === i).map((m) => m & 63))];

const keyOf = (st) => `${st.b.join('')}${st.turn}${st.rights}${moves(st).some((m) => (m & 63) === st.ep && Math.abs(st.b[(m >> 6) & 63]) === P) ? st.ep : ''}`;
/** 어느 쪽도 이길 수 없는 말만 남았는가 */
function bare(b) {
  const left = [];
  for (let i = 0; i < 64; i++) { const v = Math.abs(b[i]); if (v && v !== K) left.push([v, (row(i) + col(i)) & 1]); }
  return !left.length || (left.length === 1 && (left[0][0] === N || left[0][0] === B)) || (left.every((x) => x[0] === B) && left.every((x) => x[1] === left[0][1]));
}
export function newGame() {
  const back = [R, N, B, Q, K, B, N, R], b = Array(64).fill(0);
  for (let c = 0; c < 8; c++) { b[c] = -back[c]; b[8 + c] = -P; b[48 + c] = P; b[56 + c] = back[c]; }
  const st = { b, turn: 1, ply: 0, rights: 15, ep: -1, quiet: 0, seen: {}, result: null, last: null, log: [] };
  st.seen[keyOf(st)] = 1;
  return st;
}
export const clone = (st) => ({ ...st, b: st.b.slice(), seen: { ...st.seen }, log: st.log.slice() });
export function play(st, m) {
  const s = st.turn, from = (m >> 6) & 63, to = m & 63, k = Math.abs(st.b[from]);
  // 기보: 같은 말이 여럿 갈 수 있으면 줄이나 칸을 덧붙인다
  const rivals = moves(st).filter((x) => x !== m && (x & 63) === to && x >> 12 === m >> 12 && st.b[(x >> 6) & 63] === s * k).map((x) => (x >> 6) & 63);
  const r = apply(st.b, m, st.rights, st.ep);
  const dis = k === P ? (r.cap ? coord(from)[0] : '') : !rivals.length ? '' : rivals.every((x) => col(x) !== col(from)) ? coord(from)[0] : rivals.every((x) => row(x) !== row(from)) ? coord(from)[1] : coord(from);
  let san = k === K && Math.abs(to - from) === 2 ? (to > from ? 'O-O' : 'O-O-O') : `${k === P ? '' : ' NBRQK'[k - 1]}${dis}${r.cap ? 'x' : ''}${coord(to)}${m >> 12 ? `=${' NBRQK'[(m >> 12) - 1]}` : ''}`;
  st.rights = r.rights; st.ep = r.ep;
  st.turn = -s; st.ply++;
  st.quiet = k === P || r.cap ? 0 : st.quiet + 1;
  st.last = { from, to };
  const check = inCheck(st), none = !moves(st).length, key = keyOf(st);
  st.seen[key] = (st.seen[key] || 0) + 1;
  if (none && check) { st.result = { winner: s, how: L('체크메이트', 'チェックメイト') }; san += '#'; }
  else if (check) san += '+';
  if (!st.result) {
    const draw = none ? L('스테일메이트', 'ステイルメイト') : bare(st.b) ? L('이길 수 있는 말이 없다', '勝てる駒がない') : st.quiet >= 100 ? L('50수 동안 잡거나 폰을 움직이지 않았다', '50手のあいだ、取りもポーンの動きもなかった') : st.seen[key] >= 3 ? L('같은 모양이 세 번 나왔다', '同じ局面が三回現れた') : '';
    if (draw) st.result = { winner: 0, how: draw };
  }
  st.log.push({ s, san });
  return st;
}
