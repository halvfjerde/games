/* 지뢰찾기 — 표지: 칸 위의 깃발 둘과 가운데의 지뢰 */
import { cover } from '../kit.js';
export function drawPlate(el) {
  const T = 104, tile = (x, k) => `<rect class="${k}" x="${320 + x - T / 2}" y="${140 - T / 2}" width="${T}" height="${T}" rx="5"/>`;
  const flag = (x) => `<path class="k" d="M${320 + x - 14} 106h6v68h-6zM${320 + x - 8} 106l36 17-36 17z"/>`;
  let spikes = '';
  for (let a = 0; a < 4; a++) spikes += `<rect class="p" x="314" y="100" width="12" height="80" rx="2" transform="rotate(${a * 45} 320 140)"/>`;
  cover(el, tile(-230, 'p') + tile(-115, 'p') + tile(0, 'k') + tile(115, 'p') + tile(230, 'p') + flag(-115) + flag(115) + spikes + '<circle class="p" cx="320" cy="140" r="27"/>');
}
