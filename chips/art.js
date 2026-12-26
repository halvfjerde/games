/* 칩 — 칩 그림: 위에서 본 칩(누르는 것)과 옆에서 본 더미(놓인 것). 색은 작은 칩부터 백·적·청·녹·흑 */

/** 칩에 적는 짧은 수: 10000 → 1만 */
export const short = (n) => (n >= 1e8 && n % 1e8 === 0 ? `${n / 1e8}${L('억', '億')}` : n >= 1e4 && n % 1e4 === 0 ? `${n / 1e4}${L('만', '万')}` : `${n}`);

export function chipTop(k, value) {
  const s = short(value);
  return `<svg class="chip c${k}" viewBox="0 0 60 60" aria-hidden="true"><circle class="sh" cx="30" cy="31.6" r="28"/><circle class="body" cx="30" cy="30" r="28"/>`
    + `<circle class="mark" cx="30" cy="30" r="24.4"/><circle class="in" cx="30" cy="30" r="18.6"/>`
    + `<text x="30" y="${s.length > 3 ? 35 : 36.2}" font-size="${s.length > 3 ? 14.5 : 18}">${s}</text></svg>`;
}

/** 금액을 큰 칩부터 헤아린다: [[칩 번호, 개수]] 작은 칩부터 */
export function count(amount, ds) {
  const out = [];
  for (let k = ds.length - 1; k >= 0; k--) { const n = Math.floor(amount / ds[k]); amount -= n * ds[k]; if (n) out.unshift([k, n]); }
  return out;
}

const W = 20, H = 4.2, TALL = 8;   // 칩 하나의 너비와 두께, 한 줄에 쌓는 수
/** 옆에서 본 더미 */
export function piles(amount, ds, max = 5) {
  const cols = count(amount, ds).reverse().flatMap(([k, n]) => {
    const c = [];
    for (; n > 0; n -= TALL) c.push([k, Math.min(TALL, n)]);
    return c;
  }).slice(0, max);
  if (!cols.length) return '';
  const h = Math.max(...cols.map(([, n]) => n)) * H + 2, w = cols.length * (W + 3) - 3;
  return `<svg class="piles" viewBox="0 0 ${w} ${h}" style="width:${w}px;height:${h}px" aria-hidden="true">${cols.map(([k, n], x) =>
    Array.from({ length: n }, (_, y) => `<g class="c${k}" transform="translate(${x * (W + 3)} ${h - 1.4 - (y + 1) * H})"><rect class="body" x=".5" width="${W - 1}" height="${H}" rx="1"/><path class="mark" d="M3.2 ${H / 2}h2.8M8.6 ${H / 2}h2.8M14 ${H / 2}h2.8"/></g>`).join('')).join('')}</svg>`;
}
