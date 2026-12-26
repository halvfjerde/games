/* 윷놀이 — 화면. 진행은 ../duel.js */
import * as E from './engine.js';
import { duel } from '../duel.js';
import { $, rules, stone } from '../kit.js';
import { drawPlate } from './plate.js';

const S = 400, A = 44, Z = S - A, M = S / 2;

drawPlate($('#plate'));
rules(L(`<ul>
  <li>윷가락 넷을 던져 젖혀진 수만큼 이동한다. 도 1, 개 2, 걸 3, 윷 4, 모 5. 표시가 있는 가락만 젖혀지면 뒷도로, 한 칸 후퇴한다.</li>
  <li>말은 오른쪽 아래의 출발점에서 나와 시계 반대 방향으로 이동한다. 모퉁이나 중앙에 멈추면 다음에는 지름길로 간다.</li>
  <li>윷이나 모가 나오면 한 번 더 던진다. 나온 결과는 모아 두었다가 원하는 말에 나누어 사용한다.</li>
  <li>상대의 말이 있는 자리에 도착하면 잡아서 출발점으로 돌려보내고, 한 번 더 던진다.</li>
  <li>자신의 말이 있는 자리에 도착하면 업는다. 업은 말은 함께 이동한다.</li>
  <li>출발점을 지나면 완주한다. 말 넷이 먼저 완주하면 승리한다.</li>
</ul>`, `<ul>
  <li>四本の棒を投げ、平らな面が上になった数だけ進む。ト1、ケ2、コル3、ユッ4、モ5。印のある棒だけが平らなら後ろトで、一つ下がる。</li>
  <li>馬は右下の出発点から出て、反時計回りに進む。角か真ん中に止まると、次からは近道に入る。</li>
  <li>ユッかモが出たら、もう一度投げる。出た目はためておき、どの馬にでも分けて使える。</li>
  <li>相手の馬がいる所に止まると、捕まえて最初に戻し、もう一度投げる。</li>
  <li>自分の馬がいる所に止まると重なり、そのあとは一緒に動く。</li>
  <li>出発点を通り過ぎれば上がり。四つとも先に上がったほうの勝ち。</li>
</ul>`));

const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const HOME = [Z, Z], MO = [Z, A], BACK = [A, A], JJI = [A, Z], MID = [M, M];
const SPOT = Array.from({ length: 30 }, (_, i) => (i < 5 ? mix(HOME, MO, i / 5) : i < 10 ? mix(MO, BACK, (i - 5) / 5) : i < 15 ? mix(BACK, JJI, (i - 10) / 5) : i < 20 ? mix(JJI, HOME, (i - 15) / 5)
  : i === 20 ? [-99, -99] : i === 23 ? MID : i < 23 ? mix(MO, MID, (i - 20) / 3) : i < 26 ? mix(MID, JJI, (i - 23) / 3) : i < 28 ? mix(BACK, MID, (i - 25) / 3) : mix(MID, HOME, (i - 27) / 3)));
const BIG = [0, 5, 10, 15, 23];
/** 말. 업었으면 겹쳐 놓고 수를 적는다 */
const man = (s, n = 1) => (n > 1 ? `<g transform="translate(0 3.6)">${stone(s, 15)}</g>` : '') + stone(s, 15, n > 1 ? `<text class="many" dy="5.4">${n}</text>` : '');
/** 윷가락. 젖혀지면 평평한 흰 면(하나에는 뒷도 표), 엎어지면 둥근 등에 × 셋 */
const stick = (flat, first) => (flat ? `<rect class="flat" x="-7" y="-24" width="14" height="48" rx="6"/>${first ? '<circle class="mark" r="2.6"/>' : ''}`
  : `<rect class="round" x="-7" y="-24" width="14" height="48" rx="6"/><path class="cut" d="M-3-14l6 6m0-6l-6 6M-3-3l6 6m0-6l-6 6M-3 8l6 6m0-6l-6 6"/>`);
const count = (st, p) => { const o = [0, 0]; for (const d of [0, 1]) for (const m of st.men[d]) if (m.p === p) o[d]++; return o; };
const pool = (st) => st.pool.map((n) => E.NAME[n]).join(' ');
const steps = (st, from) => E.moves(st).filter((m) => m.from === from).map((m) => ({ ...m, to: E.walk(from, st.men[E.side(st.turn)].find((x) => x.p === from).v, m.n).p }));
const NAME = { 1: L('흑', '黒'), '-1': L('백', '白') };

window.yut = duel({
  id: 'yut', luck: true, pace: 1000,
  names: NAME,
  ai: new URL('./ai.js', import.meta.url).href,
  levels: L(['쉬움', '보통', '어려움'], ['やさしい', 'ふつう', 'むずかしい']),
  setup: E.newGame, clone: E.clone, play: E.play,
  plain: ({ men, turn, ply, rolls, pool: p, result }) => ({ men, turn, ply, rolls, pool: p, result, log: [] }),
  size: [S, S], cell: 48, ring: 19,
  points: () => SPOT,
  grid: () => `<path class="way" d="M${Z} ${Z}V${A}H${A}V${Z}ZM${Z} ${A}L${A} ${Z}M${A} ${A}L${Z} ${Z}"/>${SPOT.map(([x, y], i) => (i === 20 ? '' : `<circle class="spot" cx="${x}" cy="${y}" r="${BIG.includes(i) ? 19 : 8}"/>${BIG.includes(i) ? `<circle class="spot" cx="${x}" cy="${y}" r="8"/>` : ''}`)).join('')}<text class="home" x="${Z}" y="${Z + 37}">${L('출발', '出発')}</text>`,
  icon: (s) => stone(s),
  piece(st, i) { const [a, z] = count(st, i); return a ? man(1, a) : z ? man(-1, z) : ''; },
  marks(st, P, G) {
    const k = st.sticks;
    if (!k) return '';
    const fresh = G.fresh && st.last && st.last.t === 'throw';
    return `<g transform="translate(${M} ${M + 98})">${k.flat.map((f, i) => `<g transform="translate(${(i - 1.5) * 20} 0)"><g${fresh ? ` class="tossed" style="animation-delay:${i * 50}ms"` : ''}>${stick(f, !i)}</g></g>`).join('')}</g><text class="call" x="${M}" y="${M - 74}">${E.NAME[k.n]}</text>`;
  },
  targets(st, sel) {
    if (st.rolls || sel == null) return st.rolls ? [] : [...new Set(E.moves(st).map((m) => m.from))].filter((p) => p >= 0).map((i) => ({ i, k: 'sel' }));
    const from = sel === 'new' ? -1 : sel, out = from >= 0 ? [{ i: from, k: 'sel' }] : [];
    return [...out, ...steps(st, from).filter((m) => m.to !== E.OUT).map((m) => ({ i: m.to, k: count(st, m.to)[E.side(-st.turn)] ? 'hit' : 'to' }))];
  },
  tap(st, sel, i) {
    if (st.rolls) return {};
    if (sel != null) { const m = steps(st, sel === 'new' ? -1 : sel).find((x) => x.to === i); if (m) return { move: { t: 'go', from: m.from, n: m.n } }; }
    return count(st, i)[E.side(st.turn)] && i !== sel ? { sel: i } : {};
  },
  pick: (st, sel, v) => (sel === v ? null : v),
  who(st, s) {
    const [wait, out] = [-1, E.OUT].map((p) => st.men[E.side(s)].filter((m) => m.p === p).length);
    const can = st.turn === s && E.moves(st).some((m) => m.from < 0), on = window.yut && window.yut.sel === 'new';
    const men = `<span class="line-up" aria-hidden="true">${`<i class="${s > 0 ? 'a' : 'z'}"></i>`.repeat(wait)}</span>`;
    return `${wait ? (can ? `<button type="button" class="tray${on ? ' on' : ''}" data-pick="new" data-tip="${L('새 말을 출발시킨다', '新しい馬を出す')}">${men}${L('새 말', '新しい馬')}</button>` : `<span class="tray">${men}</span>`) : ''}<span class="pt">${out}<small>${L('완주', '上がり')}</small></span>`;
  },
  msg(st, sel, G) {
    const name = NAME[st.turn];
    if (st.note) return st.note;
    if (st.rolls) return st.pool.length ? L(`${name} — 한 번 더 던진다`, `${name} — もう一度投げる`) : L(`${name}의 차례`, `${name}の番`);
    return sel == null ? L(`${name} — 이동할 말을 선택한다`, `${name} — 動かす馬を選ぶ`) : L('도착할 자리를 선택한다', '行き先を選ぶ');
  },
  acts(st, G, move) {
    if (st.rolls) return [[L('윷 던지기', '棒を投げる'), () => move({ t: 'throw' }), { cls: 'primary' }]];
    if (G.sel == null) return [];
    return steps(st, G.sel === 'new' ? -1 : G.sel).filter((m) => m.to === E.OUT).slice(0, 1).map((m) => [L(`완주 (${E.NAME[m.n]})`, `上がる（${E.NAME[m.n]}）`), () => move({ t: 'go', from: m.from, n: m.n }), { cls: 'primary' }]);
  },
  info: (st) => pool(st) || ' ',
  log: (r) => (r.go == null ? E.NAME[r.n] : `${E.NAME[r.go]} → ${r.to === E.OUT ? L('완주', '上がり') : r.from < 0 ? L('새 말', '新しい馬') : L('이동', '移動')}${r.caught ? L(' 잡음', ' 捕まえた') : ''}`),
  over: (st) => ({ sub: L(`${E.home(st, 1)} 대 ${E.home(st, -1)}`, `${E.home(st, 1)}対${E.home(st, -1)}`) }),
});
