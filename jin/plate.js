/* 진 — 표지: 여섯 진형(孤 對 直 / 曲 丁 閉). 가운데 돌은 먹색, 붙은 같은 편은 종이색 */

const FORMS = [[], ['u'], ['l', 'r'], ['u', 'r'], ['u', 'l', 'r'], ['u', 'd', 'l', 'r']];
const STEP = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] };

/** wide: 목록의 두 칸짜리 표지. 두 줄 대신 한 줄로 크게 */
export function drawPlate(el, wide = false) {
  const D = wide ? 52 : 38, R = D * .46;   // 돌과 돌 사이, 돌의 반지름
  let s = `<svg viewBox="0 0 ${wide ? 1140 : 640} 280" preserveAspectRatio="xMidYMid slice" aria-hidden="true">`;
  FORMS.forEach((f, n) => {
    // 모양의 한가운데가 칸의 한가운데에 오도록
    const mid = (k) => (Math.min(0, ...f.map((d) => STEP[d][k])) + Math.max(0, ...f.map((d) => STEP[d][k]))) / 2 * D;
    const x = (wide ? 570 + (n - 2.5) * 176 : 320 + ((n % 3) - 1) * 150) - mid(0), y = 140 + (wide ? 0 : n < 3 ? -66 : 66) - mid(1);
    s += f.map((d) => `<circle class="p" cx="${x + STEP[d][0] * D}" cy="${y + STEP[d][1] * D}" r="${R}"/>`).join('')
      + `<circle class="k" cx="${x}" cy="${y}" r="${R}"/>`;
  });
  el.innerHTML = s + '</svg>';
}
