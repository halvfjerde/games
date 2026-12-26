/*
 * 장기 — 규칙
 *   아홉 줄 열 줄. 초(1)가 아래, 한(−1)이 위. 초가 먼저 둔다.
 *   왕과 사는 궁 안에서 선을 따라 한 칸. 졸·병은 앞이나 옆으로 한 칸. 차는 곧게 끝까지. 포는 포가 아닌 것 하나를 넘어서.
 *   마는 곧게 한 칸 가서 대각선으로 한 칸, 상은 대각선으로 두 칸. 가는 길이 막히면 못 간다.
 *   차·포·졸은 궁 안의 대각선으로도 다닌다. 포는 포를 넘지도 잡지도 못한다.
 *   한 수 쉴 수 있다 (장군이면 못 쉰다). 외통이면 진다.
 *   두 왕이 마주 보면 빅장. 바로 다음 수에 풀지 않으면 점수로 가린다. 점수: 차 13 포 7 마 5 상 3 사 3 졸 2, 나중에 두는 한에 덤 1.5.
 */
import '../lang.js';
export const W = 9, H = 10, CELLS = 90, PASS = 8100;
export const JOL = 1, SA = 2, SANG = 3, MA = 4, PO = 5, CHA = 6, WANG = 7;
export const POINT = [0, 2, 3, 3, 5, 7, 13, 0];
export const NAME = { 1: ['', '졸', '사', '상', '마', '포', '차', '왕'], '-1': ['', '병', '사', '상', '마', '포', '차', '왕'] };
export const HANJA = { 1: ['', '卒', '士', '象', '馬', '包', '車', '楚'], '-1': ['', '兵', '士', '象', '馬', '包', '車', '漢'] };
export const DEUM = 1.5, QUIET = 100;
export const FORMS = L(['마상마상', '상마상마', '마상상마', '상마마상'], ['馬象馬象', '象馬象馬', '馬象象馬', '象馬馬象']);
const FORM = [[MA, SANG, MA, SANG], [SANG, MA, SANG, MA], [MA, SANG, SANG, MA], [SANG, MA, MA, SANG]];

const row = (i) => (i / 9) | 0, col = (i) => i % 9;
const on = (r, c) => r >= 0 && r < H && c >= 0 && c < W;
const ORTH = [[-1, 0], [1, 0], [0, -1], [0, 1]], DIAG = [[-1, -1], [-1, 1], [1, -1], [1, 1]];

/* 미리 셈해 둔 길 */
const RAY = [], STEP = { 1: [], '-1': [] }, JSTEP = { 1: [], '-1': [] }, HOP = [], LEAP = [], GUNG = [];
const RHOP = [], RLEAP = [], RJOL = { 1: [], '-1': [] };
const inPalace = (r, c, s) => c >= 3 && c <= 5 && (s > 0 ? r >= 7 : r <= 2);
for (let i = 0; i < CELLS; i++) {
  const r = row(i), c = col(i);
  RAY.push(ORTH.map(([dr, dc]) => { const o = []; for (let y = r + dr, x = c + dc; on(y, x); y += dr, x += dc) o.push(y * 9 + x); return o; }).filter((x) => x.length));
  // 궁의 대각선: 한가운데와 네 모서리만
  const s = inPalace(r, c, 1) ? 1 : inPalace(r, c, -1) ? -1 : 0, mid = s > 0 ? 76 : 13;   // (8,4), (1,4)
  GUNG.push(!s ? null : i === mid ? { mid, lines: DIAG.map(([dr, dc]) => [i + dr * 9 + dc]) }
    : r !== row(mid) && c !== 4 ? { mid, lines: [[mid, 2 * mid - i]] } : null);
  // 마·상
  HOP.push([]); LEAP.push([]);
  for (const [dr, dc] of ORTH) {
    if (!on(r + dr, c + dc)) continue;
    const leg = (r + dr) * 9 + c + dc;
    for (const k of [-1, 1]) {
      const y = dr || k, x = dc || k;   // 앞으로 뻗은 대각선
      if (on(r + dr + y, c + dc + x)) HOP[i].push([leg, (r + dr + y) * 9 + c + dc + x]);
      if (on(r + dr + 2 * y, c + dc + 2 * x)) LEAP[i].push([leg, (r + dr + y) * 9 + c + dc + x, (r + dr + 2 * y) * 9 + c + dc + 2 * x]);
    }
  }
}
for (let i = 0; i < CELLS; i++) for (const s of [1, -1]) {
  const r = row(i), c = col(i), g = GUNG[i], f = -s;   // 초는 위로
  // 왕·사
  const st = [];
  if (inPalace(r, c, s)) {
    for (const [dr, dc] of ORTH) if (inPalace(r + dr, c + dc, s)) st.push((r + dr) * 9 + c + dc);
    if (g) for (const l of g.lines) st.push(l[0]);
  }
  STEP[s].push(st);
  // 졸·병
  const js = [];
  if (on(r + f, c)) js.push(i + f * 9);
  if (c) js.push(i - 1);
  if (c < 8) js.push(i + 1);
  if (g) for (const l of g.lines) if (row(l[0]) - r === f) js.push(l[0]);
  JSTEP[s].push(js);
}
for (let i = 0; i < CELLS; i++) { RHOP.push([]); RLEAP.push([]); RJOL[1].push([]); RJOL[-1].push([]); }
for (let i = 0; i < CELLS; i++) {
  for (const [leg, to] of HOP[i]) RHOP[to].push([leg, i]);
  for (const [a, m, to] of LEAP[i]) RLEAP[to].push([a, m, i]);
  for (const s of [1, -1]) for (const to of JSTEP[s][i]) RJOL[s][to].push(i);
}

/** i 에 놓인 것이 갈 수 있는 곳을 out 에 더한다 (장군은 따지지 않는다) */
export function reach(b, i, out = []) {
  const v = b[i], s = v > 0 ? 1 : -1, k = v * s;
  const free = (j) => b[j] * s <= 0;
  if (k === JOL) { for (const j of JSTEP[s][i]) if (free(j)) out.push(j); }
  else if (k === SA || k === WANG) { for (const j of STEP[s][i]) if (free(j)) out.push(j); }
  else if (k === MA) { for (const [leg, j] of HOP[i]) if (!b[leg] && free(j)) out.push(j); }
  else if (k === SANG) { for (const [leg, m, j] of LEAP[i]) if (!b[leg] && !b[m] && free(j)) out.push(j); }
  else if (k === CHA) {
    for (const r of RAY[i]) for (const j of r) { if (!b[j]) out.push(j); else { if (free(j)) out.push(j); break; } }
    if (GUNG[i]) for (const l of GUNG[i].lines) for (const j of l) { if (!b[j]) out.push(j); else { if (free(j)) out.push(j); break; } }
  } else if (k === PO) {
    const jump = (l) => {
      let n = 0;
      while (n < l.length && !b[l[n]]) n++;
      if (n >= l.length || Math.abs(b[l[n]]) === PO) return;
      for (n++; n < l.length; n++) { const j = l[n]; if (!b[j]) out.push(j); else { if (free(j) && Math.abs(b[j]) !== PO) out.push(j); break; } }
    };
    for (const r of RAY[i]) jump(r);
    if (GUNG[i]) for (const l of GUNG[i].lines) jump(l);
  }
  return out;
}

/** k 를 by 가 잡을 수 있는가 */
export function attacked(b, k, by) {
  for (const r of RAY[k]) {
    let n = 0;
    while (n < r.length && !b[r[n]]) n++;
    if (n >= r.length) continue;
    const v = b[r[n]];
    if (v === by * CHA) return true;
    if (Math.abs(v) === PO || Math.abs(b[k]) === PO) continue;
    n++;
    while (n < r.length && !b[r[n]]) n++;
    if (n < r.length && b[r[n]] === by * PO) return true;
  }
  if (GUNG[k]) for (const l of GUNG[k].lines) {
    if (b[l[0]] === by * CHA) return true;
    if (l.length > 1) { if (!b[l[0]] && b[l[1]] === by * CHA) return true; if (b[l[0]] && Math.abs(b[l[0]]) !== PO && b[l[1]] === by * PO) return true; }
  }
  for (const j of RJOL[by][k]) if (b[j] === by * JOL) return true;
  for (const [leg, h] of RHOP[k]) if (b[h] === by * MA && !b[leg]) return true;
  for (const [a, m, h] of RLEAP[k]) if (b[h] === by * SANG && !b[a] && !b[m]) return true;
  return false;
}
export const king = (b, s) => { for (let r = s > 0 ? 7 : 0, e = r + 3; r < e; r++) for (let c = 3; c < 6; c++) if (b[r * 9 + c] === s * WANG) return r * 9 + c; return -1; };
export const inCheck = (b, s) => attacked(b, king(b, s), -s);
/** 두 왕이 마주 보는가 */
export function facing(b) {
  const a = king(b, 1), z = king(b, -1);
  if (a < 0 || z < 0 || a % 9 !== z % 9) return false;
  for (let i = z + 9; i < a; i += 9) if (b[i]) return false;
  return true;
}
/** 점수 (한은 덤까지) */
export const points = (b, s) => { let n = s < 0 ? DEUM : 0; for (let i = 0; i < CELLS; i++) if (b[i] * s > 0) n += POINT[b[i] * s]; return n; };

const safe = (b, m, s) => {
  const from = (m / 90) | 0, to = m % 90, cap = b[to];
  b[to] = b[from]; b[from] = 0;
  const ok = !inCheck(b, s);
  b[from] = b[to]; b[to] = cap;
  return ok;
};
export const targets = (st, i) => reach(st.b, i).filter((j) => safe(st.b, i * 90 + j, st.turn));
export function moves(st) {
  const out = [];
  for (let i = 0; i < CELLS; i++) if (st.b[i] * st.turn > 0) for (const j of targets(st, i)) out.push(i * 90 + j);
  if (!inCheck(st.b, st.turn)) out.push(PASS);
  return out;
}

/** forms: [초의 상차림, 한의 상차림] (FORMS 의 번호). 왼쪽부터 본 차례 */
export function newGame(forms = [0, 0]) {
  const b = new Int8Array(CELLS);
  for (const s of [1, -1]) {
    const at = (r, c, k) => { b[s > 0 ? r * 9 + c : (9 - r) * 9 + 8 - c] = s * k; };
    at(9, 0, CHA); at(9, 8, CHA); at(9, 3, SA); at(9, 5, SA); at(8, 4, WANG); at(7, 1, PO); at(7, 7, PO);
    for (const c of [0, 2, 4, 6, 8]) at(6, c, JOL);
    FORM[forms[s > 0 ? 0 : 1]].forEach((k, n) => at(9, [1, 2, 6, 7][n], k));
  }
  return { b, turn: 1, ply: 0, quiet: 0, bik: false, rested: false, last: null, result: null, log: [], seen: {} };
}
export const clone = (st) => ({ ...st, b: st.b.slice(), log: st.log.slice(), seen: { ...st.seen } });

export function play(st, m) {
  const s = st.turn, b = st.b;
  const rest = m === PASS, from = (m / 90) | 0, to = m % 90;
  const cap = rest ? 0 : b[to];
  if (!rest) { b[to] = b[from]; b[from] = 0; }
  st.log.push(rest ? { s, rest } : { s, k: Math.abs(b[to]), from, to, cap: Math.abs(cap) });
  st.last = rest ? null : { from, to };
  st.ply++;
  st.quiet = cap ? 0 : st.quiet + 1;
  st.turn = -s;
  const face = facing(b), check = inCheck(b, -s);
  if (check) st.log[st.log.length - 1].check = true;
  const judge = (how) => { const d = points(b, 1) - points(b, -1); st.result = { winner: Math.sign(d), how, judged: true }; };
  if (check && moves(st).length === 0) st.result = { winner: s, how: L('외통', '詰み') };
  else if (st.bik && face) judge(L('빅장', 'ビクチャン'));
  else if (rest && st.rested) judge(L('둘 다 쉬었다', '二人とも休んだ'));
  else {
    const key = `${b.join('')}${st.turn}`;
    st.seen[key] = (st.seen[key] || 0) + 1;
    if (st.seen[key] >= 3) judge(L('같은 모양이 세 번 나왔다', '同じ局面が三回現れた'));
    else if (st.quiet >= QUIET) judge(L(`${QUIET}수 동안 잡은 것이 없다`, `${QUIET}手のあいだ駒を取らなかった`));
  }
  st.bik = face;
  st.rested = rest;
}
/** 기보의 자리: 줄(위에서 1–9, 0) 다음에 칸(1–9) */
export const coord = (i) => `${(row(i) + 1) % 10}${col(i) + 1}`;
