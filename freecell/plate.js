/* 프리셀 — 표지: 빈칸 넷 가운데 하나에 든 스페이드 A */
import { cover } from '../kit.js';
import { SHAPE } from '../cards.js';
export function drawPlate(el) {
  cover(el, [0, 1, 2, 3].map((k) => {
    const x = 320 + (k - 1.5) * 132;
    return k === 1 ? `<rect class="p" x="${x - 56}" y="62" width="112" height="156" rx="9"/><path class="k" transform="translate(${x - 38} 102) scale(7.6)" d="${SHAPE[0]}"/>`
      : k === 2 ? `<rect class="k" x="${x - 56}" y="62" width="112" height="156" rx="9"/><path class="p" transform="translate(${x - 38} 102) scale(7.6)" d="${SHAPE[1]}"/>`
        : `<rect class="wire thick" x="${x - 54}" y="64" width="108" height="152" rx="9"/>`;
  }).join(''));
}
