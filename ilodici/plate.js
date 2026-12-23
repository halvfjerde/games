/*
 * 일로디스 — 판면: 네 사람이 둘러앉은 탁자. 위는 맞은편 세 사람의 폐패, 아래는 내 폐패.
 * 내 패 아홉 장은 세 문양의 연조(1·2·3 / 4·5·6 / 7·8·9)이고 ◇ 연조가 있어 적조로 화료할 수 있는 모양이다.
 */
import { addDefs, fan, BACK_INNER } from './cards.js';

const HAND = [0, 1, 2].flatMap((s) => [1, 2, 3].map((n) => ({ s, n: s * 3 + n })));
const BACKS = Array(9).fill(null);

export function drawPlate(el) {
  addDefs();
  el.innerHTML = '<svg viewBox="0 0 640 280" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'
    + [130, 320, 510].map((cx) => fan(BACKS, { cx, cy: -92, r: 148, step: 5.6, k: 0.78, dir: -1 })).join('')
    + `<g class="mine">${fan(HAND, { cx: 320, cy: 596, r: 462, step: 5.7, k: 2.15 })}</g></svg>`;
}

/** 고르기의 그림: 사람 수만큼의 패 */
export function seatsIcon(n) {
  return `<svg viewBox="0 0 ${n * 24 + 10} 52" aria-hidden="true">${Array.from({ length: n }, (_, i) =>
    `<g class="cf" transform="translate(${i * 24 + 1} 2) scale(.66)">${BACK_INNER}</g>`).join('')}</svg>`;
}
