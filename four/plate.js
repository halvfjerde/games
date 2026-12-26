/* 사목 — 표지: 비스듬히 이은 넷 */
import { cover } from '../kit.js';
export function drawPlate(el) {
  const T = 62, X = 320 - 3.5 * T, Y = 140 - 2 * T, dark = [[3, 1], [2, 2], [1, 3], [0, 4], [3, 2], [3, 5]], light = [[3, 3], [3, 4], [2, 3], [2, 4], [1, 4], [3, 0], [3, 6]];
  const is = (l, r, c) => l.some(([a, b]) => a === r && b === c);
  let s = '';
  for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) {
    const d = is(dark, r, c), p = is(light, r, c);
    s += `<circle class="${d ? 'k' : p ? 'p' : 'wire thick'}" cx="${X + (c + .5) * T}" cy="${Y + (r + .5) * T}" r="${d || p ? 26 : 24}"/>`;
  }
  cover(el, s);
}
