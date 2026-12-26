/* 2048 — 표지: 네 칸 */
import { cover } from '../kit.js';
export function drawPlate(el) {
  cover(el, ['2', '0', '4', '8'].map((t, k) => { const x = 320 + (k - 1.5) * 128, d = k % 2; return `<rect class="${d ? 'k' : 'p'}" x="${x - 58}" y="82" width="116" height="116" rx="6"/><text class="${d ? 'p' : 'k'}" x="${x}" y="164" font-size="70">${t}</text>`; }).join(''));
}
