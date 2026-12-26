/* 체스 — 표지: 나란히 선 킹, 퀸, 나이트, 룩 */
import { cover } from '../kit.js';
import { outline } from './pieces.js';
export function drawPlate(el) {
  const at = (k, x, cls) => `<path class="${cls}" transform="translate(${x} 142) scale(4.7)" d="${outline(k)}"/>`;
  cover(el, at(4, 95, 'p') + at(2, 245, 'k') + at(5, 395, 'p') + at(6, 545, 'k'));
}
