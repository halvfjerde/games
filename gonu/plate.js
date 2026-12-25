/* 고누 — 표지: 말밭과 한 줄에 놓인 셋 */
import { cover } from '../kit.js';
export function drawPlate(el) {
  const X = 320, Y = 140, S = [104, 68, 32];
  let s = '<g class="wire thick">';
  for (const d of S) s += `<rect x="${X - d}" y="${Y - d}" width="${2 * d}" height="${2 * d}"/>`;
  for (const [x, y] of [[0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]]) s += `<path d="M${X + x * S[0]} ${Y + y * S[0]}L${X + x * S[2]} ${Y + y * S[2]}"/>`;
  s += '</g>';
  s += S.map((d) => `<circle class="k" cx="${X + d}" cy="${Y - d}" r="15"/>`).join('');
  s += [[-104, 0], [0, 68], [-68, 68], [32, 32]].map(([x, y]) => `<circle class="p" cx="${X + x}" cy="${Y + y}" r="15"/>`).join('');
  cover(el, s);
}
