/* 일로디스 — 표지: 세 문양을 크게. 색은 게임의 색상 한 판에 종이색과 먹색뿐 */
import { addDefs, BACK_INNER } from './cards.js';

export function drawPlate(el) {
  // 패의 문양(cards.js 의 suit0–2)과 같은 모양을 면으로만 그린다
  el.innerHTML = '<svg viewBox="0 0 640 280" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'
    + '<g transform="translate(179 140) scale(13.7)"><path class="p" d="M-1.65-4.6h3.3L.7-.7 4.6-1.65v3.3L.7.7l.95 3.9h-3.3L-.7.7l-3.9.95v-3.3L-.7-.7z"/></g>'
    + '<g transform="translate(325 140)"><circle class="k" r="60"/><circle class="ring" r="35"/></g>'
    + '<g transform="translate(467 140) scale(15.4)"><path class="p" d="M0-4.7 3.9 0 0 4.7-3.9 0z"/><path class="f" d="M0-3 2.5 0 0 3-2.5 0z"/><path class="p" d="M0-1.55 1.3 0 0 1.55-1.3 0z"/></g>'
    + '</svg>';
}

/** 고르기의 그림: 사람 수만큼의 패 */
export function seatsIcon(n) {
  addDefs();
  return `<svg viewBox="0 0 ${n * 24 + 10} 52" aria-hidden="true">${Array.from({ length: n }, (_, i) =>
    `<g class="cf" transform="translate(${i * 24 + 1} 2) scale(.66)">${BACK_INNER}</g>`).join('')}</svg>`;
}
