/* 진 — 표지: 여섯 진형(孤 對 直 / 曲 丁 閉). 가운데 돌은 먹색, 붙은 같은 편은 종이색 */

const FORMS = [[], ['u'], ['l', 'r'], ['u', 'r'], ['u', 'l', 'r'], ['u', 'd', 'l', 'r']];
const STEP = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] };

export function drawPlate(el) {
  const D = 38, R = 17.5;   // 돌과 돌 사이, 돌의 반지름
  let s = '<svg viewBox="0 0 640 280" preserveAspectRatio="xMidYMid slice" aria-hidden="true">';
  FORMS.forEach((f, n) => {
    // 모양의 한가운데가 칸의 한가운데에 오도록
    const mid = (k) => (Math.min(0, ...f.map((d) => STEP[d][k])) + Math.max(0, ...f.map((d) => STEP[d][k]))) / 2 * D;
    const x = 320 + ((n % 3) - 1) * 150 - mid(0), y = 140 + (n < 3 ? -66 : 66) - mid(1);
    s += f.map((d) => `<circle class="p" cx="${x + STEP[d][0] * D}" cy="${y + STEP[d][1] * D}" r="${R}"/>`).join('')
      + `<circle class="k" cx="${x}" cy="${y}" r="${R}"/>`;
  });
  el.innerHTML = s + '</svg>';
}
