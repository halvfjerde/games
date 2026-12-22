/*
 * 진 (陣, Цинит) — 규칙 엔진
 * 기준: 쩌모위키 「게임:진」. 화면과 떨어진 순수 함수 모음 (CPU 도 같은 표를 쓴다).
 *
 * 판: 9×9 점, i = r * 9 + c. r = 0 이 위(백의 첫째 줄), r = 8 이 아래(흑의 첫째 줄).
 * 점의 값: 0 빈 점, ±1 돌, ±2 왕. 부호가 편이다: 흑 +1, 백 −1.
 * 수: { t: 'move', from, to } (행) | { t: 'drop', to } (착)
 */

export const SIZE = 9, CELLS = 81;
export const BLACK = 1, WHITE = -1;
export const RESERVE = 12;       // 처음 지석
export const QUIET_LIMIT = 40;   // 잡는 수도 착도 없이 이 수만큼 이어지면 판정

/* 진형: 0 고 1 대 2 직 3 곡 4 정 5 폐, 왕은 6 */
export const FORM = ['고', '대', '직', '곡', '정', '폐', '왕'];
export const FORM_HANJA = ['孤', '對', '直', '曲', '丁', '閉', '王'];
export const KING_FORM = 6;

export const rowOf = (i) => (i / SIZE) | 0;
export const colOf = (i) => i % SIZE;
export const at = (r, c) => r * SIZE + c;
export const side = (v) => (v > 0 ? BLACK : v < 0 ? WHITE : 0);
export const sideIdx = (s) => (s === BLACK ? 0 : 1);
/** s 의 상대 쪽 첫째 줄 (입성할 줄) */
export const goalRow = (s) => (s === BLACK ? 0 : SIZE - 1);
/** 기보 좌표: 열 a–i (왼쪽부터), 줄 1–9 (흑의 첫째 줄이 1) */
export const coord = (i) => 'abcdefghi'[colOf(i)] + (SIZE - rowOf(i));

/* ── 미리 만든 표 ─────────────────────────────────────────────────── */

const inside = (r, c) => r >= 0 && r < SIZE && c >= 0 && c < SIZE;
const DIRS8 = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1]];   // 앞 넷이 가로세로
const KNIGHT_D = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];

/** ORTH[i] = [위, 아래, 왼쪽, 오른쪽] (판 밖은 −1) */
export const ORTH = [];
export const STEP8 = [];
export const KNIGHT = [];
/** RAY[d][i]: i 에서 d 방향으로 판 끝까지의 점들 (d 0–3 가로세로, 4–7 대각선) */
export const RAY = DIRS8.map(() => []);
for (let i = 0; i < CELLS; i++) {
  const r = rowOf(i), c = colOf(i);
  ORTH[i] = DIRS8.slice(0, 4).map(([dr, dc]) => (inside(r + dr, c + dc) ? at(r + dr, c + dc) : -1));
  STEP8[i] = DIRS8.filter(([dr, dc]) => inside(r + dr, c + dc)).map(([dr, dc]) => at(r + dr, c + dc));
  KNIGHT[i] = KNIGHT_D.filter(([dr, dc]) => inside(r + dr, c + dc)).map(([dr, dc]) => at(r + dr, c + dc));
  DIRS8.forEach(([dr, dc], d) => {
    const ray = [];
    for (let k = 1; inside(r + dr * k, c + dc * k); k++) ray.push(at(r + dr * k, c + dc * k));
    RAY[d][i] = ray;
  });
}

/* ── 진형과 행마 ──────────────────────────────────────────────────── */

/**
 * i 에 놓인 것의 진형. 상하좌우에 붙은 같은 편(왕 포함)의 수와 모양으로 정한다. 왕은 진형과 관계없이 6.
 */
export function formOf(B, i) {
  const v = B[i];
  if (v === 2 || v === -2) return KING_FORM;
  const o = ORTH[i];
  const up = o[0] >= 0 && B[o[0]] * v > 0;
  const dn = o[1] >= 0 && B[o[1]] * v > 0;
  const lf = o[2] >= 0 && B[o[2]] * v > 0;
  const rt = o[3] >= 0 && B[o[3]] * v > 0;
  const n = up + dn + lf + rt;
  if (n === 2) return (up && dn) || (lf && rt) ? 2 : 3;
  return n === 0 ? 0 : n === 1 ? 1 : n === 3 ? 4 : 5;
}

/** i 의 것이 갈 수 있는 점들 (같은 편이 있는 점은 빼고, 상대가 있는 점은 잡는 수로 넣는다) */
export function targetsOf(B, i, out = []) {
  const v = B[i];
  const f = formOf(B, i);
  if (f === 0 || f === KING_FORM) {
    for (const j of STEP8[i]) if (B[j] * v <= 0) out.push(j);
  } else if (f === 1) {
    for (const j of KNIGHT[i]) if (B[j] * v <= 0) out.push(j);   // 다른 돌을 뛰어넘는다
  } else if (f !== 5) {
    const d0 = f === 3 ? 4 : 0, d1 = f === 2 ? 4 : 8;           // 직 0–3, 곡 4–7, 정 0–7
    for (let d = d0; d < d1; d++) {
      for (const j of RAY[d][i]) {
        const w = B[j];
        if (w === 0) { out.push(j); continue; }
        if (w * v < 0) out.push(j);
        break;                                                  // 뛰어넘지 못한다
      }
    }
  }
  return out;
}

/** i 의 것이 sq 로 갈 수 있는가 (sq 에는 상대가 있다고 본다) */
export function reaches(B, i, sq) {
  const f = formOf(B, i);
  const dr = rowOf(sq) - rowOf(i), dc = colOf(sq) - colOf(i);
  const ar = Math.abs(dr), ac = Math.abs(dc);
  if (f === 0 || f === KING_FORM) return ar <= 1 && ac <= 1 && (ar || ac);
  if (f === 1) return (ar === 1 && ac === 2) || (ar === 2 && ac === 1);
  if (f === 5) return false;
  const straight = (ar === 0) !== (ac === 0);
  const diag = ar === ac && ar > 0;
  if (!((straight && f !== 3) || (diag && f !== 2))) return false;
  const sr = Math.sign(dr), sc = Math.sign(dc);
  for (let k = 1, n = Math.max(ar, ac); k < n; k++) if (B[i + (sr * SIZE + sc) * k] !== 0) return false;
  return true;
}

/** s 편의 것 가운데 sq 로 갈 수 있는 것들 */
export function attackers(B, sq, s) {
  const out = [];
  for (let i = 0; i < CELLS; i++) if (B[i] * s > 0 && i !== sq && reaches(B, i, sq)) out.push(i);
  return out;
}

/** 착할 수 있는 점: 자기 왕이나 돌의 상하좌우에 있는 빈 점 */
export function dropPoints(B, s, out = []) {
  for (let i = 0; i < CELLS; i++) {
    if (B[i] !== 0) continue;
    const o = ORTH[i];
    if ((o[0] >= 0 && B[o[0]] * s > 0) || (o[1] >= 0 && B[o[1]] * s > 0)
      || (o[2] >= 0 && B[o[2]] * s > 0) || (o[3] >= 0 && B[o[3]] * s > 0)) out.push(i);
  }
  return out;
}

/* ── 한 판 ────────────────────────────────────────────────────────── */

export function newGame() {
  const B = new Int8Array(CELLS);
  // 왕은 자기 쪽 첫째 줄 한가운데, 돌은 셋째 줄의 왼쪽에서 3·5·7번째 점
  B[at(0, 4)] = -2;
  B[at(SIZE - 1, 4)] = 2;
  for (const c of [2, 4, 6]) { B[at(2, c)] = -1; B[at(SIZE - 3, c)] = 1; }
  return {
    board: B,
    reserve: [RESERVE, RESERVE],   // [흑, 백]
    turn: BLACK,                   // 흑이 먼저
    quiet: 0,                      // 잡는 수도 착도 없이 이어진 수
    ply: 0,
    pending: 0,                    // 방금 왕이 입성한 편 (다음 상대 차례에 잡히지 않으면 승리)
    result: null,                  // { winner, how: '포왕'|'입성'|'판정'|'봉쇄', counts? }
    last: null,
    log: [],
  };
}

export function legalMoves(st, s = st.turn) {
  const B = st.board;
  const out = [];
  const tg = [];
  for (let i = 0; i < CELLS; i++) {
    if (B[i] * s <= 0) continue;
    tg.length = 0;
    targetsOf(B, i, tg);
    for (const j of tg) out.push({ t: 'move', from: i, to: j });
  }
  if (st.reserve[sideIdx(s)] > 0) for (const j of dropPoints(B, s)) out.push({ t: 'drop', to: j });
  return out;
}

/** 판정에 쓰는 수: 판 위의 돌(왕 제외)과 지석 */
export function count(st, s) {
  let n = st.reserve[sideIdx(s)];
  for (let i = 0; i < CELLS; i++) if (st.board[i] === s) n++;
  return n;
}

export const sameMove = (a, b) => a.t === b.t && a.to === b.to && (a.t === 'drop' || a.from === b.from);

/**
 * 수를 둔다 (st 를 바꾼다). 돌려줌: 기록 한 줄 { s, t, from, to, form, king, cap }.
 * 승패가 정해지면 st.result 를 채운다.
 */
export function play(st, mv) {
  if (st.result) throw new Error('game over');
  const B = st.board;
  const s = st.turn;
  if (!legalMoves(st).some((m) => sameMove(m, mv))) throw new Error('illegal move');
  const rec = { s, t: mv.t, to: mv.to, ply: st.ply + 1 };
  let cap = 0;
  if (mv.t === 'move') {
    rec.from = mv.from;
    rec.form = formOf(B, mv.from);     // 움직이기 직전의 진형
    rec.king = rec.form === KING_FORM;
    cap = B[mv.to];
    B[mv.to] = B[mv.from];
    B[mv.from] = 0;
  } else {
    B[mv.to] = s;
    st.reserve[sideIdx(s)]--;
  }
  rec.cap = cap;
  st.ply++;
  st.last = { ...mv, s };
  st.log.push(rec);

  // 1. 포왕: 상대의 왕을 잡으면 곧바로 승리
  if (cap === -2 * s) { st.result = { winner: s, how: '포왕' }; return rec; }
  // 2. 입성: 상대 왕이 바로 앞 수에 입성했고, 이번 차례에 잡지 못했다
  if (st.pending === -s) { st.result = { winner: -s, how: '입성' }; return rec; }
  // 이번 수로 자기 왕이 상대 쪽 첫째 줄에 들어갔는가
  st.pending = rec.king && rowOf(mv.to) === goalRow(s) ? s : 0;
  // 3. 판정: 잡는 수도 착도 없이 양쪽 합쳐 40수 (입성과 겹치면 위의 입성이 먼저)
  st.quiet = cap !== 0 || mv.t === 'drop' ? 0 : st.quiet + 1;
  st.turn = -s;
  if (st.quiet >= QUIET_LIMIT) {
    const b = count(st, BLACK), w = count(st, WHITE);
    st.result = { winner: b > w ? BLACK : WHITE, how: '판정', counts: [b, w] };
    return rec;
  }
  // 4. 봉쇄: 자기 차례에 둘 수 있는 수가 없으면 패배
  if (!legalMoves(st).length) st.result = { winner: s, how: '봉쇄' };
  return rec;
}

/** 시험·CPU 용 깊은 복사 */
export function clone(st) {
  return { ...st, board: st.board.slice(), reserve: st.reserve.slice(), log: st.log.slice(), last: st.last && { ...st.last }, result: st.result && { ...st.result } };
}
