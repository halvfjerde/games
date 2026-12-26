/* 노노그램 — 화면. 칸을 누르거나 끌어서 한 줄을 이어 칠한다 */
import * as E from './engine.js';
import { PICTURES } from './pictures.js';
import { solo, mmss } from '../solo.js';
import { $, $$, store, rules, buttons } from '../kit.js';
import { drawPlate } from './plate.js';

drawPlate($('#plate'));
rules(L(`<ul>
  <li>줄 앞의 숫자는 그 줄에서 연속으로 칠할 칸의 수이다. 숫자가 여러 개이면 적힌 순서대로, 사이를 한 칸 이상 비운다.</li>
  <li>모든 줄을 숫자에 맞게 칠하면 그림이 완성된다.</li>
  <li>칠하지 않을 칸에는 「×」를 켜고 표시한다. 마우스 오른쪽 버튼을 눌러도 된다.</li>
  <li>끌면 한 줄을 연속으로 칠한다. 완성된 줄의 숫자는 흐려진다.</li>
  <li>추측하지 않고 한 줄씩 확인하기만 해도 끝까지 풀 수 있다.</li>
</ul>`, `<ul>
  <li>列の前の数は、その列で続けて塗るマスの長さ。数がいくつかあれば書かれた順に、間を1マス以上あける。</li>
  <li>すべての列の数に合うように塗ると絵が出てくる。</li>
  <li>塗らないマスには「×」を入れて印を付けておく。右ボタンで押してもよい。</li>
  <li>引っぱると一列を続けて塗れる。合った列の数は薄くなる。</li>
  <li>当てずっぽうなしに、一列ずつ考えるだけで最後まで解ける。</li>
</ul>`));

const G = { st: null, hist: [], cross: false };
const S = solo({ id: 'nonogram', begin, resume, tick: (s) => { $('#clock').textContent = mmss(s); }, names: { p: L('그림', '絵'), 10: L('무작위 10 × 10', '模様 10 × 10'), 15: L('무작위 15 × 15', '模様 15 × 15') } });

function open(st, level, sec) { G.hist = []; G.cross = false; G.st = S.open(level, st, sec); if (sec) S.run(true); build(); render(); }
function begin(level) {
  let sol, pic = null;
  if (level === 'p') {   // 아직 풀지 않은 그림부터
    const seen = store.get('nonogram.seen', []), rest = PICTURES.map((_, i) => i).filter((i) => !seen.includes(i)), from = rest.length ? rest : PICTURES.map((_, i) => i);
    pic = from[(Math.random() * from.length) | 0];
    sol = PICTURES[pic].rows.join('').split('').map((x) => (x === '#' ? 1 : 0));
  } else sol = E.pattern(+level);
  const n = Math.sqrt(sol.length);
  open({ n, sol, pic, v: Array(n * n).fill(0), done: false }, level, 0);
}
function resume(st, level, sec) { open(st, level, sec); }

let C;
function build() {
  const { n, sol } = G.st;
  C = E.cluesOf(sol, n);
  const deep = Math.max(...C.cols.map((c) => c.length)), wide = Math.max(...C.rows.map((c) => c.join(' ').length));
  $('#sheet').style.cssText = `--n:${n};--wide:${wide};--deep:${deep}`;
  $('#sheet').innerHTML = `<span></span>${C.cols.map((c, i) => `<em class="top" data-c="${i}">${c.map((x) => `<u>${x}</u>`).join('')}</em>`).join('')}${
    Array.from({ length: n }, (_, r) => `<em class="side" data-r="${r}">${C.rows[r].map((x) => `<u>${x}</u>`).join('')}</em>${Array.from({ length: n }, (__, c) => `<i data-i="${r * n + c}" class="${c % 5 === 4 && c < n - 1 ? 'r' : ''}${r % 5 === 4 && r < n - 1 ? ' b' : ''}"></i>`).join('')}`).join('')}`;
}
const row = (r) => G.st.v.slice(r * G.st.n, (r + 1) * G.st.n), col = (c) => Array.from({ length: G.st.n }, (_, r) => G.st.v[r * G.st.n + c]);
const same = (line, cl) => E.clue(line).join() === cl.join();
function render() {
  const st = G.st, cells = $$('#sheet i');
  cells.forEach((el, i) => { el.classList.toggle('on', st.v[i] === 1); el.classList.toggle('x', st.v[i] === 2 && !st.done); });
  $$('#sheet .top').forEach((el, c) => el.classList.toggle('ok', same(col(c), C.cols[c])));
  $$('#sheet .side').forEach((el, r) => el.classList.toggle('ok', same(row(r), C.rows[r])));
  $('#sheet').classList.toggle('done', st.done);
  $('#left').textContent = st.done ? (st.pic == null ? '' : PICTURES[st.pic].name) : L(`칠한 칸 ${st.v.filter((x) => x === 1).length} / ${st.sol.filter(Boolean).length}`, `塗ったマス ${st.v.filter((x) => x === 1).length} / ${st.sol.filter(Boolean).length}`);
  buttons($('#bar'), [
    [L('무르기', '戻す'), undo, { off: !G.hist.length || st.done }],
    ['×', () => { G.cross = !G.cross; render(); }, { on: G.cross, off: st.done, tip: L('켜면 칠하지 않을 칸에 표시한다', '入れておくと、塗らないマスに印を付ける') }],
    [L('힌트', 'ヒント'), hint, { off: st.done, tip: L('틀린 칸이 있으면 표시하고, 없으면 확실한 칸 하나를 채운다', '間違いがあれば示し、なければ確実なマスを一つ埋める') }],
    [L('새 판', '新しく'), S.menu],
  ]);
}
function after() {
  const st = G.st;
  if (C.rows.every((c, r) => same(row(r), c)) && C.cols.every((c, k) => same(col(k), c))) {
    st.done = true; G.hist = [];
    if (st.pic != null) store.set('nonogram.seen', [...new Set([...store.get('nonogram.seen', []), st.pic])]);
    render();
    S.done(true, { title: st.pic == null ? L('완성', '解けた') : PICTURES[st.pic].name });
  } else { S.keep(st); render(); }
}
function undo() { if (!G.hist.length) return; G.st.v = G.hist.pop(); S.keep(G.st); render(); }
const save = () => { G.hist.push(G.st.v.slice()); if (G.hist.length > 300) G.hist.shift(); S.run(true); };
const blink = (i, cls) => { const el = $(`#sheet [data-i="${i}"]`); el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); setTimeout(() => el.classList.remove(cls), 900); };
function hint() {
  const st = G.st, bad = st.v.findIndex((x, i) => x && (x === 1) !== !!st.sol[i]);
  if (bad >= 0) return blink(bad, 'bad');
  for (let k = 0; k < 2 * st.n; k++) {
    const line = k < st.n ? row(k) : col(k - st.n), got = E.squeeze(line, k < st.n ? C.rows[k] : C.cols[k - st.n]), j = got.findIndex((x, i) => x === 1 && !line[i]);
    if (j < 0) continue;
    const i = k < st.n ? k * st.n + j : j * st.n + k - st.n;
    save(); st.v[i] = 1; after(); if (!st.done) blink(i, 'told');
    return;
  }
  // 한 줄로 칠할 칸이 더 없으면 ×를 채워 준다
  save(); st.v = E.solve(C, st.n, st.v).v; after();
}

/* ── 끌어서 칠하기: 처음 누른 칸이 무엇이 되는지로 정하고, 움직인 쪽의 한 줄로만 ── */
let drag = null;
const cellAt = (x, y) => { const el = document.elementFromPoint(x, y), c = el && el.closest('#sheet i'); return c ? +c.dataset.i : -1; };
function paint(i) {
  const d = drag, { n, v } = G.st;
  if (i < 0) return;
  if (i !== d.at && !d.axis) d.axis = Math.abs((i % n) - (d.at % n)) >= Math.abs(((i / n) | 0) - ((d.at / n) | 0)) ? 'r' : 'c';
  const to = !d.axis ? d.at : d.axis === 'r' ? ((d.at / n) | 0) * n + (i % n) : ((i / n) | 0) * n + (d.at % n);
  const step = d.axis === 'c' ? n : 1, a = Math.min(d.last, to), z = Math.max(d.last, to);
  for (let k = a; k <= z; k += step) if (d.val === 0 || !v[k] || k === d.at) v[k] = d.val;   // 이미 정한 칸은 덮지 않는다
  d.last = to;
  render();
}
$('#sheet').addEventListener('pointerdown', (e) => {
  const c = e.target.closest('i');
  if (!c || G.st.done || (e.button && e.button !== 2)) return;
  e.preventDefault();
  if (c.hasPointerCapture && c.hasPointerCapture(e.pointerId)) c.releasePointerCapture(e.pointerId);
  const i = +c.dataset.i, want = G.cross || e.button === 2 ? 2 : 1;
  save();
  drag = { id: e.pointerId, at: i, last: i, val: G.st.v[i] ? 0 : want, axis: null };
  paint(i);
});
addEventListener('pointermove', (e) => { if (drag && e.pointerId === drag.id) paint(cellAt(e.clientX, e.clientY)); });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, (e) => { if (drag && e.pointerId === drag.id) { drag = null; after(); } });
$('#sheet').addEventListener('contextmenu', (e) => e.preventDefault());
window.nonogram = G;
