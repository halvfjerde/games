/* 쇼기 — 말의 그림: 위가 뾰족한 다섯모. 後手 의 말은 거꾸로. 승격한 말은 붉은 글자 */
import { FACE, FU, OU } from './engine.js';
export const shape = (r) => `M0 ${-r}L${r * .62} ${-r * .72}L${r * .84} ${r * .92}H${-r * .84}L${-r * .62} ${-r * .72}Z`;
const size = (k) => { const b = k > 8 ? k - 8 : k; return b === OU ? 19.6 : b >= 6 ? 19 : b === FU ? 17 : 18; };
/** v: 말 (음수는 後手). up: 이 편의 말이 위를 보는가 */
export function piece(v, up = v > 0) {
  const k = Math.abs(v), r = size(k);
  return `<g class="sp${k > 8 ? ' up' : ''}"${up ? '' : ' transform="rotate(180)"'}><path class="sh" transform="translate(0 ${up ? 1.5 : -1.5})" d="${shape(r)}"/><path class="body" d="${shape(r)}"/><text y="${r * .58}" font-size="${r * 1.24}">${k === OU && v < 0 ? '玉' : FACE[k]}</text></g>`;
}
