/* 일로디스 — 패 그림. 게임 화면(ui.js)과 판면(plate.js)이 함께 쓴다 */
import { RED } from './engine.js';

/* 문양(새로 그린 것): 0 끝이 퍼진 십자, 1 돈 같은 원, 2 마름모. 그리고 뒷면 무늬 */
const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true">
  <symbol id="suit0" viewBox="0 0 10 10"><path fill="currentColor" d="M3.35.4h3.3L5.7 4.3 9.6 3.35v3.3L5.7 5.7l.95 3.9h-3.3l.95-3.9-3.9.95v-3.3l3.9.95z"/></symbol>
  <symbol id="suit1" viewBox="0 0 10 10"><circle cx="5" cy="5" r="4.5" fill="currentColor"/><circle cx="5" cy="5" r="2.55" fill="none" style="stroke: var(--card)" stroke-width=".75"/></symbol>
  <symbol id="suit2" viewBox="0 0 10 10"><path d="M5 .55 8.7 5 5 9.45 1.3 5z" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linejoin="miter"/><path d="M5 3.3 6.4 5 5 6.7 3.6 5z" fill="currentColor"/></symbol>
  <pattern id="backPat" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
    <rect width="5" height="5" style="fill: var(--card-back)"/><path d="M0 2.5h5M2.5 0v5" style="stroke: var(--card)" stroke-width=".45" opacity=".55"/><g style="fill: var(--card)" opacity=".8"><circle r=".7"/><circle cx="5" cy="5" r=".7"/><circle cx="5" r=".7"/><circle cy="5" r=".7"/></g>
  </pattern>
</svg>`;
/** 문양과 뒷무늬를 문서에 한 번 넣는다 */
export function addDefs() {
  if (!document.getElementById('suit0')) document.body.insertAdjacentHTML('beforeend', DEFS);
}

/* 앞면: 옛 서양 트럼프처럼 모서리에 수, 가운데에 문양을 수만큼 */
const PIPS = {
  1: [[25, 35, 17]],
  2: [[25, 18], [25, 52]],
  3: [[25, 17], [25, 35], [25, 53]],
  4: [[18, 18], [32, 18], [18, 52], [32, 52]],
  5: [[18, 18], [32, 18], [25, 35], [18, 52], [32, 52]],
  6: [[18, 18], [32, 18], [18, 35], [32, 35], [18, 52], [32, 52]],
  7: [[18, 17], [32, 17], [25, 26], [18, 35], [32, 35], [18, 53], [32, 53]],
  8: [[18, 16], [32, 16], [25, 25.5], [18, 35], [32, 35], [25, 44.5], [18, 54], [32, 54]],
  9: [[17, 15], [33, 15], [17, 28], [33, 28], [25, 35], [17, 42], [33, 42], [17, 55], [33, 55]],
};
const use = (s, x, y, w, cls = '') => `<use href="#suit${s}"${cls ? ` class="${cls}"` : ''} x="${x - w / 2}" y="${y - w / 2}" width="${w}" height="${w}"/>`;
/* ◇ 의 5·9 는 가운데 문양 하나를 초록으로 (마작 녹일색의 5·9삭처럼, 적일색에 들지 않는 패) */
const oddMid = (c) => c.s === RED && (c.n === 5 || c.n === 9);

/** 50×70 칸 안의 앞면. sm: 수와 문양 하나만 (작게 보일 때) */
export function faceInner(c, sm = false) {
  const body = sm
    ? `<text class="num big" x="25" y="37">${c.n}</text>${use(c.s, 25, 51, 13, oddMid(c) ? 'alt' : '')}`
    : `<text class="num" x="7" y="14.5">${c.n}</text>${use(c.s, 7, 20.5, 6)}`
      + `<g transform="rotate(180 25 35)"><text class="num" x="7" y="14.5">${c.n}</text>${use(c.s, 7, 20.5, 6)}</g>`
      + PIPS[c.n].map(([x, y, w = 9.2]) => use(c.s, x, y, w, oddMid(c) && x === 25 && y === 35 ? 'alt' : '')).join('');
  return `<rect class="sh" x="0.6" y="2" width="48.8" height="68.8" rx="3"/><rect class="face" x="0.6" y="0.6" width="48.8" height="68.8" rx="3"/>${body}`;
}
export const BACK_INNER = '<rect class="sh" x="0.6" y="2" width="48.8" height="68.8" rx="3"/><rect class="face" x="0.6" y="0.6" width="48.8" height="68.8" rx="3"/>'
  + '<rect class="lattice" x="4.5" y="4.5" width="41" height="61" rx="1"/><rect class="frame" x="4.5" y="4.5" width="41" height="61" rx="1"/>';
const svg = (inner) => `<svg viewBox="0 0 50 70" aria-hidden="true">${inner}</svg>`;
export const faceSVG = (c, sm) => svg(faceInner(c, sm));
export const BACK_SVG = svg(BACK_INNER);

/**
 * 부채꼴로 편 패. 회전축 (cx, cy) 에서 r 만큼 떨어진 곳에 패의 윗변이 온다.
 * cards: 패 또는 null(뒷면). step: 한 장마다 도는 각. dir −1 이면 축이 위에 있는 부채 (맞은편 사람)
 */
export function fan(cards, { cx, cy, r, step, k = 1, dir = 1 }) {
  return cards.map((c, i) => {
    const a = (i - (cards.length - 1) / 2) * step;
    const at = dir > 0 ? `translate(${cx} ${cy - r}) scale(${k}) translate(-25 0)` : `translate(${cx} ${cy + r}) scale(${k}) translate(-25 -70)`;
    return `<g class="leaf" style="--a:${a}deg; transform-origin:${cx}px ${cy}px"><g class="cf${c && c.s === RED ? ' red' : ''}" transform="${at}">${c ? faceInner(c) : BACK_INNER}</g></g>`;
  }).join('');
}
