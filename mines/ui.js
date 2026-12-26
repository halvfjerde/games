/* 지뢰찾기 — 화면. 누르면 열고, 길게 누르거나 오른쪽 단추로 깃발. 「깃발」을 켜 두면 누를 때마다 깃발 */
import * as E from './engine.js';
import { solo, mmss } from '../solo.js';
import { $, rules, buttons } from '../kit.js';
import { drawPlate } from './plate.js';

drawPlate($('#plate'));
rules(L(`<ul>
  <li>숫자는 주위 8칸에 있는 지뢰의 수이다. 지뢰가 없는 칸을 모두 열면 승리한다.</li>
  <li>처음 여는 칸과 그 주위에는 지뢰가 없다.</li>
  <li>지뢰가 있는 칸에는 깃발을 설치한다. 길게 누르거나, 마우스 오른쪽 버튼을 누르거나, 「깃발」을 켜고 누른다.</li>
  <li>주위에 그 수만큼 깃발이 설치된 숫자를 누르면 나머지 칸이 한 번에 열린다.</li>
</ul>`, `<ul>
  <li>数字は、まわり8マスに埋まった地雷の数。地雷のないマスをすべて開ければ勝ち。</li>
  <li>最初に開くマスとそのまわりには地雷がない。</li>
  <li>地雷のあるマスには旗を立てる。長押しするか、右ボタンを押すか、「旗」を入れてから押す。</li>
  <li>まわりにその数だけ旗が立った数字を押すと、残りのマスが一度に開く。</li>
</ul>`));

const FLAG = '<svg viewBox="0 0 20 20" aria-hidden="true"><path class="pole" d="M6 3v14"/><path class="cloth" d="M6.6 3.4 15.5 7l-8.9 3.6z"/></svg>';
const MINE = '<svg viewBox="0 0 20 20" aria-hidden="true"><path class="spike" d="M10 2.5v15M2.5 10h15M4.7 4.7l10.6 10.6M15.3 4.7 4.7 15.3"/><circle cx="10" cy="10" r="4.8"/></svg>';
const G = { st: null, flagging: false };
const S = solo({ id: 'mines', begin, resume, tick: (s) => { $('#clock').textContent = mmss(s); }, names: L(['쉬움', '보통', '어려움'], ['やさしい', 'ふつう', 'むずかしい']) });
const grid = $('#grid');

function begin(level) { G.flagging = false; G.st = S.open(level, E.newGame(E.SIZES[innerWidth >= 700 ? 'wide' : 'tall'][+level])); build(); }
function resume(st, level, sec) { G.flagging = false; G.st = S.open(level, st, sec); build(); }
function build() {
  const st = G.st;
  grid.style.setProperty('--cols', st.w);
  document.body.classList.toggle('broad', st.w > 20);
  grid.innerHTML = Array.from({ length: st.w * st.h }, (_, i) => `<i data-i="${i}"></i>`).join('');
  render();
}
function render() {
  const st = G.st;
  [...grid.children].forEach((el, i) => {
    const seen = st.seen[i], bad = st.over < 0;
    el.className = i === st.hit ? 'open hit' : seen ? `open n${st.num[i]}` : bad && st.flag[i] && !st.mine[i] ? 'wrong' : '';
    const want = i === st.hit || (bad && st.mine[i] && !st.flag[i]) ? MINE : st.flag[i] && !seen ? FLAG : seen && st.num[i] ? `${st.num[i]}` : '';
    if (el.dataset.v !== want) { el.innerHTML = want; el.dataset.v = want; }
  });
  $('#left').textContent = L(`남은 지뢰 ${E.left(st)}`, `残り ${E.left(st)}`);
  buttons($('#bar'), [
    [L('깃발', '旗'), () => { G.flagging = !G.flagging; render(); }, { on: G.flagging, off: !!st.over, tip: L('켜면 누를 때마다 깃발을 설치하거나 제거한다', '入れておくと、押すたびに旗を立てたり抜いたりする') }],
    [L('재시작', 'やり直す'), () => begin(S.level)],
    [L('새 판', '新しく'), S.menu],
  ]);
}
function act(i, flag) {
  const st = G.st;
  if (st.over || !(flag && !st.seen[i] ? E.mark(st, i) : E.dig(st, i))) return;
  if (st.mine) S.run(true);
  render();
  if (st.over) S.done(st.over > 0, { title: st.over > 0 ? L('성공', 'すべて見つけた') : L('지뢰를 밟았다', '地雷を踏んだ') });
  else S.keep(st);
}

/* 누르기: 길게 누르면 깃발 */
let hold = 0, eaten = false;
grid.addEventListener('pointerdown', (e) => {
  const el = e.target.closest('[data-i]');
  eaten = false;
  if (!el || e.button) return;
  const x = e.clientX, y = e.clientY;
  clearTimeout(hold);
  hold = setTimeout(() => { eaten = true; act(+el.dataset.i, true); if (navigator.vibrate) navigator.vibrate(12); }, 330);
  const off = (m) => { if (m.type !== 'pointermove' || Math.hypot(m.clientX - x, m.clientY - y) > 8) { clearTimeout(hold); for (const t of ['pointermove', 'pointerup', 'pointercancel']) removeEventListener(t, off); } };
  for (const t of ['pointermove', 'pointerup', 'pointercancel']) addEventListener(t, off);
});
grid.addEventListener('click', (e) => { const el = e.target.closest('[data-i]'); if (!el || eaten) { eaten = false; return; } act(+el.dataset.i, G.flagging); });
grid.addEventListener('contextmenu', (e) => { e.preventDefault(); const el = e.target.closest('[data-i]'); if (el && !eaten && e.pointerType !== 'touch') act(+el.dataset.i, true); });

window.mines = Object.assign(G, { act });
