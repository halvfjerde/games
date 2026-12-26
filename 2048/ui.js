/* 2048 — 화면. 밀거나 화살표를 누른다 */
import * as E from './engine.js';
import { solo, mmss } from '../solo.js';
import { $, FAST, store, rules, buttons } from '../kit.js';
import { drawPlate } from './plate.js';

drawPlate($('#plate'));
rules(L(`<ul>
  <li>판을 밀면 모든 칸이 그쪽 끝까지 미끄러진다. 같은 수 둘이 부딪치면 하나로 합쳐진다.</li>
  <li>한 번 밀 때마다 빈칸에 2나 4가 하나 생긴다.</li>
  <li>2048을 만들면 이긴다. 그 뒤로도 이어서 할 수 있다.</li>
  <li>빈칸이 없고 합칠 것도 없으면 끝난다.</li>
</ul>`, `<ul>
  <li>盤を押しやると、すべてのマスがその端まで滑る。同じ数が二つぶつかると一つに合わさる。</li>
  <li>一度動かすたびに、空いたマスに2か4が一つ現れる。</li>
  <li>2048を作れば勝ち。そのあとも続けられる。</li>
  <li>空いたマスがなく、合わせられる数もなければ終わり。</li>
</ul>`));

const G = { st: null, hist: [], busy: false };
const S = solo({ id: '2048', begin, resume, tick: (s) => { $('#clock').textContent = mmss(s); }, names: { 4: '4 × 4', 5: '5 × 5' } });
const best = () => store.get(`2048.top.${G.st.n}`, 0);
const els = new Map();

function open(st, level, sec) { G.hist = []; G.st = S.open(level, st, sec); els.clear(); $('#tiles').innerHTML = ''; $('#field').style.setProperty('--n', st.n); $('#cells').innerHTML = '<i></i>'.repeat(st.n * st.n); render(); }
function begin(level) { open(E.newGame(+level), level, 0); }
function resume(st, level, sec) { open(st, level, sec); }

/** 칸마다 하나의 요소를 두고 자리만 옮긴다 (미끄러지는 것은 CSS) */
function render(r = null) {
  const st = G.st, live = new Set();
  st.b.forEach((t, i) => {
    if (!t) return;
    live.add(t.id);
    let el = els.get(t.id);
    if (!el) { el = document.createElement('b'); el.innerHTML = '<span></span>'; if (r) el.className = 'new'; els.set(t.id, el); $('#tiles').append(el); }
    el.style.setProperty('--x', i % st.n); el.style.setProperty('--y', (i / st.n) | 0);
    const s = el.firstChild;
    if (s.textContent !== `${t.v}`) {
      s.textContent = t.v;
      const k = Math.log2(t.v);
      el.style.setProperty('--k', `${Math.min(100, k * 9)}%`); el.style.setProperty('--d', `${Math.max(0, k - 11) * 14}%`);
      el.dataset.dark = k > 7; el.dataset.len = `${t.v}`.length;
      if (r && r.made.includes(t.id)) { s.classList.remove('grown'); void s.offsetWidth; s.classList.add('grown'); }
    }
  });
  for (const [id, el] of els) {
    if (live.has(id)) continue;
    els.delete(id);
    const g = r && r.gone.find((x) => x.id === id);
    if (!g) { el.remove(); continue; }
    el.classList.add('gone'); el.style.setProperty('--x', g.to % st.n); el.style.setProperty('--y', (g.to / st.n) | 0);
    setTimeout(() => el.remove(), FAST ? 0 : 130);
  }
  if (st.score > best()) store.set(`2048.top.${st.n}`, st.score);
  $('#score').innerHTML = `${L('점수', '点数')} <b>${st.score}</b>`;
  $('#topScore').innerHTML = `${L('최고', '最高')} <b>${best()}</b>`;
  buttons($('#bar'), [
    [L('무르기', '戻す'), undo, { off: !G.hist.length }],
    [L('새 판', '新しく'), S.menu],
  ]);
}
const table = () => `<ul class="toc"><li><span>${L('점수', '点数')}</span><i></i><span>${G.st.score}</span></li><li><span>${L('최고', '最高')}</span><i></i><span>${best()}</span></li></ul>`;
function push(d) {
  if (!G.st || G.st.over || !$('#modal').hidden) return;
  const was = E.clone(G.st), r = E.push(G.st, d);
  if (!r) return;
  G.hist.push(was);
  if (G.hist.length > 100) G.hist.shift();
  S.run(true);
  const top = !was.won && E.top(G.st) >= 2048;
  if (top) G.st.won = true;
  render(r);
  if (G.st.over) S.done(false, { title: L('더 밀 수 없다', 'もう動かせない'), body: table(), again: G.st.won });
  else if (top) { S.done(true, { title: '2048', sub: L('판 보기를 누르면 이어서 할 수 있다', '「盤面を見る」で続けられる'), body: table() }); S.keep(G.st); } else S.keep(G.st);
}
function undo() { if (!G.hist.length) return; G.st = G.hist.pop(); S.keep(G.st); render(); }

document.addEventListener('keydown', (e) => {
  const d = { ArrowLeft: 0, ArrowUp: 1, ArrowRight: 2, ArrowDown: 3 }[e.key];
  if (d == null || !document.body.classList.contains('playing')) return;
  e.preventDefault();
  push(d);
});
// 어디서든 밀면 된다. 손을 떼기 전에, 충분히 움직였을 때 바로
let from = null;
$('#swipe').addEventListener('pointerdown', (e) => { if (!e.target.closest('button')) from = { x: e.clientX, y: e.clientY, id: e.pointerId }; });
addEventListener('pointermove', (e) => {
  if (!from || e.pointerId !== from.id) return;
  const x = e.clientX - from.x, y = e.clientY - from.y;
  if (Math.max(Math.abs(x), Math.abs(y)) < 28) return;
  from = null;
  push(Math.abs(x) > Math.abs(y) ? (x < 0 ? 0 : 2) : y < 0 ? 1 : 3);
});
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => { from = null; });
window.g2048 = G;
G.push = push;
