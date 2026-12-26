/* 스도쿠 — 화면. 칸을 고르고 수를 누른다. 글자판으로도 된다 */
import * as E from './engine.js';
import { solo, mmss } from '../solo.js';
import { $, $$, rules, buttons } from '../kit.js';
import { drawPlate } from './plate.js';

drawPlate($('#plate'));
rules(L(`<ul>
  <li>가로줄, 세로줄, 굵은 선의 구역마다 1부터 9까지 중복 없이 채운다.</li>
  <li>정답은 하나뿐이다. 쉬움과 보통은 한 칸씩 확인해도 풀 수 있고, 어려움은 두 칸을 함께 고려해야 하는 곳이 있다.</li>
  <li>「메모」를 켜면 후보 숫자를 작게 표시한다. 숫자를 넣으면 같은 줄과 구역의 메모는 자동으로 지워진다.</li>
  <li>중복된 숫자는 붉은색으로 표시된다.</li>
</ul>`, `<ul>
  <li>縦の列、横の列、太枠の四角のそれぞれに、1から9までを一度ずつ入れる。</li>
  <li>答えは一つだけ。「やさしい」と「ふつう」は一マスずつ考えれば解け、「むずかしい」には二マスを合わせて考える所がある。</li>
  <li>「メモ」を入れておくと、入りそうな数を小さく書ける。数を入れると、同じ列と四角のメモは自動で消える。</li>
  <li>重なった数は赤く見える。</li>
</ul>`));

const NAMES = L(['쉬움', '보통', '어려움'], ['やさしい', 'ふつう', 'むずかしい']);
const G = { st: null, at: -1, memo: false, hist: [] };
const S = solo({ id: 'sudoku', begin, resume, tick: (s) => { $('#clock').textContent = mmss(s); }, names: NAMES });
const grid = $('#grid');
grid.innerHTML = Array.from({ length: 81 }, (_, i) => `<i data-i="${i}" role="gridcell"></i>`).join('');
$('#pad').innerHTML = Array.from({ length: 9 }, (_, k) => `<button type="button" data-n="${k + 1}">${k + 1}<small></small></button>`).join('');

function open(st, level, sec) { G.hist = []; G.at = -1; G.memo = false; G.st = S.open(level, st, sec); $('#level').textContent = NAMES[level]; S.run(true); render(); }
function begin(level) { const { given, answer } = E.make(+level); open({ given, answer, v: given.slice(), memo: Array(81).fill(0) }, level, 0); }
function resume(st, level, sec) { open(st, level, sec); }

function render() {
  const { given, v, memo } = G.st, at = G.at, cur = at >= 0 ? v[at] : 0;
  const clash = v.map((n, i) => n && E.PEERS[i].some((j) => v[j] === n));
  const near = at >= 0 ? new Set(E.PEERS[at]) : new Set();
  [...grid.children].forEach((el, i) => {
    el.className = [given[i] ? 'given' : '', i === at ? 'at' : near.has(i) ? 'near' : '', cur && v[i] === cur && i !== at ? 'same' : '', clash[i] ? 'clash' : ''].join(' ');
    el.innerHTML = v[i] ? v[i] : memo[i] ? `<span>${Array.from({ length: 9 }, (_, k) => `<b>${memo[i] >> k & 1 ? k + 1 : ''}</b>`).join('')}</span>` : '';
  });
  const left = (n) => 9 - v.filter((x) => x === n).length;
  $$('#pad button').forEach((b) => { const n = left(+b.dataset.n); b.disabled = n <= 0; $('small', b).textContent = n > 0 ? n : ''; });
  $('#pad').classList.toggle('memo', G.memo);
  buttons($('#bar'), [
    [L('무르기', '戻す'), undo, { off: !G.hist.length }],
    [L('지우기', '消す'), () => put(0), { off: at < 0 || !!given[at] || (!v[at] && !memo[at]) }],
    [L('메모', 'メモ'), () => { G.memo = !G.memo; render(); }, { on: G.memo, tip: L('후보 숫자를 작게 표시한다', '入りそうな数を小さく書く') }],
    [L('새 판', '新しく'), S.menu],
  ]);
}
function put(n) {
  const st = G.st, i = G.at;
  if (i < 0 || st.given[i] || (n === 0 && !st.v[i] && !st.memo[i])) return;
  G.hist.push([st.v.slice(), st.memo.slice()]);
  if (n && G.memo) { if (st.v[i]) { G.hist.pop(); return; } st.memo[i] ^= 1 << (n - 1); } else {
    st.v[i] = st.v[i] === n ? 0 : n;
    st.memo[i] = 0;
    if (st.v[i]) for (const j of E.PEERS[i]) st.memo[j] &= ~(1 << (n - 1));
  }
  render();
  if (st.v.every((x, k) => x === st.answer[k])) { G.at = -1; G.hist = []; render(); S.done(true, { title: L('완성', '解けた') }); } else S.keep(st);
}
function undo() { if (!G.hist.length) return; [G.st.v, G.st.memo] = G.hist.pop(); S.keep(G.st); render(); }

grid.addEventListener('pointerdown', (e) => { const el = e.target.closest('[data-i]'); if (!el) return; G.at = +el.dataset.i === G.at ? -1 : +el.dataset.i; render(); });
$('#pad').addEventListener('click', (e) => { const b = e.target.closest('[data-n]'); if (b) put(+b.dataset.n); });
document.addEventListener('keydown', (e) => {
  if (!document.body.classList.contains('playing') || !$('#modal').hidden || e.metaKey || e.ctrlKey) return;
  const step = { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 }[e.key];
  if (step) { G.at = G.at < 0 ? 40 : (G.at + step + 81) % 81; render(); e.preventDefault(); } else if (e.key >= '1' && e.key <= '9') put(+e.key);
  else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') put(0);
  else if (e.key === 'm' || e.key === 'ㅡ' || e.key === ' ') { G.memo = !G.memo; render(); e.preventDefault(); }
});

window.sudoku = Object.assign(G, { put });
