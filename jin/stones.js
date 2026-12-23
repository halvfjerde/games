/* 진 — 돌 그림. 게임 화면(ui.js)과 판면(plate.js)이 함께 쓴다 */
import { FORM_HANJA, KING_FORM } from './engine.js';

export const R = 18;   // 줄 간격 40 에 놓이는 돌의 반지름

/** 원점에 놓인 돌 하나. v: ±1 돌, ±2 왕. f: 진형 (label 이면 그 글자를 적는다. 왕은 언제나) */
export function stoneSVG(v, f, { label = true, aria = '' } = {}) {
  const king = v === 2 || v === -2;
  return `<g class="stone ${v > 0 ? 'b' : 'w'}${king ? ' king' : ''}"${aria ? ` aria-label="${aria}"` : ''}>`
    + `<circle class="sh" cy="1.4" r="${R}"/><circle class="body" r="${R}"/>`
    + (king ? '<circle class="ring" r="13.8"/>' : '')
    + (king || label ? `<text class="lab" dy="6">${FORM_HANJA[king ? KING_FORM : f]}</text>` : '')
    + '</g>';
}
