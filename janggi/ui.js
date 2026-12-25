/* 장기 — 화면. 진행은 ../duel.js */
import * as E from './engine.js';
import { duel } from '../duel.js';
import { $, rules, choice } from '../kit.js';
import { piece, sizeOf } from './pieces.js';
import { drawPlate } from './plate.js';

const C = 42, PX = 26, PY = 24;

drawPlate($('#plate'));
rules(`<ul>
  <li>초가 먼저 둔다. 상대의 왕을 어떻게 해도 피할 수 없게 몰면(외통) 이긴다.</li>
  <li>왕과 사는 궁 안에서 선을 따라 한 칸. 졸과 병은 앞이나 옆으로 한 칸.</li>
  <li>차는 곧게 끝까지. 포는 포가 아닌 것 하나를 넘어 끝까지 가며, 포는 넘지도 잡지도 못한다.</li>
  <li>마는 곧게 한 칸 뒤 대각선으로 한 칸, 상은 대각선으로 두 칸. 가는 길에 무엇이 있으면 못 간다.</li>
  <li>차, 포, 졸은 궁 안의 대각선으로도 다닌다.</li>
  <li>장군이 아니면 한 수 쉴 수 있다. 둘이 잇달아 쉬면 점수로 가린다.</li>
  <li>두 왕이 사이에 아무것도 없이 마주 보면 빅장이다. 바로 다음 수에 풀지 않으면 점수로 가린다.</li>
  <li>같은 모양이 세 번 나오거나 ${E.QUIET}수 동안 잡은 것이 없어도 점수로 가린다.</li>
  <li>점수는 차 13, 포 7, 마 5, 상 3, 사 3, 졸 2. 나중에 두는 한은 덤 1.5점을 받는다.</li>
</ul>`);

const rnd = () => (Math.random() * 4) | 0;
let cho, han;
/** 처음에 있던 것 가운데 없어진 것: 상대가 잡은 말 */
const FULL = [0, 5, 2, 2, 2, 2, 2, 1];
function took(st, s) {
  const left = FULL.slice();
  for (const v of st.b) if (v * s < 0) left[-v * s]--;
  return [E.CHA, E.PO, E.MA, E.SANG, E.SA, E.JOL].flatMap((k) => Array(left[k]).fill(-s * k));
}

window.janggi = duel({
  id: 'janggi',
  names: { 1: '초', '-1': '한' },
  ai: new URL('./ai.js', import.meta.url).href,
  levels: ['쉬움', '보통', '어려움'],
  setup: ({ mode }) => E.newGame([mode === 'w' ? rnd() : cho(), mode === 'b' ? rnd() : han()]),
  clone: E.clone, play: E.play,
  plain: ({ b, turn, ply, bik, seen, quiet, log }) => ({ b, turn, ply, bik, seen, quiet, log, rested: false }),
  size: [C * 8 + PX * 2, C * 9 + PY * 2], cell: C, ring: 20.5,
  points: (flip) => Array.from({ length: E.CELLS }, (_, i) => { const k = flip ? 89 - i : i; return [PX + (k % 9) * C, PY + ((k / 9) | 0) * C]; }),
  grid(_, P) {
    const x = (c) => PX + c * C, y = (r) => PY + r * C;
    let s = '';
    for (let r = 1; r < 9; r++) s += `<line x1="${x(0)}" y1="${y(r)}" x2="${x(8)}" y2="${y(r)}"/>`;
    for (let c = 1; c < 8; c++) s += `<line x1="${x(c)}" y1="${y(0)}" x2="${x(c)}" y2="${y(9)}"/>`;
    s += `<rect class="edge" x="${x(0)}" y="${y(0)}" width="${8 * C}" height="${9 * C}"/>`;
    for (const r of [0, 7]) s += `<path class="palace" d="M${x(3)} ${y(r)}L${x(5)} ${y(r + 2)}M${x(5)} ${y(r)}L${x(3)} ${y(r + 2)}"/>`;
    return s;
  },
  icon: (s) => piece(s * E.WANG),
  piece: (st, i) => (st.b[i] ? piece(st.b[i]) : ''),
  marks(st, P) {
    if (st.result || !E.inCheck(st.b, st.turn)) return '';
    const [x, y] = P[E.king(st.b, st.turn)];
    return `<circle class="danger" cx="${x}" cy="${y}" r="23"/>`;
  },
  targets: (st, sel) => (sel == null ? [] : [{ i: sel, k: 'sel' }, ...E.targets(st, sel).map((i) => ({ i, k: st.b[i] ? 'hit' : 'to' }))]),
  tap(st, sel, i) {
    if (sel != null && E.targets(st, sel).includes(i)) return { move: sel * 90 + i };
    return st.b[i] * st.turn > 0 && i !== sel ? { sel: i } : {};
  },
  who: (st, s) => `<span class="took" aria-hidden="true">${took(st, s).map((v) => `<svg viewBox="-20 -20 40 40"><g transform="scale(${19 / sizeOf(Math.abs(v))})">${piece(v)}</g></svg>`).join('')}</span><span class="pt" data-tip="${s < 0 ? '판 위의 말에 덤 1.5점을 더한 점수' : '판 위의 말의 점수'}">${E.points(st.b, s)}</span>`,
  msg(st) {
    if (E.inCheck(st.b, st.turn)) return '<span class="warn">장군이다</span>';
    if (st.bik) return '<span class="warn">빅장이다. 풀지 않으면 점수로 가린다</span>';
    return st.rested ? '상대가 한 수 쉬었다' : '';
  },
  acts: (st, G, move) => (st.bik && !E.inCheck(st.b, st.turn) ? [['점수로 가린다', () => move(E.PASS), { tip: '빅장을 풀지 않고 판을 끝낸다' }]] : []),
  bar: (st, G) => [['한 수 쉼', () => G.move(E.PASS), { off: G.busy || !!st.result || st.bik || E.inCheck(st.b, st.turn), tip: '움직이지 않고 차례를 넘긴다' }]],
  log: (r) => (r.rest ? '쉼' : `<span class="f">${E.HANJA[r.s][r.k]}</span> ${E.coord(r.from)}–${E.coord(r.to)}${r.cap ? ` ×<span class="f">${E.HANJA[-r.s][r.cap]}</span>` : ''}${r.check ? ' 장군' : ''}`),
  over: (st) => (st.result.judged ? { body: `<ul class="toc"><li><span>초</span><i></i><span>${E.points(st.b, 1)}</span></li><li><span>한 <small>덤 1.5</small></span><i></i><span>${E.points(st.b, -1)}</span></li></ul>` } : {}),
  ready() {
    cho = choice($('#opts'), { name: '초의 상차림', key: 'janggi.cho', items: E.FORMS, or: 2 });
    han = choice($('#opts'), { name: '한의 상차림', key: 'janggi.han', items: E.FORMS, or: 2 });
    $('#opts').insertAdjacentHTML('beforeend', '<p class="hint">궁의 왼쪽부터 놓는 차례. CPU 의 상차림은 CPU 가 고른다.</p>');
  },
});
