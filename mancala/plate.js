/* 만칼라 — 표지: 구멍 여섯과 씨 */
import { cover } from '../kit.js';
export function drawPlate(el) {
  const n = [4, 1, 6, 3, 5, 2];
  cover(el, n.map((c, i) => {
    const x = 320 + ((i % 3) - 1) * 170, y = i < 3 ? 76 : 204;
    return `<circle class="${i % 2 ? 'k' : 'p'}" cx="${x}" cy="${y}" r="56"/>` + Array.from({ length: c }, (_, k) => { const a = k * 2.4 + i, d = c === 1 ? 0 : 13 * Math.sqrt(k + .7); return `<circle class="${i % 2 ? 'p' : 'k'}" cx="${x + Math.cos(a) * d}" cy="${y + Math.sin(a) * d}" r="9.5"/>`; }).join('');
  }).join(''));
}
