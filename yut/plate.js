/* 윷놀이 — 표지: 던진 윷가락 넷 (걸) */
import { cover } from '../kit.js';
export function drawPlate(el) {
  const s = [[-150, -7, 1], [-50, 5, 1], [50, -4, 0], [150, 9, 1]];
  cover(el, s.map(([x, a, flat]) => `<g transform="translate(${320 + x} 140) rotate(${a})"><rect class="${flat ? 'p' : 'k'}" x="-30" y="-104" width="60" height="208" rx="26"/>${flat ? '' : [-52, 0, 52].map((y) => `<path class="cross" d="M-13 ${y - 13}l26 26m0-26l-26 26"/>`).join('')}</g>`).join(''));
}
