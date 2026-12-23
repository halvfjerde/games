/* 진 — 화면. 사람이 맡은 편을 아래에 둔다 (둘이서는 흑이 아래) */
import * as E from './engine.js';
import * as AI from './ai.js';
import { stoneSVG, R } from './stones.js';
import { drawPlate, sideIcon } from './plate.js';

const $ = (s) => document.querySelector(s);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const FAST = new URLSearchParams(location.search).has('fast');
const THINK = FAST ? 60 : 800;      // CPU 가 생각하는 시간
const MIN_CPU = FAST ? 0 : 450;     // 너무 빨리 두면 무엇을 두었는지 놓치므로

const NAME = { 1: '흑', '-1': '백' };
const FORM_DESC = [
  '붙은 같은 편이 없다 · 8방향으로 한 칸',
  '1개가 붙었다 · 나이트처럼, 다른 돌을 뛰어넘는다',
  '2개가 일자로 붙었다 · 가로세로로 끝까지',
  '2개가 ㄱ자로 붙었다 · 대각선으로 끝까지',
  '3개가 붙었다 · 8방향으로 끝까지',
  '4개가 붙었다 · 움직이지 못한다',
  '진형과 관계없이 8방향으로 한 칸',
];
const HOW = {
  포왕: ['捕王', (w) => `${NAME[w]}이 상대의 왕을 잡았다.`],
  입성: ['入城', (w) => `${NAME[w]} 왕이 상대 쪽 첫째 줄에 들어가, 바로 다음 상대 차례에 잡히지 않았다.`],
  판정: ['判定', () => '잡는 수도 착도 없이 양쪽 합쳐 40수가 이어져, 판 위의 돌과 지석을 셌다.'],
  봉쇄: ['封鎖', (w) => `${NAME[-w]}은 둘 수 있는 수가 없다.`],
};

const G = {
  mode: 'b',        // 'b' 사람이 흑, 'w' 사람이 백, '2' 둘이서
  st: null,
  sel: null,        // 고른 점 | 'drop' | null
  hover: null,      // 마우스를 올린 돌 (행마 미리 보기)
  busy: false,      // CPU 가 생각하는 중
  hist: [],         // 무르기: 사람이 두기 전의 상태들
  token: 0,         // 새 판·무르기 뒤에 늦게 온 CPU 의 수를 버리기 위해
  anim: null,       // 방금 둔 수 (미끄러지는 그림)
  labels: true,     // 돌 위의 진형 글자
};
try { G.labels = localStorage.getItem('jin.labels') !== '0'; } catch { /* 저장소를 못 쓰면 켜 둔다 */ }

const human = (s) => G.mode === '2' || (G.mode === 'b' ? s === E.BLACK : s === E.WHITE);
const flipped = () => G.mode === 'w';

/* ── 판의 그림 ────────────────────────────────────────────────────── */

const CELL = 40, PAD = 34, SPAN = CELL * 8;
const SVGNS = 'http://www.w3.org/2000/svg';
function pos(i) {
  let r = E.rowOf(i), c = E.colOf(i);
  if (flipped()) { r = 8 - r; c = 8 - c; }
  return [PAD + c * CELL, PAD + r * CELL];
}
const STARS = [E.at(2, 2), E.at(2, 6), E.at(4, 4), E.at(6, 2), E.at(6, 6)];

/** 판·줄·좌표와 누르는 자리: 판을 시작할 때 한 번 (방향이 바뀔 수 있으므로) */
function buildBoard() {
  const svg = $('#board');
  let s = '<g class="grid">';
  for (let k = 1; k < 8; k++) {
    const p = PAD + k * CELL;
    s += `<line x1="${PAD}" y1="${p}" x2="${PAD + SPAN}" y2="${p}"/><line x1="${p}" y1="${PAD}" x2="${p}" y2="${PAD + SPAN}"/>`;
  }
  s += `<rect class="edge" x="${PAD}" y="${PAD}" width="${SPAN}" height="${SPAN}"/></g>`;
  for (const i of STARS) { const [x, y] = pos(i); s += `<circle class="star" cx="${x}" cy="${y}" r="3.2"/>`; }
  for (let k = 0; k < 9; k++) {
    // 아래쪽에 열(a–i), 왼쪽에 줄(1–9). 기보와 같은 좌표
    const [x] = pos(E.at(8, k)), [, y] = pos(E.at(k, 0));
    s += `<text class="coord" x="${x}" y="${PAD + SPAN + 31}">${'abcdefghi'[k]}</text>`;
    s += `<text class="coord" x="${PAD - 27.5}" y="${y + 3.2}">${9 - k}</text>`;
  }
  s += '<g id="gMarks"></g><g id="gStones"></g><g id="gTargets"></g><g id="gHits">';
  for (let i = 0; i < E.CELLS; i++) {
    const [x, y] = pos(i);
    s += `<rect class="hit" data-i="${i}" x="${x - CELL / 2}" y="${y - CELL / 2}" width="${CELL}" height="${CELL}"><title>${E.coord(i)}</title></rect>`;
  }
  svg.innerHTML = s + '</g>';
}

/** 판 위의 돌: 그 자리의 진형을 셈해 그린다 */
function stoneAt(i, B) {
  const v = B[i], f = E.formOf(B, i);
  const king = f === E.KING_FORM;
  return stoneSVG(v, f, { label: G.labels, aria: `${E.coord(i)} ${NAME[E.side(v)]} ${king ? '왕' : `돌 (${E.FORM[f]})`}` });
}

/** 지금 고른 것이 갈 수 있는 곳 */
function choices() {
  const st = G.st;
  if (G.sel === 'drop') return E.dropPoints(st.board, st.turn);
  if (typeof G.sel === 'number') return E.targetsOf(st.board, G.sel);
  return [];
}

function drawBoard() {
  const st = G.st, B = st.board;
  // 방금 둔 수
  let marks = '';
  if (st.last) {
    const [tx, ty] = pos(st.last.to);
    marks += `<circle class="last" cx="${tx}" cy="${ty}" r="${R + 3.2}"/>`;
    if (st.last.t === 'move') { const [fx, fy] = pos(st.last.from); marks += `<rect class="from" x="${fx - 4.5}" y="${fy - 4.5}" width="9" height="9"/>`; }
  }
  // 사람의 차례에 자기 왕이 노려지고 있으면 붉은 點線
  const danger = dangerKing();
  if (danger >= 0) { const [x, y] = pos(danger); marks += `<circle class="danger" cx="${x}" cy="${y}" r="${R + 3.4}"/>`; }
  $('#gMarks').innerHTML = marks;

  // 돌
  const gs = $('#gStones');
  gs.innerHTML = '';
  const anim = G.anim;
  G.anim = null;
  for (let i = 0; i < E.CELLS; i++) {
    const v = B[i];
    if (!v) continue;
    const [x, y] = pos(i);
    const wrap = document.createElementNS(SVGNS, 'g');
    wrap.setAttribute('transform', `translate(${x} ${y})`);
    wrap.innerHTML = stoneAt(i, B);
    if (anim && anim.to === i) {
      if (anim.from != null) {
        const [fx, fy] = pos(anim.from);
        const inner = wrap.firstElementChild;
        inner.classList.add('slide');
        inner.style.transform = `translate(${fx - x}px, ${fy - y}px)`;
        requestAnimationFrame(() => requestAnimationFrame(() => { inner.style.transform = 'translate(0px, 0px)'; }));
      } else wrap.firstElementChild.classList.add('pop');
    }
    gs.appendChild(wrap);
  }

  drawTargets();
}

/** 고른 것과 갈 수 있는 곳. 아무것도 고르지 않았으면 마우스를 올린 돌의 행마를 옅게 */
function drawTargets() {
  const st = G.st, B = st.board;
  let t = '';
  const peek = G.sel == null && G.hover != null && B[G.hover] !== 0;
  const from = peek ? G.hover : G.sel;
  if (typeof from === 'number') { const [x, y] = pos(from); if (!peek) t += `<circle class="sel" cx="${x}" cy="${y}" r="${R + 3.4}"/>`; }
  const list = peek ? E.targetsOf(B, G.hover) : choices();
  for (const j of list) {
    const [x, y] = pos(j);
    t += B[j] ? `<circle class="hitme${peek ? ' peek' : ''}" cx="${x}" cy="${y}" r="${R + 3.4}"/>` : `<circle class="to${peek ? ' peek' : ''}" cx="${x}" cy="${y}" r="${peek ? 4.6 : 5.4}"/>`;
  }
  $('#gTargets').innerHTML = t;

  // 누를 수 있는 자리
  const mine = canAct();
  $('#board').classList.toggle('pickable', mine);
  const go = new Set(mine ? choices() : []);
  for (const el of $('#gHits').children) {
    const i = +el.dataset.i;
    el.classList.toggle('own', mine && B[i] * st.turn > 0);
    el.classList.toggle('go', go.has(i));
  }
}

/** 사람의 차례이고 그 왕을 상대가 잡을 수 있으면 그 왕의 자리 */
function dangerKing() {
  const st = G.st;
  if (st.result || !human(st.turn)) return -1;
  const k = st.board.indexOf(2 * st.turn);
  return k >= 0 && E.attackers(st.board, k, -st.turn).length ? k : -1;
}

const canAct = () => !!G.st && !G.st.result && !G.busy && human(G.st.turn);

/* ── 나머지 화면 ──────────────────────────────────────────────────── */

let tsTimer = 0;
const tsReload = () => { clearTimeout(tsTimer); tsTimer = setTimeout(() => window.Ts && Ts.loadFont && Ts.loadFont(), 900); };

function whoHTML(s) {
  const st = G.st;
  const turn = st.turn === s && !st.result;
  const extra = G.mode === '2' ? '' : human(s) ? '나' : 'CPU';
  const res = st.reserve[E.sideIdx(s)];
  let onBoard = 0;
  for (let i = 0; i < E.CELLS; i++) if (st.board[i] === s) onBoard++;
  const dropOK = turn && canAct() && res > 0 && E.dropPoints(st.board, s).length > 0;
  // 지석: 남은 만큼 돌, 놓은 만큼 점. 착할 수 있으면 통째로 단추가 된다
  const stones = `<span class="stones" aria-hidden="true">${'<i></i>'.repeat(res)}${'<i class="used"></i>'.repeat(E.RESERVE - res)}</span><span class="num">지석 ${res}</span>`;
  const cls = `tray ${s > 0 ? 'b' : 'w'}`;
  const tray = dropOK
    ? `<button type="button" class="${cls}${G.sel === 'drop' ? ' on' : ''}" data-drop${G.sel === 'drop' ? '' : ' data-tip="눌러서 착: 자기 왕이나 돌의 상하좌우 빈 점에 놓는다"'}>${stones}</button>`
    : `<span class="${cls}">${stones}</span>`;
  return `<div class="who${turn ? ' turn' : ''}"><span class="nm"><svg viewBox="-20 -20 40 40" aria-hidden="true">${stoneSVG(s, 0, { label: false })}</svg>${NAME[s]}</span>`
    + `<span class="ex">${extra ? `${extra} · ` : ''}<span data-tip="판 위의 돌 (왕 제외). 판정 때 지석과 더해 센다">판 ${onBoard}</span></span>${tray}</div>`;
}

function render() {
  const st = G.st;
  if (!st) return;
  tsReload();
  const top = flipped() ? E.BLACK : E.WHITE;
  $('#whoTop').innerHTML = whoHTML(top);
  $('#whoBottom').innerHTML = whoHTML(-top);
  $('#info').innerHTML = st.result ? `${st.ply}수` : `${st.ply + 1}수째${st.quiet >= 20 ? `<br><span>판정까지 ${E.QUIET_LIMIT - st.quiet}수</span>` : ''}`;
  drawBoard();
  renderMsg();
  renderActs();
  renderLog();
}

function renderMsg() {
  const st = G.st;
  let m = '';
  if (st.result) m = `${NAME[st.result.winner]} 승리 — ${st.result.how}`;
  else if (st.pending === -st.turn) {
    m = `${NAME[st.pending]} 왕이 입성했다. ${NAME[st.turn]}이 이번 차례에 잡지 못하면 ${NAME[st.pending]} 승리`;
    if (human(st.turn)) m = `<span class="warn">${m}</span>`;
  } else if (G.busy) m = `${NAME[st.turn]}이 생각하는 중…`;
  else if (typeof G.sel === 'number') {
    const f = E.formOf(st.board, G.sel);
    m = `${E.FORM[f]}(${E.FORM_HANJA[f]}) — ${FORM_DESC[f]}`;
  } else if (G.sel === 'drop') m = '착 — 자기 왕이나 돌의 상하좌우에 있는 빈 점에 놓는다';
  else {
    m = `${NAME[st.turn]}의 차례`;
    if (dangerKing() >= 0) m += ' — <span class="warn">왕이 노려지고 있다</span>';
    else if (st.ply < 4) m += ' — 돌을 골라 행하거나, 지석을 눌러 착한다';
  }
  $('#msg').innerHTML = m;
}

function renderActs() {
  const box = $('#acts');
  box.innerHTML = '';
  const add = (text, fn, { cls = '', off = false, tip = '' } = {}) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = text;
    b.className = `tb ${cls}`.trim();
    if (tip) b.dataset.tip = tip;
    b.disabled = off;
    b.onclick = fn;
    box.appendChild(b);
  };
  if (G.st.result) {
    add('한 판 더', () => startGame(G.mode), { cls: 'primary' });
    add('처음으로', toMenu);
  }
  add('무르기', undo, { off: !G.hist.length || G.busy, tip: G.mode === '2' ? '한 수 무른다' : '내가 둔 수와 CPU 의 수를 무른다' });
  add('진형', showForms);
  add(G.labels ? '진형 글자 끄기' : '진형 글자 켜기', () => {
    G.labels = !G.labels;
    try { localStorage.setItem('jin.labels', G.labels ? '1' : '0'); } catch { /* 없어도 된다 */ }
    render();
  }, { tip: '돌 위에 그 돌의 진형을 적는다' });
}

function logLine(rec) {
  const who = `<b>${NAME[rec.s]}</b>`;
  if (rec.t === 'drop') return `${who} 착 ${E.coord(rec.to)}`;
  return `${who} <span class="f">${E.FORM_HANJA[rec.form]}</span> ${E.coord(rec.from)}${rec.cap ? '×' : '–'}${E.coord(rec.to)}`;
}
function renderLog() {
  const ol = $('#log');
  ol.innerHTML = G.st.log.map((r) => `<li>${logLine(r)}</li>`).join('');
  ol.scrollTop = ol.scrollHeight;
}

/* ── 진형 일람 (扉와 창) ─────────────────────────────────────────── */

const LEGEND = [
  { f: 0, n: [] }, { f: 1, n: [[-1, 0]] }, { f: 2, n: [[0, -1], [0, 1]] }, { f: 3, n: [[-1, 0], [0, 1]] },
  { f: 4, n: [[-1, 0], [0, -1], [0, 1]] }, { f: 5, n: [[-1, 0], [1, 0], [0, -1], [0, 1]] }, { f: 6, n: [] },
];
function miniSVG({ f, n }) {
  // 9×9 판의 한가운데에 놓고 엔진으로 행마를 구해, 둘레 5×5 만 그린다
  const B = new Int8Array(E.CELLS);
  const c0 = E.at(4, 4);
  B[c0] = f === 6 ? 2 : 1;
  for (const [dr, dc] of n) B[E.at(4 + dr, 4 + dc)] = 1;
  const xy = (i) => [5 + (E.colOf(i) - 2) * 10, 5 + (E.rowOf(i) - 2) * 10];
  let s = '<svg class="mini" viewBox="0 0 50 50" aria-hidden="true">';
  for (let k = 0; k < 5; k++) s += `<line class="g" x1="5" y1="${5 + k * 10}" x2="45" y2="${5 + k * 10}"/><line class="g" x1="${5 + k * 10}" y1="5" x2="${5 + k * 10}" y2="45"/>`;
  for (const j of E.targetsOf(B, c0)) {
    const r = E.rowOf(j), c = E.colOf(j);
    if (r < 2 || r > 6 || c < 2 || c > 6) continue;
    const [x, y] = xy(j);
    s += `<circle class="to" cx="${x}" cy="${y}" r="1.9"/>`;
  }
  const put = (r, c, v) => { const [x, y] = xy(E.at(r, c)); return `<g transform="translate(${x} ${y}) scale(.25)">${stoneSVG(v, f, { label: false })}</g>`; };
  for (const [dr, dc] of n) s += `<g class="mate">${put(4 + dr, 4 + dc, 1)}</g>`;
  return `${s}${put(4, 4, B[c0])}</svg>`;
}
function formsHTML() {
  return `<ul class="forms">${LEGEND.map((l) => `<li>${miniSVG(l)}<span><span class="nm">${E.FORM_HANJA[l.f]} <small>${E.FORM[l.f]}</small></span>`
    + `<span class="d">${FORM_DESC[l.f].replace(' · ', '<br>')}</span></span></li>`).join('')}</ul>`
    + '<p class="forms-note">상하좌우에 붙은 같은 편(왕 포함)의 수와 모양으로 정한다. 대각선과 상대의 돌은 세지 않는다. 직·곡·정은 다른 돌을 뛰어넘지 못한다. 착은 지석을 자기 왕이나 돌의 상하좌우 빈 점에 놓는 것.</p>';
}

function showForms() {
  modal(`<h2>진형</h2><p class="sub">陣形 · 돌이 움직이는 방법</p>${formsHTML()}<div class="row"><button type="button" class="tb" data-x>닫기</button></div>`,
    (el) => { el.querySelector('[data-x]').onclick = closeModal; }, true);
}

/* ── 진행 ─────────────────────────────────────────────────────────── */

/** 처음 화면과 판을 바꾼다 */
function show(playing) {
  if ($('#table').hidden === !playing) return;
  $('#start').hidden = playing;
  $('#table').hidden = !playing;
  document.body.classList.toggle('playing', playing);
  scrollTo(0, 0);
}

function startGame(mode) {
  closeModal();
  G.mode = mode;
  G.st = E.newGame();
  G.sel = null; G.hover = null; G.hist = []; G.anim = null; G.busy = false;
  G.token++;
  show(true);
  buildBoard();
  next();
}

function toMenu() {
  closeModal();
  G.token++;
  G.st = null;
  G.busy = false;
  show(false);
}

function next() {
  const st = G.st;
  if (st.result) { render(); return endGame(); }
  if (human(st.turn)) { render(); return; }
  cpuTurn();
}

function apply(mv) {
  E.play(G.st, mv);
  G.anim = mv.t === 'move' ? { from: mv.from, to: mv.to } : { to: mv.to };
  G.sel = null;
  G.hover = null;
}

function doMove(mv) {
  if (!canAct()) return;
  G.hist.push(E.clone(G.st));
  apply(mv);
  next();
}

/* CPU: 될 수 있으면 일꾼에서 (화면이 멈추지 않게), 안 되면 여기서 */
let worker = null;
try {
  worker = new Worker(new URL('./ai-worker.js?v=1', import.meta.url), { type: 'module' });
  worker.onerror = () => { worker = null; };
} catch { worker = null; }
function think(st) {
  const plain = { board: st.board, reserve: st.reserve, turn: st.turn, quiet: st.quiet, pending: st.pending };
  const local = () => new Promise((res) => setTimeout(() => res(AI.choose(plain, { ms: THINK })), 30));
  if (!worker) return local();
  return new Promise((res) => {
    let done = false;
    const w = worker;
    w.onmessage = (e) => { if (!done) { done = true; res(e.data); } };
    w.onerror = () => { worker = null; if (!done) { done = true; local().then(res); } };
    w.postMessage({ st: plain, ms: THINK });
  });
}

async function cpuTurn() {
  const token = G.token;
  G.busy = true;
  render();
  const t0 = performance.now();
  const r = await think(G.st);
  if (token !== G.token) return;
  const rest = MIN_CPU - (performance.now() - t0);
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
  G.sel = null; G.hover = null; G.anim = null;
  next();
}

function endGame() {
  const st = G.st, r = st.result;
  const [hanja, desc] = HOW[r.how];
  let html = `<h2>${NAME[r.winner]} 승리</h2><p class="sub">${r.how} <small>${hanja}</small>${G.mode === '2' ? '' : ` · ${human(r.winner) ? '나' : 'CPU'}`}</p><p>${desc(r.winner)}</p>`;
  if (r.how === '판정') {
    const [b, w] = r.counts;
    html += `<ul class="toc"><li><span>흑</span><i></i><span>${b}</span></li><li><span>백</span><i></i><span>${w}</span></li></ul>`;
    if (b === w) html += '<p>같으면 백이 이긴다.</p>';
  }
  html += '<div class="row"><button type="button" class="tb primary" data-again>한 판 더</button><button type="button" class="tb" data-view>판 보기</button><button type="button" class="tb" data-menu>처음으로</button></div>';
  setTimeout(() => {
    if (G.st !== st) return;
    modal(html, (el) => {
      el.querySelector('[data-again]').onclick = () => startGame(G.mode);
      el.querySelector('[data-view]').onclick = closeModal;
      el.querySelector('[data-menu]').onclick = toMenu;
    });
  }, FAST ? 0 : 650);
}

/* ── 창 ───────────────────────────────────────────────────────────── */

function modal(html, bind, wide = false) {
  $('#modalBox').className = `box${wide ? ' wide' : ''}`;
  $('#modalBox').innerHTML = html;
  $('#modal').hidden = false;
  bind && bind($('#modalBox'));
  tsReload();
}
function closeModal() { $('#modal').hidden = true; }
$('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal' && !(G.st && G.st.result && $('#modalBox [data-again]'))) closeModal(); });
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (!$('#modal').hidden) closeModal();
  else if (G.sel != null) { G.sel = null; render(); }
});

/* ── 누르기 ───────────────────────────────────────────────────────── */

$('#board').addEventListener('click', (e) => {
  const hit = e.target.closest('.hit');
  if (!hit || !canAct()) return;
  const i = +hit.dataset.i;
  const st = G.st;
  if (G.sel != null && choices().includes(i)) {
    return doMove(G.sel === 'drop' ? { t: 'drop', to: i } : { t: 'move', from: G.sel, to: i });
  }
  G.sel = st.board[i] * st.turn > 0 && G.sel !== i ? i : null;
  G.hover = null;
  render();
});
$('#board').addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse' || !G.st) return;
  const hit = e.target.closest('.hit');
  const i = hit && G.st.board[+hit.dataset.i] ? +hit.dataset.i : null;
  if (i === G.hover) return;
  G.hover = i;
  if (G.sel == null) drawTargets();
});
$('#board').addEventListener('pointerleave', () => { if (G.hover != null) { G.hover = null; if (G.st && G.sel == null) drawTargets(); } });
document.addEventListener('click', (e) => {
  if (!e.target.closest('[data-drop]') || !canAct()) return;
  G.sel = G.sel === 'drop' ? null : 'drop';
  render();
});

/* ── 풀이(툴팁): data-tip. 마우스는 올리면, 손가락은 길게 누르면 ── */
const tipEl = document.createElement('div');
tipEl.id = 'tip';
tipEl.hidden = true;
document.body.appendChild(tipEl);
let tipTimer = 0, tipEat = false;
function showTip(el) {
  tipEl.textContent = el.dataset.tip;
  tipEl.hidden = false;
  const r = el.getBoundingClientRect(), w = tipEl.offsetWidth, h = tipEl.offsetHeight;
  const x = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2));
  const y = r.top - h - 8 < 8 || el.closest('#whoBottom') ? r.bottom + 8 : r.top - h - 8;   // 내 줄의 풀이는 판을 가리지 않게 아래로
  tipEl.style.left = `${x}px`;
  tipEl.style.top = `${y}px`;
}
const hideTip = () => { clearTimeout(tipTimer); tipEl.hidden = true; };
document.addEventListener('pointerover', (e) => {
  const el = e.target.closest('[data-tip]');
  if (!el || e.pointerType !== 'mouse') return;
  clearTimeout(tipTimer);
  tipTimer = setTimeout(() => showTip(el), 250);
});
document.addEventListener('pointerout', (e) => { if (e.pointerType === 'mouse' && e.target.closest('[data-tip]')) hideTip(); });
document.addEventListener('pointerdown', (e) => {
  hideTip();
  const el = e.target.closest('[data-tip]');
  if (!el || e.pointerType === 'mouse') return;
  tipTimer = setTimeout(() => { showTip(el); tipEat = true; }, 450);
});
document.addEventListener('pointerup', () => clearTimeout(tipTimer));
document.addEventListener('pointercancel', () => clearTimeout(tipTimer));
document.addEventListener('click', (e) => { if (tipEat) { tipEat = false; e.stopPropagation(); e.preventDefault(); } }, true);
document.addEventListener('scroll', hideTip, true);

/* ── 시작 ─────────────────────────────────────────────────────────── */

drawPlate($('#plate'));
$('#startForms').innerHTML = formsHTML();
document.querySelectorAll('#start [data-mode]').forEach((b) => {
  b.insertAdjacentHTML('afterbegin', sideIcon(b.dataset.mode));
  b.onclick = () => startGame(b.dataset.mode);
});
// 시험용: 콘솔에서 상태를 볼 수 있게
window.jin = G;
