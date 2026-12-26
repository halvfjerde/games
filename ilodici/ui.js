/* 일로디스 — 화면. 사람은 언제나 0번 자리, 나머지는 CPU */
import * as E from './engine.js';
import * as AI from './ai.js';
import { faceSVG, BACK_SVG, addDefs } from './cards.js';
import { drawPlate, seatsIcon } from './plate.js';
import { $, FAST, wait, show, starts, rules, modal as open, closeModal, tsReload } from '../kit.js';

const DELAY = FAST ? 20 : 650;

const G = {
  N: 4, names: [], scores: [], round: 0, firstDealer: 0, st: null,
  mode: 'idle',        // 'take' | 'chi' | 'out' | 'busy'
  sel: null,           // 고른 폐패 id
  lastRiver: null,     // 방금 명패산에 놓인 패 id
};

/* ── 그리기 ───────────────────────────────────────────────────────── */

/** 패 한 장. sm: 수를 크게 (작게 보이는 자리) */
function cardEl(c, { sm = false, cls = '' } = {}) {
  const el = document.createElement('span');
  el.className = `card cf${c.s === E.RED ? ' red' : ''} ${cls}`.trim();
  el.innerHTML = faceSVG(c, sm);
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', `${c.n}${E.SUITS[c.s]}`);
  el.dataset.id = c.id;
  return el;
}
function backEl(cls = '') {
  const el = document.createElement('span');
  el.className = `card cf ${cls}`.trim();
  el.innerHTML = BACK_SVG;
  return el;
}
/* 글 속의 패: 수 + 작은 문양 그림 (● 같은 글자는 글꼴마다 크기가 들쭉날쭉해서) */
const cardText = (c) => `<span class="ct${c.s === E.RED ? ' r' : ''}">${c.n}<svg class="cs" viewBox="0 0 10 10" aria-label="${E.SUITS[c.s]}"><use href="#suit${c.s}"/></svg></span>`;
const cardsHTML = (cs, full = false) => `<span class="run3${full ? ' full' : ''}">${cs.map((c) => cardEl(c, { sm: true }).outerHTML).join('')}</span>`;

function kanEl(kan, { sm, idx, owner }) {
  const el = document.createElement('div');
  el.className = `kan${kan.length === 3 ? ' full' : ''}`;
  el.dataset.kan = idx;
  kan.forEach((c) => {
    const ce = cardEl(c, { sm });
    // 奪: 내 차례(取)에 남의 다 차지 않은 칸의 패 중 빼앗을 수 있는 것
    if (owner !== 0 && G.mode === 'take' && kan.length < 3 && stealsFor(c.id).length) {
      ce.classList.add('click');
      ce.onclick = () => askSteal(c.id);
    }
    if (c.id === G.lastRiver) ce.classList.add('new');
    el.appendChild(ce);
  });
  return el;
}

/** 음수는 긴 빼기표 − 로 */
const num = (v) => (v < 0 ? `−${-v}` : `${v}`);

/** 目次처럼: 이름 ……… 점수 */
/** 칸과 역의 이름. 日本語에서 역은 위키의 漢字 그대로 */
const kanName = (k) => L(`칸 ${k + 1}`, `枠${k + 1}`), yaku = (y) => L(y.name, y.hanja);

function whoHTML(p) {
  const st = G.st;
  const turn = st.turn === p && st.phase !== 'end';
  return `<div class="who${turn ? ' turn' : ''}"><span class="nm">${G.names[p]}${st.dealer === p ? '<span class="oya">親</span>' : ''}</span>`
    + `<span class="lead-dots"></span><span class="pt">${num(G.scores[p])}${L('점', '点')}</span></div>`;
}

/** 쌓인 패: 장수에 따라 두께가 달라진다 (12장마다 한 겹, 넷까지) */
function stack(el, count, topCard) {
  const n = Math.min(4, Math.floor(Math.max(0, count - 1) / 12) + (count > 1 ? 1 : 0));
  el.innerHTML = '';
  for (let i = 0; i < n; i++) { const u = backEl('under'); u.style.transform = `translateY(${-2 * i}px)`; el.appendChild(u); }
  el.style.setProperty('--n', n);
  el.appendChild(topCard);
}

/* TypeSquare 는 읽어 들인 때의 글자만 받아 오므로, 새로 그린 뒤 잠시 있다가 다시 부른다 */

function render() {
  const st = G.st;
  if (!st) return;
  tsReload();
  $('#info').innerHTML = L(`제${G.round + 1}국 <span>/ ${G.N}국</span>`, `第${G.round + 1}局 <span>/ ${G.N}局</span>`);

  // 상대
  const opps = $('#opps');
  opps.innerHTML = '';
  opps.style.setProperty('--seats', G.N - 1);
  for (let p = 1; p < G.N; p++) {
    const pl = st.players[p];
    const row = document.createElement('div');
    row.className = 'opp';
    row.innerHTML = whoHTML(p) + `<div class="backs" data-tip="${L('손에 든 패', '手に持った牌')}"><span aria-hidden="true">${'<i></i>'.repeat(pl.closed.length)}</span>${L('폐패', '閉牌')} ${pl.closed.length}</div>`;
    pl.kans.forEach((k, i) => row.appendChild(kanEl(k, { sm: true, idx: i, owner: p })));
    opps.appendChild(row);
  }

  // 가운데
  $('#wallCnt').textContent = `${st.wall.length}${L('장', '枚')}`;
  $('#riverCnt').textContent = `${st.river.length}${L('장', '枚')}`;
  const top = st.river[st.river.length - 1];
  stack($('#wall .stack'), st.wall.length, st.wall.length ? backEl('top') : backEl('top ghost'));
  stack($('#river .stack'), st.river.length, top ? cardEl(top, { cls: `top${top.id === G.lastRiver ? ' new' : ''}` }) : backEl('top ghost'));
  const canWall = G.mode === 'take' && st.wall.length > 0;
  const canRiver = G.mode === 'take' && !!top;
  $('#wall').classList.toggle('click', canWall);
  $('#river').classList.toggle('click', canRiver);
  $('#wall').disabled = !canWall;
  $('#river').disabled = !canRiver;

  // 나
  const me = st.players[0];
  $('#meName').innerHTML = whoHTML(0);
  const mk = $('#myKans');
  mk.innerHTML = '';
  const placeTo = G.mode === 'out' && G.sel != null ? outActsFor(G.sel).filter((a) => a.type === 'place').map((a) => a.kan) : [];
  me.kans.forEach((k, i) => {
    const el = kanEl(k, { sm: innerWidth < 512, idx: i, owner: 0 });   // 좁은 화면에서는 수를 크게
    if (placeTo.includes(i)) {
      el.classList.add('target');
      el.onclick = () => doOut(outActsFor(G.sel).find((a) => a.type === 'place' && a.kan === i));
    }
    mk.appendChild(el);
  });
  const hand = $('#hand');
  hand.innerHTML = '';
  E.sortCards(me.closed).forEach((c) => {
    const el = cardEl(c);
    if (st.took && st.took.card && st.took.card.id === c.id && st.turn === 0) el.classList.add('new');
    if (G.mode === 'out') {
      el.classList.add('pick');
      if (G.sel === c.id) el.classList.add('sel');
      el.onclick = () => { G.sel = G.sel === c.id ? null : c.id; render(); };
    }
    const slot = document.createElement('span');
    slot.className = 'slot';
    slot.appendChild(el);
    hand.appendChild(slot);
  });
  renderActs();
  renderLog();
}

function renderActs() {
  const box = $('#acts');
  box.innerHTML = '';
  const st = G.st;
  const add = (text, fn, cls = '', tip = '') => {
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = text;
    b.className = `tb ${cls}`.trim();
    if (tip) b.dataset.tip = tip;
    b.onclick = fn;
    box.appendChild(b);
  };
  const hint = (t, desc = '') => { const s = document.createElement('span'); s.className = 'hint'; s.innerHTML = desc ? `<b>${t}</b> ${desc}` : t; box.appendChild(s); };

  if (G.mode === 'take') {
    hint(L('취', '取'), L('패산에서 한 장 가져오거나, 점선 테두리의 남의 패를 탈한다. 탈은 패가 놓인 내 칸으로만', '牌山から1枚取るか、点線で囲まれた他人の牌を奪う。奪は牌のある自分の枠にだけ'));
  } else if (G.mode === 'chi') {
    const o = G.chiOpts[0];
    add(L(`치 · 화료 ${o.ev.total}점`, `置 · 和了 ${o.ev.total}点`), () => doChi(o), 'primary', o.ev.yaku.map(yaku).join(' · '));
    add(L('넘기기', '見送る'), () => { G.mode = 'out'; afterTakeOut(); }, '', L('치하지 않고 출로', '置せずに出へ'));
  } else if (G.mode === 'out') {
    if (G.sel == null) { hint(L('출', '出'), L('폐패 한 장을 고른다', '閉牌を1枚選ぶ')); return; }
    const acts = outActsFor(G.sel);
    const c = st.players[0].closed.find((x) => x.id === G.sel);
    for (const a of acts) {
      if (a.type === 'place') add(a.win ? L(`칸 ${a.kan + 1} · 화료 ${a.win.total}점`, `枠${a.kan + 1} · 和了 ${a.win.total}点`) : kanName(a.kan), () => doOut(a), a.win ? 'primary' : '',
        a.win ? a.win.yaku.map(yaku).join(' · ') : '');
    }
    add(L('명패산', '明牌山'), () => doOut(acts.find((a) => a.type === 'discard')));
    for (const a of acts) {
      if (a.type !== 'swap') continue;
      const o = st.players[0].kans[a.kan].find((x) => x.id === a.outId);
      add(`${L('환', '換')} ${cardText(o)}`, () => doOut(a), '', L(`칸 ${a.kan + 1}의 ${o.n}${E.SUITS[o.s]}와 바꾼다. 빠진 패는 명패산으로`, `枠${a.kan + 1}の${o.n}${E.SUITS[o.s]}と取り替える。外れた牌は明牌山へ`));
    }
  } else if (st && st.phase !== 'end' && st.turn !== 0) {
    hint(L(`${G.names[st.turn]}의 차례`, `${G.names[st.turn]}の番`));
  }
}

/* 기록: 패 이름 뒤에 조사를 붙이지 않는다 (수에 따라 을/를, 로/으로가 갈려서) */
const LOGTXT = {
  wall: () => L('암패산에서 취', '暗牌山から取'),
  river: (e) => L(`명패산에서 ${cardText(e.card)} 취`, `明牌山から ${cardText(e.card)} 取`),
  steal: (e) => L(`${G.names[e.from]}에게서 ${cardText(e.card)} 탈`, `${G.names[e.from]}から ${cardText(e.card)} 奪`),
  place: (e) => `${cardText(e.card)} → ${kanName(e.kan)}`,
  discard: (e) => `${cardText(e.card)} → ${L('명패산', '明牌山')}`,
  swap: (e) => L(`환: 칸 ${e.kan + 1}의 ${cardText(e.out)} ↔ ${cardText(e.card)}`, `換：枠${e.kan + 1}の ${cardText(e.out)} ↔ ${cardText(e.card)}`),
  ron: (e) => L(`${G.names[e.from]}에게서 ${cardText(e.card)} 영화`, `${G.names[e.from]}から ${cardText(e.card)} 榮和`),
  win: (e) => L(`화료 ${e.total}점`, `和了 ${e.total}点`),
  draw: () => L('유국', '流局'),
};
function renderLog() {
  const ol = $('#log');
  const items = G.st.log.slice(-40);
  ol.innerHTML = items.map((e) => `<li>${e.p != null ? `<b>${G.names[e.p]}</b> ` : ''}${(LOGTXT[e.t] || (() => e.t))(e)}</li>`).join('');
  ol.scrollTop = ol.scrollHeight;
}
const say = (t) => { $('#msg').innerHTML = t; };

/* ── 사람의 차례 ──────────────────────────────────────────────────── */

const stealsFor = (cardId) => {
  const st = G.st;
  const kan = st.players.flatMap((pl) => pl.kans).find((k) => k.some((c) => c.id === cardId));
  if (!kan) return [];
  const card = kan.find((c) => c.id === cardId);
  // 같은 칸의 같은 패면 어느 쪽이든 같으므로 key 로 묶는다
  return (G.steals || []).filter((a) => {
    const x = st.players[a.from].kans[a.fromKan].find((c) => c.id === a.cardId);
    return st.players[a.from].kans[a.fromKan] === kan && E.key(x) === E.key(card);
  });
};

function outActsFor(id) {
  const st = G.st;
  const me = st.players[0];
  const c = me.closed.find((x) => x.id === id);
  if (!c) return [];
  // legalOuts 는 같은 패를 하나로 묶으므로, 고른 패와 같은 패의 행동을 고른 패의 id 로 바꿔 쓴다
  return G.outs.filter((a) => E.key(me.closed.find((x) => x.id === a.id)) === E.key(c)).map((a) => ({ ...a, id }));
}

function humanTake() {
  const st = G.st;
  G.steals = E.stealOptions(st, 0);
  const takes = E.legalTakes(st, 0);
  if (!takes.length) { say(L('취 없음', '取なし')); afterTake(); return; }
  G.mode = 'take';
  say('');
  render();
}

function askSteal(cardId) {
  const opts = stealsFor(cardId);
  if (!opts.length) return;
  if (opts.length === 1) { doTake(opts[0]); return; }
  const st = G.st;
  const me = st.players[0];
  const x = st.players[opts[0].from].kans[opts[0].fromKan].find((c) => c.id === cardId);
  const seen = new Set();
  const uniq = opts.filter((a) => {
    const k = a.kan + '/' + a.ids.map((id) => E.key(me.closed.find((c) => c.id === id))).sort().join(',');
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  modal(`<h2>${L('탈', '奪')} ${cardText(x)}</h2><p class="sub">${L('놓을 칸', '置く枠')}</p>` + uniq.map((a, i) => {
    const cs = me.kans[a.kan].concat([x], a.ids.map((id) => me.closed.find((c) => c.id === id)));
    return `<button type="button" class="opt" data-i="${i}">${kanName(a.kan)}: ${cardsHTML(cs)}</button>`;
  }).join('') + `<div class="row"><button type="button" class="tb" data-x>${L('그만두기', 'やめる')}</button></div>`, (el) => {
    el.querySelectorAll('.opt').forEach((b) => (b.onclick = () => { closeModal(); doTake(uniq[+b.dataset.i]); }));
    el.querySelector('[data-x]').onclick = closeModal;
  });
}

function doTake(a) {
  if (G.mode !== 'take') return;
  G.mode = 'busy';
  const r = E.applyTake(G.st, 0, a);
  if (r) return endRound();
  afterTake();
}

function afterTake() {
  const st = G.st;
  st.phase = 'out';
  G.chiOpts = E.chiOptions(st, 0);
  if (G.chiOpts.length) { G.mode = 'chi'; say(''); render(); return; }
  afterTakeOut();
}

function afterTakeOut() {
  const st = G.st;
  G.outs = E.legalOuts(st, 0);
  if (!G.outs.length) { say(L('출 없음', '出なし')); G.mode = 'busy'; render(); return finishTurn(0, {}); }
  G.mode = 'out';
  G.sel = null;
  say('');
  render();
}

function doChi(o) {
  G.mode = 'busy';
  E.applyChi(G.st, 0, o);
  endRound();
}

function doOut(a) {
  if (!a || G.mode !== 'out') return;
  G.mode = 'busy';
  G.sel = null;
  const res = E.applyOut(G.st, 0, a);
  if (res.win) return endRound();
  finishTurn(0, res);
}

/* ── 차례 진행 ────────────────────────────────────────────────────── */

async function finishTurn(p, res) {
  const st = G.st;
  if (res.river) {
    G.lastRiver = res.river.id;
    render();
    if (await ronCheck(p)) return endRound();
  }
  if (E.nextTurn(st)) return endRound();
  step();
}

/** 榮和: 둔 사람의 다음 차례부터 가까운 순으로 */
async function ronCheck(from) {
  const st = G.st;
  for (const c of E.ronCandidates(st, from)) {
    if (c.p === 0) {
      const ok = await confirmRon(c.opt, st.river[st.river.length - 1]);
      if (!ok) continue;
    } else await wait(DELAY);
    E.applyRon(st, c.p, from, c.opt);
    return true;
  }
  return false;
}

function confirmRon(opt, card) {
  return new Promise((res) => {
    modal(`<h2>${L('영화', '榮和')}?</h2><p class="sub">${cardText(card)} · ${L('화료할 수 있다', '和了できる')}</p>
      <div class="sets">${G.st.players[0].kans.map((k, i) => cardsHTML(k.concat(opt.add[i].map((id) => id === card.id ? card : G.st.players[0].closed.find((c) => c.id === id))))).join('')}</div>
      <p>${opt.ev.yaku.map(yaku).join(' · ')} — ${opt.ev.total}${L('점', '点')} × ${G.N - 1}</p>
      <div class="row"><button type="button" class="tb primary" data-y>${L('영화', '榮和')}</button><button type="button" class="tb" data-n>${L('넘기기', '見送る')}</button></div>`, (el) => {
      el.querySelector('[data-y]').onclick = () => { closeModal(); res(true); };
      el.querySelector('[data-n]').onclick = () => { closeModal(); res(false); };
    });
  });
}

async function step() {
  const st = G.st;
  render();
  if (st.phase === 'end') return endRound();
  const p = st.turn;
  if (p === 0) return humanTake();
  G.mode = 'busy';
  say(`${G.names[p]}…`);
  render();
  await wait(DELAY);
  const t = AI.chooseTake(st, p);
  if (t) {
    if (E.applyTake(st, p, t)) return endRound();
  } else st.phase = 'out';
  render();
  await wait(DELAY * 0.6);
  const chi = AI.chooseChi(st, p);
  if (chi) { E.applyChi(st, p, chi); return endRound(); }
  if (!st.players[p].closed.length) return finishTurn(p, {});
  const a = AI.chooseOut(st, p);
  const res = E.applyOut(st, p, a);
  if (res.win) return endRound();
  return finishTurn(p, res);
}

/* ── 국 · 판 ──────────────────────────────────────────────────────── */

function startMatch(N) {
  G.N = N;
  G.names = [L('나', 'あなた'), ...Array.from({ length: N - 1 }, (_, i) => `CPU ${i + 1}`)];
  G.scores = Array(N).fill(0);
  G.round = 0;
  G.firstDealer = Math.floor(Math.random() * N);
  show(true);
  startRound();
}

function startRound() {
  const dealer = (G.firstDealer + G.round) % G.N;
  G.st = E.newRound(G.N, dealer);
  G.lastRiver = null;
  G.sel = null;
  say(L(`제${G.round + 1}국`, `第${G.round + 1}局`));
  step();
}

const HOW = L({ place: '전', steal: '탈 (전)', chi: '치', ron: '영화' }, { place: '展', steal: '奪（展）', chi: '置', ron: '榮和' });

function endRound() {
  const st = G.st;
  G.mode = 'busy';
  const pay = E.settle(st);
  pay.forEach((v, i) => (G.scores[i] += v));
  render();
  const r = st.result;
  const last = G.round + 1 >= G.N;
  let html;
  if (r.type === 'win') {
    const pl = st.players[r.p];
    html = `<h2>${L(`${G.names[r.p]} 화료`, `${G.names[r.p]}の和了`)}</h2><p class="sub">${HOW[r.how]}${r.how === 'ron' ? ` · ${G.names[r.from]}${L('에게서', 'から')}` : ''}</p>
      <div class="sets">${pl.kans.map((k) => cardsHTML(k, true)).join('')}</div>
      <ul class="toc">${r.ev.yaku.map((y) => `<li><span>${yaku(y)}${L(` <small>${y.hanja}</small>`, '')}${y.ex ? ` <small>${L('배타역', '排他役')}</small>` : ''}</span><i></i><span>${y.pts}</span></li>`).join('')}
      ${r.ev.exclusive ? '' : `<li><span>${L('조', '組')} <small>${r.ev.sets.map((t) => E.SET_NAME[t]).join(' · ')}</small></span><i></i><span>${r.ev.setPts}</span></li>`}
      <li class="sum"><span>${L('합계', '合計')}</span><i></i><span>${r.ev.total}${L('점', '点')}</span></li></ul>`;
  } else html = `<h2>${L('유국', '流局')}</h2>`;
  html += `<ul class="toc pay">${G.names.map((n, i) => `<li><span>${n}</span><i></i><span class="${pay[i] > 0 ? 'plus' : pay[i] < 0 ? 'minus' : ''}">${pay[i] > 0 ? '+' : pay[i] < 0 ? '−' : '±'}${Math.abs(pay[i])}</span><span class="tot">${num(G.scores[i])}</span></li>`).join('')}</ul>`;
  html += `<div class="row"><button type="button" class="tb primary" data-next>${last ? L('판 끝', '終わり') : L('다음 국', '次の局')}</button></div>`;
  setTimeout(() => modal(html, (el) => {
    el.querySelector('[data-next]').onclick = () => {
      closeModal();
      if (last) return showFinal();
      G.round++;
      startRound();
    };
  }), 500);
}

function showFinal() {
  const order = G.names.map((n, i) => ({ n, s: G.scores[i] })).sort((a, b) => b.s - a.s);
  const top = order[0].s;
  const winners = order.filter((o) => o.s === top).map((o) => o.n);
  modal(`<h2>${L('판 끝', '終わり')}</h2><p class="sub">${L(`${winners.join(', ')} 승리`, `${winners.join('、')}の勝ち`)}</p>
    <ul class="toc">${order.map((o, i) => `<li><span>${i + 1}. ${o.n}</span><i></i><span>${num(o.s)}${L('점', '点')}</span></li>`).join('')}</ul>
    <div class="row"><button type="button" class="tb primary" data-again>${L('한 판 더', 'もう一度')}</button><button type="button" class="tb" data-menu>${L('처음으로', '最初に戻る')}</button></div>`, (el) => {
    el.querySelector('[data-again]').onclick = () => { closeModal(); startMatch(G.N); };
    el.querySelector('[data-menu]').onclick = () => { closeModal(); show(false); };
  });
}

/* ── 창 ───────────────────────────────────────────────────────────── */

/** 여기의 창은 모두 골라야 닫힌다 */
const modal = (html, bind) => open(html, bind, { lock: true });

/* ── 시작 ─────────────────────────────────────────────────────────── */

addDefs();
drawPlate($('#plate'));
// 한국어는 위키의 문서로 가고, 日本語는 그 문서를 옮긴 것을 여기에 보인다
if (LANG === 'ja') rules(`<ul>
  <li>親から時計回りに進む。9枚ずつ配り、残りは伏せて積む（暗牌山）。全員が一度ずつ親をすれば終わり。</li>
  <li>自分の番には、まず取、次に出をする。</li>
  <li>取：暗牌山か明牌山の一番上から1枚を閉牌（手に持った牌）に加える。または、他人のまだ埋まっていない枠から1枚を取り、自分の閉牌と合わせて、牌のある自分の枠を一つその場で組にする（奪）。</li>
  <li>置：取のすぐ後、組になった枠が一つ以上あり、残りを閉牌だけで一度に埋められるなら、まとめて置いて和了できる。</li>
  <li>出：閉牌を1枚、自分の枠に置くか、明牌山に出すか、自分の枠の1枚と取り替える（換）。枠には、組になりうる牌だけを置ける。</li>
  <li>同組：まったく同じ牌3枚、4点。齊組：同じ数で文様が三つとも違う3枚、2点。連組：同じ文様で数が続く3枚、1点。</li>
  <li>三つの枠がすべて組になり、役が一つでもあれば和了。ほかの全員から点を受け取る。</li>
  <li>榮和：だれかが明牌山に出した牌を取って置で和了できる人は、番でなくても和了できる。その牌を出した人が全員分を一人で払う。</li>
  <li>暗牌山の最後の牌を取った人の番がまた来るまで、だれも和了しなければ流局。</li>
</ul>
<ul class="toc">
  <li><span>赤組 <small>◇だけの同組か連組、一つにつき</small></span><i></i><span>1</span></li>
  <li><span>奪和 <small>奪で最後の枠を埋める</small></span><i></i><span>1</span></li>
  <li><span>置和 <small>自分の番に6枚を一度に置く</small></span><i></i><span>1</span></li>
  <li><span>冇連 <small>同組と齊組だけ</small></span><i></i><span>3</span></li>
  <li><span>帯端 <small>どの組にも1か9がある</small></span><i></i><span>3</span></li>
  <li><span>盃口 <small>同じ連組が一対</small></span><i></i><span>6</span></li>
  <li><span>三色同連 <small>三つの文様で同じ数の連組</small></span><i></i><span>8</span></li>
  <li><span>一色 <small>9枚とも同じ文様</small></span><i></i><span>12</span></li>
  <li><span>一氣通貫 <small>同じ文様の123・456・789</small></span><i></i><span>24</span></li>
  <li><span>赤一色 <small>◇の1・2・3・4・6・7・8だけ</small></span><i></i><span>36</span></li>
  <li><span>三同 <small>同組が三つ</small></span><i></i><span>48</span></li>
  <li><span>一色三同 <small>同じ文様の同組が三つ</small></span><i></i><span>96</span></li>
  <li><span>天和 <small>親が配られた9枚のまま和了</small></span><i></i><span>96</span></li>
  <li><span>連三同 <small>同じ連組が三つ</small></span><i></i><span>120</span></li>
  <li><span>三色同同 <small>三つの文様で同じ数の同組</small></span><i></i><span>120</span></li>
  <li><span>上連三同 <small>同じ文様の123が三つ</small></span><i></i><span>168</span></li>
</ul>
<p class="hint">一氣通貫から下は排他役。ほかの役と重ならず、組の点も加えない。</p>`);

starts((n) => startMatch(+n), (n) => seatsIcon(+n));
$('#wall').onclick = () => G.mode === 'take' && doTake({ type: 'wall' });
$('#river').onclick = () => G.mode === 'take' && G.st.river.length && doTake({ type: 'river' });

// 시험용: 콘솔에서 상태를 볼 수 있게
window.ilodici = G;
