/* 리버시 — 표지: 먹색에서 종이색으로 뒤집히는 돌 하나 */
import { cover } from '../kit.js';
export function drawPlate(el) {
  const X = [-212, -112, -40, 40, 112, 212], W = [50, 34, 9, 9, 34, 50];
  cover(el, X.map((x, k) => `<ellipse class="${k < 3 ? 'k' : 'p'}" cx="${320 + x}" cy="140" rx="${W[k]}" ry="50"/>`).join(''));
}
