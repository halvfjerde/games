/*
 * 두 사람이 두는 판놀이의 진행: 차례, 무르기, CPU, 기록, 판의 그림과 누르기.
 * 놀이마다 다른 것은 def 로 받는다. 편은 1 (먼저 두는 쪽) 과 −1.
 *
 *   names: { 1: '흑', '-1': '백' }
 *   ai: ai.js 의 온전한 주소 (choose(st, { ms, level }) → { move })
 *   levels: CPU 의 세기 (없으면 묻지 않는다)
 *   setup({ mode, human }) → 새 판의 상태 { turn, ply, result, last, log }     clone(st)     play(st, move)
 *   size: [폭, 높이]   cell: 누르는 칸의 크기   points(flip) → 점마다 [x, y]   grid(flip) → 선과 좌표
 *   piece(st, i, G) → 그 점에 놓인 것 (없으면 '')     icon(편) → 이름 옆의 작은 그림
 *   tap(st, sel, i) → { move } | { sel }       targets(st, sel) → [{ i, k }]  k: to 갈 곳 · hit 잡을 것 · sel 고른 것
 *   place: 놓기만 하는 놀이. 칸이 작은 화면에서는 한 번 눌러 자리를 보고 한 번 더 눌러 놓는다
 *   pick(st, sel, 값) → 새 sel: 이름 줄의 [data-pick] 을 눌렀을 때 (든 말, 기다리는 말). luck: 운이 있는 놀이라 무르지 않는다. pace: CPU 가 한 수마다 쉬는 때
 *   last: { from, to } 방금 둔 수. path 가 있으면 그 점들을 지나서, fall 이면 위에서 떨어져 온다
 *   선택: marks(st) 더 그릴 표시, who(st, 편) 이름 옆의 수, msg(st, sel, G) 알림, acts(st, G) 놀이만의 단추,
 *         info(st) 오른쪽 작은 글자, log(기록 한 줄), over(st, G) → { sub, body }
 */
import { $, $$, FAST, wait, touch, josa, store, show, starts, choice, buttons, modal, closeModal, tsReload, sideIcon, thinker } from './kit.js';

const THINK = FAST ? 60 : 900;      // CPU 가 생각하는 시간
const MIN_CPU = FAST ? 0 : 450;     // 너무 빨리 두면 무엇을 두었는지 놓치므로
const SMALL = 34;                   // 칸이 이보다 작으면 두 번 눌러 놓는다 (px)

export function duel(def) {
  const G = {
    mode: 'b',        // 'b' 사람이 먼저, 'w' 사람이 나중, '2' 둘이서
    st: null, sel: null, busy: false,
    hist: [],         // 무르기: 사람이 두기 전의 상태들
    token: 0,         // 새 판·무르기 뒤에 늦게 온 CPU 의 수를 버리기 위해
    fresh: false,     // 방금 둔 수를 움직여 보일 것인가
    logOpen: false,
  };
  const name = (s) => def.names[s];
  const human = (s) => G.mode === '2' || (G.mode === 'b' ? s === 1 : s === -1);
  const flip = () => G.mode === 'w';
  const canAct = () => !!G.st && !G.st.result && !G.busy && human(G.st.turn);
  const board = $('#board');
  let P = [], twice = false;
  const think = def.ai && thinker(def.ai);
  const level = def.levels ? choice($('#opts'), { name: 'CPU', key: `${def.id}.level`, items: def.levels, or: 1 }) : () => 2;

  /* ── 판의 그림 ── */
  function build() {
    const [W, H] = def.size, c = def.cell / 2;
    P = def.points(flip());
    board.setAttribute('viewBox', `0 0 ${W} ${H}`);
    board.innerHTML = `<g class="grid">${def.grid(flip(), P)}</g><g id="gMarks"></g><g id="gPieces"></g><g id="gTargets"></g><g id="gHits">${
      P.map(([x, y], i) => `<rect class="hit" data-i="${i}" x="${x - c}" y="${y - c}" width="${2 * c}" height="${2 * c}"/>`).join('')}</g>`;
    twice = def.place && touch.matches && board.getBoundingClientRect().width / W * def.cell < SMALL;
  }
  const put = (i, inner, cls = '') => `<g class="${cls}" transform="translate(${P[i][0]} ${P[i][1]})">${inner}</g>`;

  function draw() {
    const st = G.st, last = st.last, ring = def.ring || 21;
    let m = def.marks ? def.marks(st, P, G) : '';
    if (last) {
      if (P[last.to]) m += put(last.to, `<circle class="last" r="${ring}"/>`);
      if (P[last.from]) m += put(last.from, '<rect class="from" x="-4.5" y="-4.5" width="9" height="9"/>');
    }
    $('#gMarks').innerHTML = m;
    const turned = new Set(G.fresh && last && last.turned || []);
    let s = '';
    for (let i = 0; i < P.length; i++) {
      const inner = def.piece(st, i, G);
      if (!inner) continue;
      const cls = !G.fresh || !last ? '' : i === last.to ? (last.from != null ? 'moved' : 'pop') : turned.has(i) ? 'turned' : '';
      s += put(i, `<g class="${cls}">${inner}</g>`);
    }
    $('#gPieces').innerHTML = s;
    // 미끄러지는 움직임
    const mv = $('#gPieces .moved');
    if (mv && !FAST) {
      const [tx, ty] = P[last.to], way = [last.from, ...(last.path || [last.to])].filter((i) => P[i]);
      mv.animate(way.map((i) => ({ transform: `translate(${P[i][0] - tx}px, ${P[i][1] - ty}px)` })), { duration: last.path ? 130 * way.length : 300, easing: last.path ? 'linear' : 'cubic-bezier(.3, .7, .3, 1)' });
    }
    const dn = last && last.fall && $('#gPieces .pop');
    if (dn && !FAST) dn.animate([{ transform: `translateY(${-P[last.to][1]}px)`, opacity: 1 }, { transform: 'none', opacity: 1 }], { duration: 180 + P[last.to][1] * .7, easing: 'cubic-bezier(.5, 0, .9, .6)' });
    G.fresh = false;
    // 고른 것과 갈 수 있는 곳
    const ts = canAct() ? def.targets(st, G.sel, G) : [];
    const can = new Set(ts.filter((t) => t.k !== 'sel').map((t) => t.i));
    $('#gTargets').innerHTML = ts.map(({ i, k }) => (k === 'to' ? put(i, `<circle class="to" r="${def.dot || 5.4}"/>`) : k === 'hit' ? put(i, `<circle class="hitme" r="${ring}"/>`) : k === 'sel' ? put(i, `<circle class="sel" r="${ring}"/>`) : '')).join('')
      + (twice && G.sel != null && canAct() ? put(G.sel, `<g class="ghost">${def.icon(st.turn)}</g><circle class="sel" r="${ring}"/>`) : '');
    board.classList.toggle('pickable', canAct());
    for (const el of $('#gHits').children) el.classList.toggle('go', can.has(+el.dataset.i));
  }

  /* ── 나머지 화면 ── */
  function whoHTML(s) {
    const st = G.st, turn = st.turn === s && !st.result;
    const who = G.mode === '2' ? '' : human(s) ? L('나', 'あなた') : 'CPU';
    return `<div class="who${turn ? ' turn' : ''}"><span class="nm"><svg viewBox="-20 -20 40 40" aria-hidden="true">${def.icon(s)}</svg>${name(s)}</span>${who ? `<span class="ex">${who}</span>` : ''}<span class="lead-dots"></span>${def.who ? def.who(st, s) : ''}</div>`;
  }
  function message() {
    const st = G.st;
    if (st.result) return st.result.winner ? L(`${name(st.result.winner)} 승리`, `${name(st.result.winner)}の勝ち`) + ` — ${st.result.how}` : `${L('비김', '引き分け')} — ${st.result.how}`;
    if (G.busy) return L(`${josa(name(st.turn), '이가')} 생각하는 중…`, `${name(st.turn)}が考え中…`);
    return (def.msg && def.msg(st, G.sel, G)) || (twice && G.sel != null ? L('한 번 더 누르면 놓는다', 'もう一度押すと打つ') : L(`${name(st.turn)}의 차례`, `${name(st.turn)}の番`));
  }
  function render() {
    const st = G.st;
    if (!st) return;
    tsReload();
    $('#whoTop').innerHTML = whoHTML(flip() ? 1 : -1);
    $('#whoBottom').innerHTML = whoHTML(flip() ? -1 : 1);
    draw();
    $('#msg').innerHTML = message();
    $('#info').innerHTML = (def.info && def.info(st)) || (st.result ? L(`${st.ply}수`, `${st.ply}手`) : L(`${st.ply + 1}수째`, `${st.ply + 1}手目`));
    buttons($('#acts'), st.result ? [[L('한 판 더', 'もう一局'), () => begin(G.mode), { cls: 'primary' }], [L('처음으로', '最初に戻る'), menu]]
      : canAct() ? [twice && G.sel != null && [L('놓기', '打つ'), () => tap(G.sel), { cls: 'primary' }], ...(def.acts ? def.acts(st, G, move) : [])] : [], 'tb');
    buttons($('#bar'), [
      !def.luck && [L('무르기', '待った'), undo, { off: !G.hist.length || G.busy, tip: G.mode === '2' ? L('한 수 무른다', '一手戻す') : L('내가 둔 수와 CPU 의 수를 무른다', '自分の手とCPUの手を戻す') }],
      ...(def.bar ? def.bar(st, G, render) : []),
      [L('기록', '棋譜'), () => { G.logOpen = !G.logOpen; render(); }, { on: G.logOpen }],
      [L('새 판', '新規対局'), menu],
    ]);
    const ol = $('#log');
    ol.hidden = !G.logOpen;
    ol.innerHTML = st.log.map((r) => `<li>${r.s ? `<b>${name(r.s)}</b> ` : ''}${def.log(r)}</li>`).join('');
    ol.scrollTop = ol.scrollHeight;
  }

  /* ── 진행 ── */
  function begin(mode) {
    closeModal();
    G.mode = mode;
    G.st = def.setup({ mode, human });
    Object.assign(G, { sel: null, busy: false, hist: [], fresh: false });
    G.token++;
    show(true);
    build();
    next();
  }
  function menu() { closeModal(); G.token++; G.st = null; G.busy = false; show(false); }
  function next() {
    const st = G.st;
    if (st.result) { render(); return end(); }
    if (human(st.turn)) return render();
    cpu();
  }
  function apply(mv) { def.play(G.st, mv); G.sel = null; G.fresh = true; }
  function move(mv) {
    if (!canAct()) return;
    G.hist.push(def.clone(G.st));
    apply(mv);
    next();
  }
  async function cpu() {
    const token = G.token, t0 = performance.now();
    G.busy = true;
    render();
    const r = await think(def.plain ? def.plain(G.st) : G.st, { ms: THINK, level: level() });
    if (token !== G.token) return;
    const rest = (FAST ? 0 : def.pace || MIN_CPU) - (performance.now() - t0);
    if (rest > 0) await wait(rest);
    if (token !== G.token) return;
    G.busy = false;
    apply(r.move);
    next();
  }
  function undo() {
    if (!G.hist.length || G.busy) return;
    closeModal();
    G.token++;
    G.st = G.hist.pop();
    G.sel = null;
    G.fresh = false;
    next();
  }
  function end() {
    const st = G.st, r = st.result, o = def.over ? def.over(st, G) : {};
    const me = G.mode !== '2' && r.winner ? ` · ${human(r.winner) ? L('나', 'あなた') : 'CPU'}` : '';
    setTimeout(() => {
      if (G.st !== st) return;
      modal(`<h2>${r.winner ? L(`${name(r.winner)} 승리`, `${name(r.winner)}の勝ち`) : L('비겼다', '引き分け')}</h2><p class="sub">${o.sub || r.how}${me}</p>${o.body || ''}
        <div class="row"><button type="button" class="tb primary" data-again>${L('한 판 더', 'もう一局')}</button><button type="button" class="tb" data-x>${L('판 보기', '盤を見る')}</button><button type="button" class="tb" data-menu>${L('처음으로', '最初に戻る')}</button></div>`,
      (el) => { $('[data-again]', el).onclick = () => begin(G.mode); $('[data-menu]', el).onclick = menu; }, { lock: true });
    }, FAST ? 0 : 750);
  }

  /* ── 누르기 ── */
  function tap(i) {
    if (!canAct()) return;
    const st = G.st;
    if (twice && G.sel !== i) {   // 자리를 먼저 본다
      G.sel = def.tap(st, null, i).move != null ? i : null;
      return render();
    }
    const r = def.tap(st, twice ? null : G.sel, i) || {};
    if (r.move != null) return move(r.move);
    G.sel = r.sel ?? null;
    render();
  }
  board.addEventListener('click', (e) => { const h = e.target.closest('.hit'); if (h) tap(+h.dataset.i); });
  document.addEventListener('click', (e) => { const b = e.target.closest('.who [data-pick]'); if (b && canAct()) { G.sel = def.pick(G.st, G.sel, b.dataset.pick); render(); } });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && G.sel != null) { G.sel = null; render(); } });

  starts(begin, sideIcon(def.icon));
  if (def.ready) def.ready(G);
  return Object.assign(G, { move, tap, begin, undo });   // 시험용으로 창(window)에 걸어 둔다
}
