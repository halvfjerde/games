/* 쇼기 — 화면. 진행은 ../duel.js */
import * as E from './engine.js';
import { duel } from '../duel.js';
import { $, rules } from '../kit.js';
import { piece } from './pieces.js';
import { drawPlate } from './plate.js';

const C = 42, D = 43, PX = 14, PY = 20;

drawPlate($('#plate'));
rules(L(`<ul>
  <li>선수(先手)가 먼저 둔다. 상대의 왕을 어떻게 해도 피할 수 없게 몰면(외통) 이긴다.</li>
  <li>步는 앞으로 한 칸. 香은 앞으로 끝까지. 桂는 두 칸 앞의 양옆으로 뛰어넘는다.</li>
  <li>銀은 앞과 네 대각선으로 한 칸. 金은 앞뒤와 양옆, 앞쪽 대각선으로 한 칸.</li>
  <li>角은 대각선으로, 飛는 곧게 끝까지. 王은 어느 쪽으로든 한 칸.</li>
  <li>승격: 상대 쪽 세 줄에 들어가거나, 그 안에서 움직이거나, 나올 때 말을 뒤집을 수 있다. 步·香·桂·銀은 金처럼 움직이고, 角과 飛는 제 움직임에 王의 한 칸이 더해진다.</li>
  <li>잡은 말은 손에 들었다가, 제 차례에 빈칸 어디에든 놓을 수 있다. 놓을 때는 뒤집지 않은 면으로.</li>
  <li>제 步가 이미 있는 세로줄에는 步를 놓지 못한다. 놓은 步로 바로 외통을 주지도 못한다.</li>
  <li>같은 모양이 네 번 나오면 비긴다. 그동안 줄곧 장군을 부른 쪽이 있으면 그쪽이 진다.</li>
</ul>`, `<ul>
  <li>先手から指す。相手の玉を詰ませれば勝ち。</li>
  <li>歩は前に1マス。香は前にどこまでも。桂は2マス前の左右へ飛び越える。</li>
  <li>銀は前と斜め四方に1マス。金は前後左右と斜め前に1マス。</li>
  <li>角は斜めに、飛は縦横にどこまでも。玉はどの向きにも1マス。</li>
  <li>成り：相手側の三段に入るとき、その中で動くとき、出るときに裏返せる。歩・香・桂・銀は金の動きになり、角と飛はもとの動きに玉の動きが加わる。</li>
  <li>取った駒は持ち駒になり、自分の番に空いたマスのどこにでも打てる。打つときは表のまま。</li>
  <li>自分の歩がある筋には歩を打てない（二歩）。打った歩で詰ませることもできない（打ち歩詰め）。</li>
  <li>同じ局面が四回現れれば引き分け（千日手）。そのあいだ王手を続けたほうがいれば、そのほうの負け。</li>
</ul>`));

const holds = (st, s) => [7, 6, 5, 4, 3, 2, 1].filter((k) => st.hand[s > 0 ? 0 : 1][k]);
let up = 1;   // 화면에서 위를 보는 편

window.shogi = duel({
  id: 'shogi',
  names: { 1: L('선수', '先手'), '-1': L('후수', '後手') },
  ai: new URL('./ai.js', import.meta.url).href,
  levels: L(['쉬움', '보통', '어려움'], ['やさしい', 'ふつう', 'むずかしい']),
  setup: ({ mode }) => { up = mode === 'w' ? -1 : 1; return E.newGame(); },
  clone: E.clone, play: E.play,
  plain: ({ b, hand, turn, ply }) => ({ b, hand, turn, ply }),
  size: [C * 9 + PX * 2 + 6, D * 9 + PY + 12], cell: C, ring: 21.5,
  points: (flip) => Array.from({ length: E.CELLS }, (_, i) => { const k = flip ? 80 - i : i; return [PX + (k % 9 + .5) * C, PY + (((k / 9) | 0) + .5) * D]; }),
  grid(flip) {
    const x = (c) => PX + c * C, y = (r) => PY + r * D;
    let s = '';
    for (let k = 1; k < 9; k++) s += `<line x1="${x(0)}" y1="${y(k)}" x2="${x(9)}" y2="${y(k)}"/><line x1="${x(k)}" y1="${y(0)}" x2="${x(k)}" y2="${y(9)}"/>`;
    s += `<rect class="edge" x="${x(0)}" y="${y(0)}" width="${9 * C}" height="${9 * D}"/>`;
    for (const r of [3, 6]) for (const c of [3, 6]) s += `<circle class="star" cx="${x(c)}" cy="${y(r)}" r="2.6"/>`;
    for (let k = 0; k < 9; k++) s += `<text class="coord" x="${x(k + .5)}" y="${PY - 7}">${flip ? k + 1 : 9 - k}</text><text class="coord" x="${x(9) + 10}" y="${y(k + .5) + 4}">${'一二三四五六七八九'[flip ? 8 - k : k]}</text>`;
    return s;
  },
  icon: (s) => piece(s * E.OU, true),
  piece: (st, i) => (st.b[i] ? piece(st.b[i], st.b[i] * up > 0) : ''),
  marks(st, P) {
    if (st.result && !st.result.winner) return '';
    if (!E.inCheck(st)) return '';
    const [x, y] = P[E.king(st.b, st.turn)];
    return `<circle class="danger" cx="${x}" cy="${y}" r="22"/>`;
  },
  targets(st, sel) {
    if (sel == null) return [];
    if (sel.moves) return [{ i: sel.to, k: 'sel' }];
    return [...(typeof sel === 'number' ? [{ i: sel, k: 'sel' }] : []), ...Object.keys(E.targets(st, sel)).map((i) => ({ i: +i, k: st.b[i] ? 'hit' : 'to' }))];
  },
  tap(st, sel, i) {
    const ms = sel == null || sel.moves ? null : E.targets(st, sel)[i];
    if (ms) return ms.length > 1 ? { sel: { moves: ms, to: i } } : { move: ms[0] };
    return st.b[i] * st.turn > 0 && i !== sel ? { sel: i } : {};
  },
  pick: (st, sel, k) => (sel === k ? null : k),
  who(st, s) {
    const mine = st.turn === s && !st.result, h = st.hand[s > 0 ? 0 : 1];
    return `<span class="held">${holds(st, s).map((k) => {
      const inner = `<svg viewBox="-20 -20 40 40" aria-hidden="true">${piece(s * k, s * up > 0)}</svg>${h[k] > 1 ? `<small>${h[k]}</small>` : ''}`;
      return mine ? `<button type="button" data-pick="h${k}" aria-label="${E.FACE[k]} ${h[k]}"${window.shogi && window.shogi.sel === `h${k}` ? ' class="on"' : ''}>${inner}</button>` : `<span>${inner}</span>`;
    }).join('')}</span>`;
  },
  msg(st, sel) {
    if (sel && sel.moves) return L('뒤집을까?', '成りますか');
    if (typeof sel === 'string') return L('놓을 빈칸을 고른다', '打つマスを選ぶ');
    return !st.result && E.inCheck(st) ? `<span class="warn">${L('장군이다', '王手')}</span>` : '';
  },
  acts: (st, G, move) => (G.sel && G.sel.moves ? G.sel.moves.slice().sort((a, b) => b - a).map((m) => [m >= E.UP ? L('뒤집는다', '成る') : L('그대로', '成らない'), () => move(m), { cls: m >= E.UP ? 'primary' : '' }]) : []),
  log: (r) => `<span class="f">${r.text}</span>`,
});
