/* 스도쿠 — 표지: 네모 하나에 아홉 수 */
import { cover } from '../kit.js';
export function drawPlate(el) {
  const T = 66, at = [4, 9, 2, 3, 5, 7, 8, 1, 6];
  cover(el, at.map((n, i) => {
    const x = 320 + (i % 3 - 1) * (T + 5), y = 140 + (((i / 3) | 0) - 1) * (T + 5), k = i === 4;
    return `<rect class="${k ? 'k' : 'p'}" x="${x - T / 2}" y="${y - T / 2}" width="${T}" height="${T}" rx="3"/><text class="${k ? 'p' : 'k'}" x="${x}" y="${y + 13}" font-size="38">${n}</text>`;
  }).join(''));
}
