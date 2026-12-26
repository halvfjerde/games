/*
 * 사천성 — 규칙. 같은 패 둘을 두 번까지 꺾은 선으로 이을 수 있으면 걷어 낸다. 선은 빈칸과 판의 바깥으로 지난다
 *   패: 0–8 만(萬), 9–17 통(筒), 18–26 삭(索), 27–33 東南西北白發中. 칸은 −1 이면 비었다
 *   판은 거꾸로, 걷어 낼 수 있는 두 자리에 같은 패를 놓아 가며 만든다. 그래서 반드시 풀리는 길이 있다
 */
export const KINDS = 34;
/** 바깥 한 겹을 두른 판에서 a 와 b 를 잇는 선의 꺾이는 점들. 없으면 null. 칸은 [줄, 칸] (바깥은 −1 과 끝) */
export function link(st, a, b) {
  const { w, h, b: g } = st, free = (r, c) => r < 0 || c < 0 || r >= h || c >= w || g[r * w + c] < 0;
  const inside = (r, c) => r >= -1 && c >= -1 && r <= h && c <= w;
  const [ar, ac] = [(a / w) | 0, a % w], [br, bc] = [(b / w) | 0, b % w];
  const clear = (r1, c1, r2, c2) => {   // 곧은 길. 양 끝은 보지 않는다
    if (r1 !== r2 && c1 !== c2) return false;
    const dr = Math.sign(r2 - r1), dc = Math.sign(c2 - c1);
    for (let r = r1 + dr, c = c1 + dc; r !== r2 || c !== c2; r += dr, c += dc) if (!free(r, c)) return false;
    return true;
  };
  if (clear(ar, ac, br, bc)) return [[ar, ac], [br, bc]];
  let best = null, far = 1e9;
  // 가로로 나갔다가 세로로, 또는 세로로 나갔다가 가로로. 가운데 선이 어디에 있는가만 다르다
  const spread = [[0, 1], [0, -1], [1, 0], [-1, 0]];
  for (const [dr, dc] of spread) {
    for (let r = ar + dr, c = ac + dc; inside(r, c) && free(r, c); r += dr, c += dc) {
      const [r2, c2] = dr ? [r, bc] : [br, c], end = r2 === br && c2 === bc;
      if (!end && !free(r2, c2)) continue;
      if (!clear(r, c, r2, c2) || !(end || clear(r2, c2, br, bc))) continue;
      const len = Math.abs(r - ar) + Math.abs(c - ac) + Math.abs(r2 - r) + Math.abs(c2 - c) + Math.abs(br - r2) + Math.abs(bc - c2);
      if (len < far) { far = len; best = end ? [[ar, ac], [r, c], [br, bc]] : [[ar, ac], [r, c], [r2, c2], [br, bc]]; }
    }
  }
  return best;
}
const shuffle = (a, rnd) => { for (let i = a.length - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
/** spots 에 pairs(같은 패 둘씩의 목록)를 놓는다. 다 놓으면 true */
function fill(st, spots, pairs, rnd) {
  // 자리를 모두 찬 것으로 두고, 이을 수 있는 두 자리를 걷어 내면서 그 자리에 패를 적는다
  const work = { ...st, b: st.b.slice() }, put = [];
  for (const i of spots) work.b[i] = 99;
  let left = spots.slice();
  for (const k of pairs) {
    let found = null;
    const order = shuffle(left.slice(), rnd);
    out: for (let x = 0; x < order.length; x++) for (let y = x + 1; y < order.length; y++) if (link(work, order[x], order[y])) { found = [order[x], order[y]]; break out; }
    if (!found) return false;
    for (const i of found) { put.push([i, k]); work.b[i] = -1; }
    left = left.filter((i) => !found.includes(i));
  }
  for (const [i, k] of put) st.b[i] = k;
  return true;
}
export function deal(w, h, rnd = Math.random) {
  const st = { w, h, b: Array(w * h).fill(-1), left: w * h, moves: 0 };
  const kinds = shuffle(Array.from({ length: KINDS }, (_, i) => i), rnd).slice(0, Math.ceil(w * h / 4));
  const pairs = shuffle([...kinds, ...kinds].slice(0, w * h / 2), rnd), all = st.b.map((_, i) => i);
  while (!fill(st, all, pairs, rnd)) shuffle(pairs, rnd);
  return st;
}
export const clone = (st) => ({ ...st, b: st.b.slice() });
export function take(st, a, b) {
  if (a === b || st.b[a] < 0 || st.b[a] !== st.b[b]) return null;
  const path = link(st, a, b);
  if (path) { st.b[a] = st.b[b] = -1; st.left -= 2; st.moves++; }
  return path;
}
/** 걷어 낼 수 있는 짝 하나 */
export function pair(st) {
  const by = {};
  st.b.forEach((k, i) => { if (k >= 0) (by[k] ||= []).push(i); });
  for (const l of Object.values(by)) for (let x = 0; x < l.length; x++) for (let y = x + 1; y < l.length; y++) if (link(st, l[x], l[y])) return [l[x], l[y]];
  return null;
}
/** 남은 패를 다시 섞는다 (자리는 그대로) */
export function mix(st, rnd = Math.random) {
  const spots = st.b.map((k, i) => (k < 0 ? -1 : i)).filter((i) => i >= 0), count = {};
  for (const i of spots) count[st.b[i]] = (count[st.b[i]] || 0) + 1;
  const pairs = Object.entries(count).flatMap(([k, n]) => Array(n / 2).fill(+k));
  for (let t = 0; t < 60; t++) if (fill(st, spots, shuffle(pairs, rnd), rnd)) return true;
  // 두 자리가 어떻게 해도 이어지지 않으면 자리까지 한데 모은다
  const near = shuffle(spots.slice(), rnd); st.b.fill(-1);
  const to = near.map((_, k) => k);
  return fill(st, to, pairs, rnd);
}
