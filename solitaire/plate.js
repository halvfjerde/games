/* 솔리테어 — 표지: 펼쳐 놓은 넉 장, 무늬마다 하나 */
import { cover } from '../kit.js';
import { SHAPE } from '../cards.js';
export function drawPlate(el) {
  const W = 112, H = 158;
  cover(el, [0, 1, 2, 3].map((s) => {
    const k = s % 2 === 0, x = 320 + (s - 1.5) * 92, y = 140 + Math.abs(s - 1.5) ** 2 * 7;
    return `<g transform="translate(${x} ${y}) rotate(${(s - 1.5) * 7}) translate(${-W / 2} ${-H / 2})"><rect class="gap" x="-4" y="-4" width="${W + 8}" height="${H + 8}" rx="9"/><rect class="${k ? 'p' : 'k'}" width="${W}" height="${H}" rx="6"/>`
      + `<path class="${k ? 'k' : 'p'}" transform="translate(14 ${H / 2 - 28}) scale(5.6)" d="${SHAPE[s]}"/></g>`;
  }).join(''));
}
