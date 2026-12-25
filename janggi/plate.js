/* 장기 — 표지: 마주 선 초와 한 */
import { cover } from '../kit.js';
import { outline } from './pieces.js';
export function drawPlate(el) {
  const p = (x, r, k, t) => `<path class="${k}" transform="translate(${x} 140)" d="${outline(r)}"/>${t ? `<text class="${k === 'p' ? 'k' : 'p'} han" x="${x}" y="${140 + r * .37}" font-size="${r * 1.12}">${t}</text>` : ''}`;
  cover(el, p(58, 38, 'p') + p(200, 84, 'p', '楚') + p(440, 84, 'k', '漢') + p(582, 38, 'k'));
}
