/*
 * 진 — 판면: 자리에 앉아서 본 판의 가운데. 흑이 아래.
 * 진형은 engine.js 로 셈하므로 돌 위의 글자는 규칙 그대로다. 고른 돌(曲)이 대각선의 孤 를 잡을 수 있는 장면.
 */
import { CELLS, SIZE, at, formOf, targetsOf } from './engine.js';
import { stoneSVG, R } from './stones.js';

const C = 56, TOP = 28, ROWS = 5, ROW0 = 2;   // 판의 3–7째 줄만 보인다
const K = C / 40;
const xy = (i) => [320 + ((i % SIZE) - 4) * C, TOP + (((i / SIZE) | 0) - ROW0) * C];

const SCENE = [
  [0, 3, -1], [0, 4, -1], [0, 5, -2], [1, 4, -1], [1, 2, -1],
  [4, 2, 1], [4, 3, 1], [4, 4, 1], [4, 5, 1], [3, 5, 1], [3, 7, 1],
];

export function drawPlate(el) {
  const B = new Int8Array(CELLS);
  for (const [r, c, v] of SCENE) B[at(r + ROW0, c)] = v;
  const me = at(ROW0 + 4, 5), prey = at(ROW0 + 1, 2);
  let s = '<svg viewBox="0 0 640 280" preserveAspectRatio="xMidYMid slice" aria-hidden="true">';
  for (let c = 0; c < SIZE; c++) { const x = 320 + (c - 4) * C; s += `<path class="${c % 8 ? 'line' : 'edge'}" d="M${x} -40V320"/>`; }
  for (let r = 0; r < ROWS; r++) s += `<path class="line" d="M96 ${TOP + r * C}H544"/>`;
  const stone = (i) => { const [x, y] = xy(i); return `<g transform="translate(${x} ${y}) scale(${K})">${stoneSVG(B[i], formOf(B, i))}</g>`; };
  for (let i = 0; i < CELLS; i++) if (B[i] && i !== me) s += stone(i);
  for (const j of targetsOf(B, me)) {
    const [x, y] = xy(j);
    s += j === prey ? `<circle class="take" cx="${x}" cy="${y}" r="${(R + 3.4) * K}"/>` : `<circle class="to" cx="${x}" cy="${y}" r="7"/>`;
  }
  const [mx, my] = xy(me), [px, py] = xy(prey);
  s += `<g class="mover" style="--dx:${px - mx}px; --dy:${py - my}px"><circle class="sel" cx="${mx}" cy="${my}" r="${(R + 3.4) * K}"/>${stone(me)}</g>`;
  el.innerHTML = s + '</svg>';
}

/** 고르기의 그림: 흑, 백, 둘 다 */
export function sideIcon(mode) {
  const one = (v, x) => `<g transform="translate(${x} 20)">${stoneSVG(v, 0, { label: false })}</g>`;
  return mode === '2'
    ? `<svg viewBox="0 0 64 40" aria-hidden="true">${one(-1, 44)}${one(1, 20)}</svg>`
    : `<svg viewBox="0 0 40 40" aria-hidden="true">${one(mode === 'b' ? 1 : -1, 20)}</svg>`;
}
