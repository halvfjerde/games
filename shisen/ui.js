/* 사천성 — 화면. 같은 패 둘을 차례로 누른다 */
import * as E from './engine.js';
import { face, nameOf } from './tiles.js';
import { solo, mmss } from '../solo.js';
import { $, $$, FAST, rules, buttons } from '../kit.js';
import { drawPlate } from './plate.js';

drawPlate($('#plate'));
rules(L(`<ul>
  <li>같은 패 둘을 선택해 제거한다. 모두 제거하면 승리한다.</li>
  <li>두 패를 빈칸만 통과하는 선으로, 두 번 이하로 꺾어 연결할 수 있어야 한다. 선은 판의 바깥을 통과해도 된다.</li>
  <li>연결할 수 있는 짝이 하나도 없으면 남은 패를 자동으로 다시 섞는다.</li>
  <li>처음의 배열에는 반드시 끝까지 풀 수 있는 방법이 있다.</li>
</ul>`, `<ul>
  <li>同じ牌を二つ選んで取り除く。すべて取り除けば勝ち。</li>
  <li>二つの間を、空いた所だけを通る線で、二回まで曲げて結べなければならない。線は盤の外側を回ってもよい。</li>
  <li>結べる組が一つもなければ、残りの牌を自動で混ぜ直す。</li>
  <li>最初の盤面には、必ず最後まで解ける道がある。</li>
</ul>`));

const SIZE = [[8, 8], [8, 11], [10, 12]];
const G = { st: null, hist: [], sel: -1, busy: false };
const S = solo({ id: 'shisen', begin, resume, tick: (s) => { $('#clock').textContent = mmss(s); }, names: L(['쉬움', '보통', '어려움'], ['やさしい', 'ふつう', 'むずかしい']) });

function open(st, level, sec) { G.hist = []; G.sel = -1; G.busy = false; G.st = S.open(level, st, sec); if (sec) S.run(true); build(); render(); }
/** 가로가 긴 화면에서는 판을 눕힌다 */
function begin(level) { const [a, b] = SIZE[level], wide = innerWidth > innerHeight; open(E.deal(wide ? b : a, wide ? a : b), level, 0); }
function resume(st, level, sec) { open(st, level, sec); }

function build() {
  const { w, h } = G.st;
  $('#wall').style.cssText = `--cols:${w};--rows:${h}`;
  document.body.classList.toggle('wide', w > h);
  $('#wall').innerHTML = `${Array.from({ length: w * h }, (_, i) => `<button type="button" data-i="${i}" style="--c:${i % w};--r:${(i / w) | 0}"></button>`).join('')}<svg id="wire" viewBox="0 0 ${w * 30} ${h * 39}" aria-hidden="true"></svg>`;
}
function render() {
  const st = G.st;
  $$('#wall button').forEach((el, i) => {
    const k = st.b[i];
    el.hidden = k < 0;
    if (k >= 0 && el.dataset.k !== `${k}`) { el.dataset.k = k; el.setAttribute('aria-label', nameOf(k)); el.innerHTML = `<svg viewBox="0 0 30 39" aria-hidden="true">${face(k)}</svg>`; }
    el.classList.toggle('on', i === G.sel);
  });
  $('#left').textContent = L(`남은 패 ${st.left}`, `残り ${st.left}`);
  buttons($('#bar'), [
    [L('무르기', '戻す'), undo, { off: !G.hist.length || G.busy }],
    [L('힌트', 'ヒント'), hint, { off: !st.left || G.busy, tip: L('제거할 수 있는 짝을 표시한다', '取り除ける組を示す') }],
    [L('섞기', '混ぜる'), () => mix(), { off: !st.left || G.busy, tip: L('남은 패를 다시 섞는다', '残りの牌を混ぜ直す') }],
    [L('새 판', '新しく'), S.menu],
  ]);
}
const wire = (path) => { $('#wire').innerHTML = path ? `<path d="M${path.map(([r, c]) => `${Math.min(G.st.w * 30 + 8, Math.max(-8, c * 30 + 15))} ${Math.min(G.st.h * 39 + 8, Math.max(-8, r * 39 + 19.5))}`).join('L')}"/>` : ''; };
const wait = (ms) => new Promise((r) => setTimeout(r, FAST ? 0 : ms));
const cell = (i) => $(`#wall [data-i="${i}"]`);
const save = () => { G.hist.push(E.clone(G.st)); if (G.hist.length > 200) G.hist.shift(); S.run(true); };

async function press(i) {
  const st = G.st;
  if (G.busy || st.b[i] < 0) return;
  S.run(true);
  if (G.sel < 0 || G.sel === i) { G.sel = G.sel === i ? -1 : i; return render(); }
  const a = G.sel;
  if (st.b[a] !== st.b[i]) { G.sel = i; return render(); }
  if (!E.link(st, a, i)) {
    G.sel = i; render();
    for (const x of [a, i]) cell(x).animate([{ transform: 'none' }, { transform: 'translateX(-3px)' }, { transform: 'translateX(3px)' }, { transform: 'none' }], 180);
    return;
  }
  save();
  G.busy = true; G.sel = -1;
  for (const x of [a, i]) cell(x).classList.add('out');
  wire(E.take(st, a, i));
  await wait(260);
  if (G.st !== st) return;
  wire(null); G.busy = false;
  for (const x of [a, i]) cell(x).classList.remove('out');
  render();
  if (!st.left) { G.hist = []; return S.done(true, { title: L('전부 제거', 'すべて取り除いた') }); }
  S.keep(st);
  if (!E.pair(st)) mix(true);
}
function mix(auto = false) {
  if (!auto) save();
  E.mix(G.st);
  G.sel = -1;
  S.keep(G.st);
  render();
  if (auto) { $('#left').textContent = L('연결할 짝이 없어 다시 섞었다', '結べる組がないので混ぜ直した'); G.hist = []; }
  $('#wall').animate([{ opacity: .2 }, { opacity: 1 }], 260);
}
function hint() {
  const p = E.pair(G.st);
  G.sel = -1; render();
  if (p) for (const i of p) { cell(i).classList.add('tip'); setTimeout(() => cell(i) && cell(i).classList.remove('tip'), 1100); }
}
function undo() { if (!G.hist.length || G.busy) return; G.st = G.hist.pop(); G.sel = -1; S.keep(G.st); render(); }
$('#wall').addEventListener('pointerdown', (e) => { const b = e.target.closest('button'); if (b && !e.button) { e.preventDefault(); press(+b.dataset.i); } });
$('#wall').addEventListener('keydown', (e) => { const b = e.target.closest('button'); if (b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); press(+b.dataset.i); } });
window.shisen = G;
