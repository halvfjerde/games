/* 장기 — 말의 그림: 여덟모. 왕이 가장 크고 졸과 사가 가장 작다 */
import { HANJA, JOL, SA, WANG } from './engine.js';
const oct = (r) => { const a = r * .4142; return `M${-a} ${-r}H${a}L${r} ${-a}V${a}L${a} ${r}H${-a}L${-r} ${a}V${-a}Z`; };
export const sizeOf = (k) => (k === WANG ? 19.5 : k === JOL || k === SA ? 14 : 17);
export function piece(v) {
  const s = v > 0 ? 1 : -1, k = v * s, r = sizeOf(k);
  return `<g class="jp ${s > 0 ? 'cho' : 'han'}"><path class="sh" transform="translate(0 1.5)" d="${oct(r)}"/><path class="body" d="${oct(r)}"/><text dy="${r * .48}" font-size="${r * 1.32}">${HANJA[s][k]}</text></g>`;
}
export const outline = oct;
