/* 칩 — 표지: 겹쳐 놓은 칩 셋 */
const chip = (x, y, cls) => `<g transform="translate(${x} ${y})"><circle class="gap" r="99"/><circle class="${cls}" r="92"/><circle class="edge" r="77"/><circle class="ring" r="52"/></g>`;

export function drawPlate(el) {
  el.innerHTML = '<svg viewBox="0 0 640 280" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'
    + chip(190, 140, 'p on-p') + chip(450, 140, 'p on-p') + chip(320, 140, 'k') + '</svg>';
}
