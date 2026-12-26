/* 사천성 — 표지: 꺾인 선으로 이은 한 짝 */
import { cover } from '../kit.js';
export function drawPlate(el) {
  const T = 92, H = 120, Y = 128, x = (c) => 320 + (c - 2) * (T + 8);
  const at = (c, k, t = '') => `<rect class="${k}" x="${x(c) - T / 2}" y="${Y}" width="${T}" height="${H}" rx="6"/>${t && `<text class="k han" x="${x(c)}" y="${Y + 84}" font-size="66">${t}</text>`}`;
  cover(el, `<path class="route" d="M${x(0)} ${Y - 14}V54H${x(4)}V${Y - 14}"/>` + at(0, 'p', '東') + at(1, 'k') + at(2, 'k') + at(3, 'k') + at(4, 'p', '東'));
}
