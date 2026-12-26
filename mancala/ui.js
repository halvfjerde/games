/* 만칼라 — 화면. 진행은 ../duel.js. 구멍의 번호와 씨의 길은 engine.js */
import * as E from './engine.js';
import { duel } from '../duel.js';
import { $, rules, josa } from '../kit.js';
import { drawPlate } from './plate.js';

const W = 420, H = 214, X0 = 96, DX = 45.6, YT = 66, YB = 148;

drawPlate($('#plate'));
rules(L(`<ul>
  <li>자신의 여섯 구멍 중 하나를 선택해, 그 안의 씨앗을 시계 반대 방향으로 한 구멍에 하나씩 뿌린다. 자신의 창고(오른쪽)에도 넣고, 상대의 창고는 건너뛴다.</li>
  <li>마지막 씨앗이 자신의 창고에 들어가면 한 번 더 뿌린다.</li>
  <li>마지막 씨앗이 비어 있던 자신의 구멍에 들어가면, 그 씨앗과 맞은편 구멍의 씨앗을 모두 자신의 창고에 넣는다.</li>
  <li>한쪽의 여섯 구멍이 모두 비면 종료된다. 남은 씨앗은 그 구멍의 주인이 갖는다. 창고에 씨앗이 많은 쪽이 승리한다.</li>
</ul>`, `<ul>
  <li>自分の前の六つの穴から一つを選び、中の種を反時計回りに一つずつまく。自分の倉（右側）にも入れ、相手の倉は飛ばす。</li>
  <li>最後の種が自分の倉に入れば、もう一度まく。</li>
  <li>最後の種が空だった自分の穴に落ちれば、その種と向かいの穴の種をすべて自分の倉に入れる。</li>
  <li>どちらかの六つの穴がすべて空になれば終わり。残った種は、その穴の持ち主のものになる。倉の種が多いほうの勝ち。</li>
</ul>`));

/* 씨의 자리: 해바라기 씨처럼 가운데부터 돌려 놓는다 */
const seed = (k, r) => { const a = k * 2.39996, d = r * Math.sqrt((k + .5)); return `${(Math.cos(a) * d).toFixed(1)} ${(Math.sin(a) * d).toFixed(1)}`; };
const heap = (n, r, max) => Array.from({ length: Math.min(n, max) }, (_, k) => `<circle class="seed" transform="translate(${seed(k, r)})" r="3.9"/>`).join('');
/** 곳간에는 넷씩 아래부터 */
const sack = (n) => Array.from({ length: n }, (_, k) => `<circle class="seed" cx="${((k % 4) - 1.5) * 8.4}" cy="${56 - ((k / 4) | 0) * 8.6}" r="3.9"/>`).join('');
const NAME = { 1: L('선수', '先手'), '-1': L('후수', '後手') };

window.mancala = duel({
  id: 'mancala',
  names: NAME,
  ai: new URL('./ai.js', import.meta.url).href,
  levels: L(['쉬움', '보통', '어려움'], ['やさしい', 'ふつう', 'むずかしい']),
  setup: E.newGame, clone: E.clone, play: E.play,
  plain: ({ b, turn, ply }) => ({ b, turn, ply }),
  size: [W, H], cell: DX, ring: 23, pace: 900,
  points: (flip) => Array.from({ length: 14 }, (_, k) => {
    const i = flip ? (k + 7) % 14 : k;
    return i < 6 ? [X0 + i * DX, YB] : i === 6 ? [W - 44, H / 2] : i < 13 ? [X0 + (12 - i) * DX, YT] : [44, H / 2];
  }),
  grid: (_, P) => `<rect class="tray" x="8" y="16" width="${W - 16}" height="${H - 32}" rx="44"/>${P.map(([x, y], i) => (i % 7 === 6 ? `<rect class="pit" x="${x - 21}" y="42" width="42" height="${H - 84}" rx="21"/>` : `<circle class="pit" cx="${x}" cy="${y}" r="20.5"/>`)).join('')}`,
  icon: (s) => `<circle class="seed" r="15"/>${s < 0 ? '<circle class="eye" r="7"/>' : ''}`,
  piece(st, i, G) {
    const n = st.b[i], big = i % 7 === 6, k = G.fresh && st.last ? st.last.path.lastIndexOf(i) : -1;
    const up = (i > 6) !== (G.mode === 'w');   // 위쪽 구멍은 수를 위에
    return `<g${k >= 0 ? ` class="sown" style="animation-delay:${k * 60}ms"` : ''}>${big ? sack(n) : heap(n, 4.3, 14)}<text class="n" y="${big ? 80 : up ? -27 : 36}">${n}</text></g>`;
  },
  targets: (st, sel, G) => E.moves(st.b, st.turn).map((i) => ({ i, k: 'sel' })),
  tap: (st, sel, i) => (E.moves(st.b, st.turn).includes(i) ? { move: i } : {}),
  who: (st, s) => `<span class="pt">${st.b[E.store(s)]}</span>`,
  msg(st) {
    const l = st.last;
    if (st.again) return L(`창고에 도착했다. ${josa(NAME[st.turn], '이가')} 한 번 더`, `倉に届いた。${NAME[st.turn]}がもう一度`);
    return l && l.took ? L(`${NAME[-st.turn]} — 씨앗 ${l.took}개를 획득했다`, `${NAME[-st.turn]} — 種を${l.took}個取った`) : '';
  },
  log: (r) => `${L(`${(r.i % 7) + 1}번 구멍`, `${(r.i % 7) + 1}番の穴`)} (${r.n})${r.took ? ` +${r.took}` : ''}${r.again ? L(' 한 번 더', ' もう一度') : ''}`,
});
