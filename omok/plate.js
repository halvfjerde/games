/* 오목 — 표지: 줄 위에 비스듬히 이은 다섯 */
import { cover } from '../kit.js';
export function drawPlate(el) {
  const D = 46, c = (x, y, k) => `<circle class="${k}" cx="${320 + x * D}" cy="${140 + y * D}" r="20"/>`;
  let s = '<g class="wire">';
  for (let k = -8; k <= 8; k++) s += `<path d="M${320 + k * D} -10V290"/>`;
  for (let k = -3; k <= 3; k++) s += `<path d="M-60 ${140 + k * D}H700"/>`;
  s += '</g>';
  for (let k = -2; k <= 2; k++) s += c(k, -k, 'k');
  s += [[-1, 0], [1, 0], [0, 1], [2, 0], [1, 1]].map(([x, y]) => c(x, y, 'p')).join('');
  cover(el, s);
}
