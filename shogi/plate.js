/* 쇼기 — 표지: 큰 말 셋 */
import { cover } from '../kit.js';
import { shape } from './pieces.js';
export function drawPlate(el) {
  const at = (x, r, k, t, turn = 0) => `<g transform="translate(${x} 142) rotate(${turn})"><path class="${k}" d="${shape(r)}"/><text class="${k === 'p' ? 'k' : 'p'} han" y="${r * .46}" font-size="${r * 1.08}">${t}</text></g>`;
  cover(el, at(150, 96, 'p', '飛', -5) + at(320, 112, 'k', '王') + at(490, 96, 'p', '角', 5));
}
