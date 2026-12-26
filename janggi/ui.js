/* 장기 — 화면. 진행은 ../duel.js */
import * as E from './engine.js';
import { duel } from '../duel.js';
import { $, rules, choice } from '../kit.js';
import { piece, sizeOf } from './pieces.js';
import { drawPlate } from './plate.js';

const C = 42, PX = 26, PY = 24;

drawPlate($('#plate'));
rules(L(`<ul>
  <li>초가 먼저 둔다. 상대의 왕을 외통으로 몰면, 즉 장군을 피할 수 없게 하면 승리한다.</li>
  <li>왕과 사는 궁 안에서 선을 따라 한 칸. 졸과 병은 전방이나 좌우로 한 칸.</li>
  <li>차는 직선으로 거리 제한 없이 이동한다. 포는 포가 아닌 기물 하나를 넘어 이동하며, 포를 넘거나 잡을 수 없다.</li>
  <li>마는 직선으로 한 칸 간 뒤 대각선으로 한 칸, 상은 대각선으로 두 칸 이동한다. 경로에 다른 기물이 있으면 이동할 수 없다.</li>
  <li>차, 포, 졸은 궁 안의 대각선으로도 이동한다.</li>
  <li>장군이 아니면 한 수 쉴 수 있다. 쌍방이 연속으로 쉬면 점수로 판정한다.</li>
  <li>두 왕이 중간에 기물 없이 마주 보면 빅장이다. 바로 다음 수에 해소하지 않으면 점수로 판정한다.</li>
  <li>동일 국면이 3회 나오거나 ${E.QUIET}수 동안 잡은 기물이 없어도 점수로 판정한다.</li>
  <li>점수는 차 13, 포 7, 마 5, 상 3, 사 3, 졸 2. 후수인 한은 덤 1.5점을 받는다.</li>
</ul>`, `<ul>
  <li>楚が先に指す。相手の王を、どうしても逃げられないように詰ませれば勝ち。</li>
  <li>王と士は、宮の中で線に沿って1マス。卒と兵は、前か横に1マス。</li>
  <li>車はまっすぐどこまでも。包は、包以外の駒を一つ飛び越えてどこまでも進み、包を飛び越えることも取ることもできない。</li>
  <li>馬はまっすぐ1マスのあと斜めに1マス、象は斜めに2マス。途中に駒があれば進めない。</li>
  <li>車、包、卒・兵は、宮の中では斜めの線にも沿って進める。</li>
  <li>王手をかけられていなければ、一手休める。二人が続けて休むと点数で決める。</li>
  <li>二つの王が、間に何もなく向かい合うとビクチャン。すぐ次の手で解かなければ点数で決める。</li>
  <li>同じ局面が三回現れるか、${E.QUIET}手のあいだ駒を取らなくても、点数で決める。</li>
  <li>点数は車13、包7、馬5、象3、士3、卒・兵2。後手の漢は1.5点を足す。</li>
</ul>`));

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
  names: { 1: L('초', '楚'), '-1': L('한', '漢') },
  ai: new URL('./ai.js', import.meta.url).href,
  levels: L(['쉬움', '보통', '어려움'], ['やさしい', 'ふつう', 'むずかしい']),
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
  who: (st, s) => `<span class="took" aria-hidden="true">${took(st, s).map((v) => `<svg viewBox="-20 -20 40 40"><g transform="scale(${19 / sizeOf(Math.abs(v))})">${piece(v)}</g></svg>`).join('')}</span><span class="pt" data-tip="${s < 0 ? L('판 위의 기물 점수에 덤 1.5점을 더한 점수', '盤上の駒に1.5点を足した点数') : L('판 위의 기물 점수', '盤上の駒の点数')}">${E.points(st.b, s)}</span>`,
  msg(st) {
    if (E.inCheck(st.b, st.turn)) return `<span class="warn">${L('장군이다', '王手')}</span>`;
    if (st.bik) return `<span class="warn">${L('빅장이다. 해소하지 않으면 점수로 판정한다', 'ビクチャン。解かなければ点数で決める')}</span>`;
    return st.rested ? L('상대가 한 수 쉬었다', '相手が一手休んだ') : '';
  },
  acts: (st, G, move) => (st.bik && !E.inCheck(st.b, st.turn) ? [[L('점수 판정', '点数で決める'), () => move(E.PASS), { tip: L('빅장을 해소하지 않고 대국을 종료한다', 'ビクチャンを解かずに対局を終える') }]] : []),
  bar: (st, G) => [[L('한 수 쉼', '一手休む'), () => G.move(E.PASS), { off: G.busy || !!st.result || st.bik || E.inCheck(st.b, st.turn), tip: L('이동하지 않고 차례를 넘긴다', '動かさずに番を渡す') }]],
  log: (r) => (r.rest ? L('쉼', '休み') : `<span class="f">${E.HANJA[r.s][r.k]}</span> ${E.coord(r.from)}–${E.coord(r.to)}${r.cap ? ` ×<span class="f">${E.HANJA[-r.s][r.cap]}</span>` : ''}${r.check ? L(' 장군', ' 王手') : ''}`),
  over: (st) => (st.result.judged ? { body: `<ul class="toc"><li><span>${L('초', '楚')}</span><i></i><span>${E.points(st.b, 1)}</span></li><li><span>${L('한', '漢')} <small>${L('덤 1.5', '+1.5')}</small></span><i></i><span>${E.points(st.b, -1)}</span></li></ul>` } : {}),
  ready() {
    cho = choice($('#opts'), { name: L('초의 상차림', '楚'), key: 'janggi.cho', items: E.FORMS, or: 2 });
    han = choice($('#opts'), { name: L('한의 상차림', '漢'), key: 'janggi.han', items: E.FORMS, or: 2 });
    $('#opts').insertAdjacentHTML('beforeend', `<p class="hint">${L('궁의 왼쪽부터 놓는 순서. CPU는 자동 선택.', '馬と象を左から並べる順。CPUの分はCPUが選ぶ。')}</p>`);
  },
});
