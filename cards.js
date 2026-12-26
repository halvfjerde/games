/* 트럼프 쉰두 장: 섞기와 그림. 카드 하나는 0–51 (무늬 = 몫, 수 = 나머지). 무늬 0 ♠ 1 ♥ 2 ♣ 3 ♦ */
import './lang.js';
export const suit = (c) => (c / 13) | 0;
export const rank = (c) => c % 13;            // 0 A … 12 K
export const red = (c) => suit(c) % 2 === 1;
export const RANK = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
export const SUIT = L(['스페이드', '하트', '클럽', '다이아몬드'], ['スペード', 'ハート', 'クラブ', 'ダイヤ']);
export const nameOf = (c) => `${SUIT[suit(c)]} ${RANK[rank(c)]}`;

export function shuffled(n = 52, rnd = Math.random) {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/* 무늬 (10 × 10) */
export const SHAPE = [
  'M5 .5C6 2.6 9.3 4 9.3 6.5A2.05 2.05 0 0 1 5.55 7.7C5.6 8.6 6 9.2 6.7 9.6H3.3C4 9.2 4.4 8.6 4.45 7.7A2.05 2.05 0 0 1 .7 6.5C.7 4 4 2.6 5 .5Z',
  'M5 9.4C4.2 7.3.6 5.9.6 3.1A2.35 2.35 0 0 1 5 2.2 2.35 2.35 0 0 1 9.4 3.1C9.4 5.9 5.8 7.3 5 9.4Z',
  'M5 .6A2.15 2.15 0 0 1 6.7 4.1 2.15 2.15 0 1 1 5.55 7.4C5.6 8.5 6 9.2 6.7 9.6H3.3C4 9.2 4.4 8.5 4.45 7.4A2.15 2.15 0 1 1 3.3 4.1 2.15 2.15 0 0 1 5 .6Z',
  'M5 .4C6 2.3 7.3 3.7 8.8 5 7.3 6.3 6 7.7 5 9.6 4 7.7 2.7 6.3 1.2 5 2.7 3.7 4 2.3 5 .4Z',
];
const pip = (s, x, y, w) => `<path fill="currentColor" transform="translate(${x - w / 2} ${y - w / 2}) scale(${w / 10})" d="${SHAPE[s]}"/>`;
const PAPER = '<rect class="sh" x=".6" y="2" width="48.8" height="68.8" rx="3"/><rect class="face" x=".6" y=".6" width="48.8" height="68.8" rx="3"/>';

/** 앞면: 왼쪽 위에 수와 무늬, 가운데에 큰 무늬. 겹쳐 놓아도 위쪽 한 줄로 알아본다 */
export function face(c) {
  const s = suit(c), r = rank(c), t = RANK[r];
  return `<svg viewBox="0 0 50 70" class="cf${red(c) ? ' red' : ''}" aria-hidden="true">${PAPER}<text class="num" x="${t === '10' ? 11 : 9}" y="18" style="font-size:18px">${t}</text>${pip(s, 39, 12, 12)}${
    r > 9 ? `<text class="num" x="25" y="54" style="font-size:34px">${t}</text>` : pip(s, 25, 44, r ? 24 : 30)}</svg>`;
}
/* 뒷면의 빗금: 안쪽 네모(4.5–45.5 × 4.5–65.5)에서 잘라 셈해 둔다 */
const LINES = (() => {
  const X0 = 4.5, X1 = 45.5, Y0 = 4.5, Y1 = 65.5, S = 10;
  let d = '';
  for (let k = -40; k <= 60; k += S) { const a = Math.max(X0, Y0 - k), z = Math.min(X1, Y1 - k); if (a < z) d += `M${a} ${a + k}L${z} ${z + k}`; }
  for (let m = 10; m <= 110; m += S) { const a = Math.max(X0, m - Y1), z = Math.min(X1, m - Y0); if (a < z) d += `M${a} ${m - a}L${z} ${m - z}`; }
  return d;
})();
export const back = () => `<svg viewBox="0 0 50 70" class="cf" aria-hidden="true">${PAPER}<rect class="cardback" x="4.5" y="4.5" width="41" height="61" rx="1"/><path class="cardlines" d="${LINES}"/></svg>`;
