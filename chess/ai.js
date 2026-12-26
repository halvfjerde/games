/* 체스 — CPU: 잡는 수를 끝까지 보는 알파베타. 말의 값에 자리, 폰의 짜임, 왕의 안전을 더해 셈한다 */
import { P, N, B, R, Q, K, LINE, SLANT, attacked, pseudo, apply, undo, moves as legal } from './engine.js';
import { search, keys, strength, WIN } from '../search.js';

const VALUE = [0, 100, 320, 335, 500, 950, 0], PHASE = [0, 0, 1, 1, 2, 4, 0];
/* 자리의 값 (백이 아래에서 본 것). 왕은 첫머리와 끝판이 다르다 */
const mid = (c) => 3.5 - Math.abs(c - 3.5);
const spot = (f) => Array.from({ length: 64 }, (_, i) => Math.round(f(7 - (i >> 3), i & 7)));   // f(제 쪽에서 몇째 줄 0–7, 칸)
const SPOT = [null,
  spot((r, c) => (r === 0 || r === 7 ? 0 : (r - 1) * (r - 1) * 2.2 + (mid(c) >= 2 ? (r - 1) * 5 : 0) + (mid(c) === 3 && r >= 3 ? 14 : 0) - (mid(c) === 3 && r === 1 ? 14 : 0))),
  spot((r, c) => mid(c) * 9 + mid(r) * 8 - 34 + (r === 5 ? 8 : 0)),
  spot((r, c) => mid(c) * 5 + mid(r) * 5 - 14 - (r === 0 ? 10 : 0)),
  spot((r, c) => (r === 6 ? 16 : 0) + (r === 0 ? mid(c) * 3 : 0)),
  spot((r, c) => mid(c) * 2 + mid(r) * 2 - 4 - (r === 0 ? 2 : 0)),
  spot((r, c) => (r === 0 ? (c === 6 || c === 2 ? 34 : c === 7 || c === 1 ? 22 : c === 4 ? 0 : -6) : -18 * r))];
const LATE = spot((r, c) => mid(c) * 11 + mid(r) * 11 - 30);
const rnd = keys(), Z = Array.from({ length: 13 }, () => Array.from({ length: 64 }, () => [rnd(), rnd()])), ZT = [rnd(), rnd()], ZR = Array.from({ length: 16 }, () => [rnd(), rnd()]), ZE = Array.from({ length: 65 }, () => [rnd(), rnd()]);
let b, turn, h1, h2, rights, ep, kings, stack, quiet;

const hash = (i, v) => { const z = Z[v + 6][i]; h1 ^= z[0]; h2 ^= z[1]; };
const key = () => { let a = h1 ^ ZR[rights][0] ^ ZE[ep + 1][0], c = h2 ^ ZR[rights][1] ^ ZE[ep + 1][1]; if (turn < 0) { a ^= ZT[0]; c ^= ZT[1]; } return [a, c]; };
const g = {
  quiet: true,
  moves(noisy) {
    const all = pseudo(b, turn, rights, ep, [], noisy);
    if (noisy) return all;
    return all.filter((m) => { const { was } = apply(b, m, 0, ep), v = b[m & 63], ok = !attacked(b, v === turn * K ? m & 63 : kings[turn > 0 ? 0 : 1], -turn); undo(b, was); return ok; });
  },
  make(m) {
    const [a, c] = key(), r = apply(b, m, rights, ep);
    stack.push({ was: r.was, now: r.was.map(([i]) => b[i]), rights, ep, k0: kings[0], k1: kings[1], quiet, a, c });
    for (const [i, v] of r.was) { if (v) hash(i, v); if (b[i]) hash(i, b[i]); }
    if (Math.abs(b[m & 63]) === K) kings[turn > 0 ? 0 : 1] = m & 63;
    if (Math.abs(r.cap) === K) kings[turn > 0 ? 1 : 0] = -1;
    quiet = r.cap || Math.abs(b[m & 63]) === P ? 0 : quiet + 1;
    rights = r.rights; ep = r.ep; turn = -turn;
  },
  unmake() {
    const s = stack.pop();
    s.was.forEach(([i, v], k) => { if (s.now[k]) hash(i, s.now[k]); if (v) hash(i, v); });
    undo(b, s.was);
    ({ rights, ep, quiet } = s); kings[0] = s.k0; kings[1] = s.k1; turn = -turn;
  },
  over(ply) {
    if (kings[turn > 0 ? 0 : 1] < 0) return ply - WIN;
    if (kings[turn > 0 ? 1 : 0] < 0) return WIN - ply;
    if (quiet >= 100) return 0;
    if (quiet >= 4) { const [a, c] = key(); for (let k = stack.length - 4; k >= 0 && k >= stack.length - quiet; k -= 2) if (stack[k].a === a && stack[k].c === c) return 0; }
    return null;
  },
  none: (ply) => (attacked(b, kings[turn > 0 ? 0 : 1], -turn) ? ply - WIN : 0),
  eval() {
    let v = 0, late = 0, phase = 0;
    const file = [new Int8Array(10), new Int8Array(10)], pair = [0, 0];
    for (let i = 0; i < 64; i++) if (b[i] === P) file[0][(i & 7) + 1]++; else if (b[i] === -P) file[1][(i & 7) + 1]++;
    for (let i = 0; i < 64; i++) {
      const x = b[i];
      if (!x) continue;
      const s = x > 0 ? 1 : -1, k = x * s, at = s > 0 ? i : i ^ 56, c = (i & 7) + 1, me = s > 0 ? 0 : 1;
      phase += PHASE[k];
      let w = VALUE[k];
      if (k === K) { v += s * SPOT[K][at]; late += s * LATE[at]; let guard = 0; for (const j of [i - 7 * s, i - 8 * s, i - 9 * s]) if (b[j] === s * P) guard++; v += s * guard * 9; continue; }
      w += SPOT[k][at];
      if (k === P) {
        if (file[me][c] > 1) w -= 12;
        if (!file[me][c - 1] && !file[me][c + 1]) w -= 12;
        if (!file[1 - me][c - 1] && !file[1 - me][c] && !file[1 - me][c + 1]) w += [0, 5, 8, 16, 34, 62, 100, 0][7 - (at >> 3)];
      } else if (k === B || k === Q) { let n = 0; for (const r of SLANT[i]) for (const j of r) { n++; if (b[j]) break; } w += k === B ? n * 4 : n; if (k === B && ++pair[me] === 2) w += 30; }
      else if (k === R) { let n = 0; for (const r of LINE[i]) for (const j of r) { n++; if (b[j]) break; } w += n * 2; if (!file[me][c]) w += file[1 - me][c] ? 10 : 20; }
      v += s * w; late += s * w;
    }
    const t = Math.min(24, phase) / 24;
    return ((v * t + late * (1 - t)) * turn | 0) + 8;
  },
  key,
  rank(m) { const v = Math.abs(b[m & 63]), k = Math.abs(b[(m >> 6) & 63]); return (v === K ? 900 : v ? 40 + v * 8 - k : 0) + (m >> 12 === Q ? 70 : 0); },
  check: () => attacked(b, kings[turn > 0 ? 0 : 1], -turn),
};

export function choose(st, { ms = 900, level = 2 } = {}) {
  b = new Int8Array(st.b); h1 = h2 = 0; stack = []; ({ turn, rights, ep, quiet } = st);
  for (let i = 0; i < 64; i++) if (b[i]) hash(i, b[i]);
  kings = [b.indexOf(K), b.indexOf(-K)];
  const r = search(g, st.ply < 6 && level > 0 ? { ms, depth: 3, noise: 36 } : strength(level, ms * 1.4, [1, 2], [260, 80]));
  const ok = legal(st);
  return ok.includes(r.move) ? r : { ...r, move: ok[0] };
}
