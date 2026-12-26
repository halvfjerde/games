/* 노노그램 — 표지: 칠해 가는 고양이 */
import { cover } from '../kit.js';
const CAT = ['#......#', '##....##', '########', '#o####o#', '########', '###oo###', '.######.'];
export function drawPlate(el) {
  const T = 31, X = 320 - 4 * T, Y = 140 - 3.5 * T;
  let s = '';
  CAT.forEach((l, r) => [...l].forEach((c, k) => { s += `<rect class="${c === '#' ? 'p' : c === 'o' ? 'k' : 'wire'}" x="${X + k * T + 1.5}" y="${Y + r * T + 1.5}" width="${T - 3}" height="${T - 3}"/>`; }));
  cover(el, s);
}
