/* 칩 — 화면. 전화기 하나를 가운데 두고, 차례인 사람이 누른다. 모든 수는 무를 수 있다 */
import * as P from './engine.js';
import { chipTop, piles, count } from './art.js';
import { drawPlate } from './plate.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = (n) => n.toLocaleString('en-US');
const parse = (s) => Number(String(s).replace(/[^0-9]/g, '')) || 0;

const G = {
  t: null,        // 탁자 (engine.js)
  hist: [],       // 무르기: 바꾸기 전의 탁자들 (JSON)
  next: null,     // 다음 판부터 쓸 블라인드·앤티
  add: 0,         // 지금 얹고 있는 칩 (콜 위에)
  win: null,      // 승부: 팟마다 고른 사람들
  pay: null,      // 주고받기: 고르는 중인 것
  face: false,    // 차례인 사람 쪽으로 화면을 돌리는가
  flip: false,    // 지금 거꾸로 돌려져 있는가
  lock: 0,        // 이때까지는 아래쪽 단추를 받지 않는다 (ms)
};
/* 한 사람이 두고 나면 같은 자리에 다음 사람의 단추가 온다. 두 번 눌려 남의 차례까지 넘기지 않도록 잠깐 쉰다 */
const PAUSE = new URLSearchParams(location.search).has('fast') ? 0 : 450;

/* ── 놀이마다 다른 말 ─────────────────────────────────────────────── */

const GAME = { holdem: '홀덤', seven: '세븐카드', sutda: '섯다', gostop: '고스톱', free: '직접' };
const POKER = { lead: '딜러', obj: '딜러를', to: '딜러로', mark: 'D', fold: '폴드' }, KO = { lead: '선', obj: '선을', to: '선으로', mark: '선', fold: '다이' };
const W = () => (G.t.game === 'holdem' ? POKER : KO);

/* ── 저장: 화면을 닫아도 이어서 할 수 있게 ───────────────────────── */

const KEY = 'chips.v1';
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { /* 저장하지 못해도 판은 돈다 */ } },
};
const save = () => store.set(KEY, G.t && { t: G.t, hist: G.hist, next: G.next });

/** 탁자를 바꾸는 일은 모두 여기로: 앞의 상태를 남기고, 저장하고, 다시 그린다 */
function change(f) {
  const before = JSON.stringify({ t: G.t, next: G.next });
  f(G.t);
  G.hist.push(before);
  if (G.hist.length > 40) G.hist.shift();
  G.add = 0;
  G.win = null;
  G.pay = null;
  G.lock = performance.now() + PAUSE;
  save();
  render();
  swap();
}
/** 자리가 바뀌었다는 표시 */
function swap() {
  const el = $('#panel');
  el.classList.remove('swap');
  void el.offsetWidth;
  el.classList.add('swap');
}
function undo() {
  if (!G.hist.length) return;
  Object.assign(G, JSON.parse(G.hist.pop()), { add: 0, win: null, pay: null });
  P.upgrade(G.t);
  save();
  render();
}

/* ── 말 ───────────────────────────────────────────────────────────── */

const ACT = { check: '체크', call: '콜', bet: '벳', raise: '레이즈' };
const nm = (i) => esc(G.t.players[i].name);
const actName = (k) => ACT[k] || W().fold;
const streetName = (n) => (G.t.streets ? G.t.streets[n] : `${n + 1}번째 베팅`);
const idle = () => !G.t.hand || G.t.hand.phase === 'over';

/* ── 탁자 ─────────────────────────────────────────────────────────── */

const deltaHTML = (d) => (d ? `<span class="${d > 0 ? 'plus' : 'minus'}">${d > 0 ? '+' : '−'}${fmt(Math.abs(d))}</span>` : '');

/** 자리 옆에 적는 말: 이번 베팅에서 한 것, 블라인드, 올인 */
function eventOf(i) {
  const t = G.t, h = t.hand, p = t.players[i];
  if (p.away) return '자리 비움';
  if (t.kind === 'pay') return deltaHTML(t.past.length ? t.past[t.past.length - 1].delta[i] : 0) || (p.stack ? '' : '칩 없음');
  if (!h) return '';
  if (h.phase === 'over') return h.won[i] ? `<span class="plus">+${fmt(h.won[i])}</span>` : p.stack ? '' : '칩 없음';
  if (!h.in[i]) return p.stack ? '다음 판부터' : '칩 없음';
  if (h.folded[i]) return W().fold;
  if (P.allIn(t, i)) return '<span class="allin">올인</span>';
  const last = h.log.filter((r) => r.i === i && r.street === h.street).pop();
  if (last) return actName(last.t);
  if (h.street === 0 && i === h.sbAt) return '스몰';
  if (h.street === 0 && i === h.bbAt) return '빅';
  return '';
}

/** 자리의 방향: 첫 사람이 아래, 거기서 시계 방향 (전화기를 놓은 그대로) */
const angleOf = (i) => Math.PI / 2 + (i / G.t.players.length) * 2 * Math.PI;
/**
 * 가운데 놓인 전화기를 맞은편 사람도 바로 볼 수 있게, 차례인 사람이 위쪽이면 화면을 거꾸로 돌린다.
 * 자리는 실제로 앉은 방향에 그대로 있어야 하므로 그만큼 되돌려 그린다 (renderRing). 옆 사람이면 돌리지 않는다
 */
function face() {
  const h = G.t.hand;
  if (!G.face) G.flip = false;
  else if (h && h.phase === 'bet') { const d = Math.sin(angleOf(h.turn)); if (Math.abs(d) > 0.3) G.flip = d < 0; }
  document.body.classList.toggle('flip', G.flip);
}

function renderRing() {
  const t = G.t, h = t.hand, n = t.players.length, ds = P.denoms(t);
  const dealer = t.kind === 'pay' ? -1 : idle() ? P.dealerNext(t) : t.dealer;
  let s = '';
  t.players.forEach((p, i) => {
    const a = angleOf(i) + (G.flip ? Math.PI : 0), c = Math.cos(a), d = Math.sin(a);
    const off = p.away || (h && h.phase !== 'over' && !P.live(t, i)) || (idle() && !p.stack);
    s += `<button type="button" class="seat${h && h.turn === i ? ' turn' : ''}${off ? ' off' : ''}" data-seat="${i}" style="--x:${c.toFixed(4)};--y:${d.toFixed(4)}">`
      + `<span class="nm"><span>${nm(i)}</span>${i === dealer ? `<span class="btn-d" aria-label="${W().lead}">${W().mark}</span>` : ''}</span>`
      + `<span class="st">${fmt(p.stack)}</span><span class="ev">${eventOf(i)}</span></button>`;
    if (h && h.phase === 'bet' && h.bet[i]) {
      const k = count(h.bet[i], ds).pop();
      s += `<span class="put" style="--x:${c.toFixed(4)};--y:${d.toFixed(4)}"><i class="c${k ? k[0] : 0}"></i>${fmt(h.bet[i])}</span>`;
    }
  });
  // 가운데: 앞의 베팅까지 모인 팟을 더미로, 수는 지금 낸 것까지 모두
  const total = t.carry || P.pot(t);
  const heaped = h && h.phase === 'bet' ? total - h.bet.reduce((a, b) => a + b, 0) : total;
  const forced = [t.bb && `블라인드 ${fmt(t.sb)} / ${fmt(t.bb)}`, t.ante && `앤티 ${fmt(t.ante)}`].filter(Boolean).join(' · ');
  const lbl = t.kind === 'pay' ? (t.hands ? `${t.hands}판` : GAME[t.game]) : !h ? (t.every ? GAME[t.game] : forced || GAME[t.game])
    : h.phase === 'over' ? (t.carry ? '넘어온 팟' : `${t.hands}번째 판 끝`) : h.phase === 'show' ? '승부' : `${h.again ? '재경기 · ' : ''}${streetName(h.street)}`;
  const shown = h && (h.phase !== 'over' || t.carry);
  s += `<div class="pot">${shown && heaped ? piles(heaped, ds) : ''}<span class="lbl">${lbl}</span>${shown ? `<b>${fmt(total)}</b>` : ''}${t.every ? '<span class="clock" id="clock"></span>' : ''}</div>`;
  $('#ring').innerHTML = s;
  $('#ring').dataset.kind = t.kind;
  $('#ring').dataset.crowd = n > 7 ? 'many' : n > 4 ? 'some' : 'few';
  renderClock();
}

/** 판돈이 오르기까지 남은 시간. 때가 되면 다음 판부터 오른다 */
const stakesText = (x) => (x.bb ? `${fmt(x.sb)} / ${fmt(x.bb)}` : `앤티 ${fmt(x.ante || x.min)}`);
function renderClock() {
  const el = $('#clock'), t = G.t;
  if (!el || !t) return;
  const s = Math.ceil(P.timeLeft(t, Date.now()) / 1000);
  el.textContent = s ? `${stakesText(t)} · ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : `다음 판부터 ${stakesText(P.nextStakes(t))}`;
}
setInterval(renderClock, 1000);

/** 한 번에 얹기. 한국식 놀이는 삥·따당·쿼터·하프, 홀덤은 최소·하프·팟 */
function quicks(o) {
  const t = G.t, r = o.raise;
  const list = t.game === 'holdem' ? [['min', '최소'], ['half', '하프'], ['pot', '팟']]
    : [o.bet ? ['double', '따당'] : ['min', '삥'], ['quarter', '쿼터'], ['half', '하프'], ...(t.limit === 0.5 ? [] : [['pot', '팟']])];
  return [...list, ...(r.all ? [['all', '올인']] : []), ['clear', '지우기']];
}
/** 얹을 칩. 비율은 콜한 뒤의 팟, 따당은 지금 최고액의 두 배 */
function sizeOf(k, o) {
  const t = G.t, r = o.raise, u = P.unit(t), base = P.pot(t) + o.call;
  const part = (f) => Math.max(r.min, Math.floor((base * f) / u) * u);
  return Math.min(r.max, { min: r.min, double: Math.max(r.min, t.hand.high), quarter: part(0.25), half: part(0.5), pot: part(1), all: r.max, clear: 0 }[k]);
}

/* ── 차례인 사람의 자리 ───────────────────────────────────────────── */

const who = (i, right) => `<div class="who actor"><span class="nm">${nm(i)}</span><span class="lead-dots"></span><span class="pt">${right}</span></div>`;

function renderBet() {
  const t = G.t, h = t.hand, o = P.options(t), r = o.raise, p = t.players[o.i];
  const ds = P.denoms(t);
  const by = r ? Math.min(G.add, r.max) : 0;
  const all = r && r.all && by === r.max;
  const callTxt = o.call ? `<span>${o.callAllIn ? '올인 콜' : '콜'}</span><small>${fmt(o.call)}</small>` : '<span>체크</span>';
  const to = h.bet[o.i] + o.call + by;
  let raiseTxt = `<span>${o.bet ? '레이즈' : '벳'}</span><small>${r ? `${fmt(r.min)}부터` : '할 수 없음'}</small>`;
  if (by) raiseTxt = by < r.min ? `<span>${o.bet ? '레이즈' : '벳'}</span><small>+${fmt(by)} · ${fmt(r.min)}부터</small>`
    : `<span>${all ? '올인' : o.bet ? '레이즈' : '벳'}</span><small>${o.bet ? `+${fmt(by)} · 모두 ${fmt(to)}` : fmt(by)}</small>`;
  const can = r && by >= r.min;
  const leadable = t.game !== 'sutda' && t.players.some((_, i) => P.canLead(t, i));
  $('#panel').innerHTML = who(o.i, by ? `${fmt(p.stack - o.call - by)} 남음` : fmt(p.stack))
    + `<div class="tray">${ds.map((d, k) => `<button type="button" data-chip="${d}" aria-label="${fmt(d)} 얹기"${r && by < r.max && d <= r.max ? '' : ' disabled'}>${chipTop(k, d)}</button>`).join('')}</div>`
    + `<div class="quick">${r ? quicks(o).map(([k, label]) => `<button type="button" class="tb" data-by="${k}"${k === 'clear' && !by ? ' disabled' : ''}>${label}</button>`).join('') : ''}</div>`
    + `<div class="do"><button type="button" data-act="fold">${W().fold}</button><button type="button" data-act="${o.call ? 'call' : 'check'}"${can ? '' : ' class="set"'}>${callTxt}</button>`
    + `<button type="button" data-act="raise"${can ? ' class="set"' : ' disabled'}>${raiseTxt}</button></div>`
    + (t.players.some((_, i) => P.canRejoin(t, i)) ? `<p>죽은 사람도 자기 자리를 눌러 다시 낄 수 있다.</p>` : leadable ? '<p>먼저 할 사람이 따로 있으면 그 자리를 누른다.</p>' : '');
}

/** 승부: 팟마다 이긴 사람을 고른다. 앞의 팟에서 고른 사람은 다음 팟에도 미리 골라 둔다 */
function renderShow() {
  const t = G.t, h = t.hand, ps = P.pots(t);
  if (!G.win) G.win = ps.map((p) => ({ set: p.who.length === 1 ? p.who.slice() : [], own: false }));
  const ok = G.win.every((w) => w.set.length);
  const runout = t.streets && h.street < t.streets.length - 1;
  $('#panel').innerHTML = `<h2>누가 이겼나</h2><p>${runout ? '더 걸 칩이 없다. 남은 공유 카드를 모두 펼친 뒤 고른다. ' : ''}비겼으면 여럿을 고른다.</p>`
    + ps.map((p, k) => `<div class="potpick"><div class="who"><span class="nm">${ps.length === 1 ? '팟' : k ? `사이드 팟${ps.length > 2 ? ` ${k}` : ''}` : '메인 팟'}</span><span class="lead-dots"></span><span class="pt">${fmt(p.amount)}</span></div>`
      + `<div class="winners">${p.who.map((i) => `<button type="button" data-pot="${k}" data-win="${i}" aria-pressed="${G.win[k].set.includes(i)}"${p.who.length === 1 ? ' disabled' : ''}>${nm(i)}</button>`).join('')}</div></div>`).join('')
    + `<button type="button" class="go stay" data-do="settle"${ok ? '' : ' disabled'}>팟 가져가기</button>`
    + (t.game === 'holdem' ? '' : '<div class="quick"><button type="button" class="tb" data-do="replay">남은 사람끼리 다시</button><button type="button" class="tb" data-do="carry">팟 넘기고 모두 다시</button></div>');
}

function pickWinner(k, i) {
  const ps = P.pots(G.t), w = G.win[k];
  w.set = w.set.includes(i) ? w.set.filter((x) => x !== i) : [...w.set, i];
  w.own = true;
  for (let j = k + 1; j < ps.length; j++) {
    if (G.win[j].own || ps[j].who.length === 1) continue;
    G.win[j].set = G.win[j - 1].set.filter((x) => ps[j].who.includes(x));
  }
  renderShow();
}

function renderIdle() {
  const t = G.t, h = t.hand;
  const d = P.dealerNext(t), ok = P.canStart(t);
  const won = h ? h.winners : [];
  const broke = t.players.map((_, i) => i).filter((i) => !t.players[i].stack && !t.players[i].away);
  $('#panel').innerHTML = `<h2>${!h ? '첫 판' : h.drawn ? '무승부' : `${won.map(nm).join(', ')} 승리`}</h2>`
    + (!h ? `<p>자리를 누르면 이름과 칩, ${W().obj} 바꿀 수 있다.</p>` : h.drawn ? `<p>팟 ${fmt(t.carry)}은 다음 판으로 넘어간다.</p>` : '')
    + `<ul class="toc">${won.map((i) => `<li><span>${nm(i)}</span><i></i><span class="plus">+${fmt(h.won[i])}</span></li>`).join('')}`
    + `${broke.map((i) => `<li><span>${nm(i)} <small>칩 없음</small></span><i></i><button type="button" class="tb" data-rebuy="${i}">${fmt(t.start)} 더하기</button></li>`).join('')}</ul>`
    + `<button type="button" class="go stay" data-do="start"${ok ? '' : ' disabled'}>${ok ? `${h ? '다음 판' : '시작'} · ${W().lead} ${nm(d)}` : '칩이 있는 사람이 둘은 있어야 한다'}</button>`
    + `<div class="quick">${h ? '<button type="button" class="tb" data-do="side">따로 주고받기</button>' : `<button type="button" class="tb" data-do="face" aria-pressed="${G.face}">차례인 사람 쪽으로 화면 돌리기: ${G.face ? '켬' : '끔'}</button>`}</div>`;
}

/**
 * 주고받기. 고스톱에서는 이것이 판 전체이고, 다른 놀이에서는 땡값이나 따로 한 내기를 창에서 건넨다.
 * 한 사람을 고르고 한 사람당 칩을 얹는다. 나머지는 저마다 ×1·×2·×4·×8·뺌 (피박·광박처럼)
 */
const TIMES = [1, 2, 4, 8, 0];
function renderPay(el, done) {
  const at = el.scrollTop;
  const t = G.t, ds = P.denoms(t);
  const s = G.pay || (G.pay = { who: null, dir: 1, each: 0, mul: {} });
  const here = t.players.map((_, i) => i).filter((i) => !t.players[i].away);
  const rest = here.filter((i) => i !== s.who);
  const want = (i) => s.each * TIMES[s.mul[i] || 0];
  // 실제로 오가는 칩 (모자라면 있는 만큼)
  let purse = s.who == null ? 0 : t.players[s.who].stack;
  const real = Object.fromEntries(rest.map((i) => { const x = Math.min(want(i), s.dir > 0 ? t.players[i].stack : purse); if (s.dir < 0) purse -= x; return [i, x]; }));
  const sum = rest.reduce((a, i) => a + real[i], 0);
  el.innerHTML = `${done ? '<h2>따로 주고받기</h2>' : s.who == null ? '<h2>주고받기</h2>' : ''}
    <div class="winners">${here.map((i) => `<button type="button" data-p="who" data-i="${i}" aria-pressed="${s.who === i}">${nm(i)}</button>`).join('')}</div>
    ${s.who == null ? '<p>받거나 낼 한 사람을 고른다.</p>' : `
    <div class="do two dir"><button type="button" data-p="dir" data-i="1"${s.dir > 0 ? ' class="set"' : ''}>받는다</button><button type="button" data-p="dir" data-i="-1"${s.dir < 0 ? ' class="set"' : ''}>낸다</button></div>
    <div class="who each"><span class="nm">한 사람당</span><span class="lead-dots"></span><span class="pt">${fmt(s.each)}</span><button type="button" class="tb" data-p="clear"${s.each ? '' : ' disabled'}>지우기</button></div>
    <div class="tray">${ds.map((d, k) => `<button type="button" data-p="chip" data-i="${d}" aria-label="${fmt(d)} 얹기">${chipTop(k, d)}</button>`).join('')}</div>
    <ul class="toc">${rest.map((i) => `<li><button type="button" class="tb" data-p="mul" data-i="${i}">${nm(i)} <b>${TIMES[s.mul[i] || 0] ? `×${TIMES[s.mul[i] || 0]}` : '뺌'}</b></button>${real[i] < want(i) ? '<small>있는 만큼</small>' : ''}<i></i>${deltaHTML(-s.dir * real[i]) || '<span>0</span>'}</li>`).join('')}</ul>
    <button type="button" class="go stay" data-p="ok"${sum ? '' : ' disabled'}>${sum ? `${nm(s.who)} ${s.dir > 0 ? '+' : '−'}${fmt(sum)}` : '칩을 얹는다'}</button>`}
    ${done ? '<div class="row"><button type="button" class="tb" data-x>닫기</button></div>' : ''}`;
  el.onclick = (e) => {
    const b = e.target.closest('[data-p]');
    if (!b || b.disabled) return;
    const i = +b.dataset.i;
    if (b.dataset.p === 'ok') {
      const list = rest.filter(want).map((j) => ({ i: j, amount: want(j) })), { who: w, dir } = s;
      el.onclick = null;
      if (done) done();
      return change((x) => P.transfer(x, w, dir, list));
    }
    ({ who: () => { s.who = s.who === i ? null : i; }, dir: () => { s.dir = i; }, chip: () => { s.each += i; }, clear: () => { s.each = 0; },
      mul: () => { s.mul[i] = ((s.mul[i] || 0) + 1) % TIMES.length; } }[b.dataset.p]());
    renderPay(el, done);
  };
  el.scrollTop = at;   // 다시 그려도 보던 자리 그대로
  const x = el.querySelector('[data-x]');
  if (x) x.onclick = () => { el.onclick = null; G.pay = null; done(); };
}

function renderPanel() {
  $('#panel').onclick = null;
  $('#panel').scrollTop = 0;
  const h = G.t.hand;
  if (G.t.kind === 'pay') return renderPay($('#panel'));
  if (idle()) return renderIdle();
  if (h.phase === 'show') return renderShow();
  if (h.phase === 'between') {
    $('#panel').innerHTML = `<h2>${streetName(h.street)} 끝</h2><p>패를 돌렸으면 다음 베팅으로, 다 돌렸으면 승부로.</p>`
      + '<div class="do two"><button type="button" data-do="next">다음 베팅</button><button type="button" data-do="show">승부</button></div>';
    return;
  }
  renderBet();
}

function renderFoot() {
  $('#foot').innerHTML = `<button type="button" data-do="undo"${G.hist.length ? '' : ' disabled'}>무르기</button><button type="button" data-do="log">기록</button><button type="button" data-do="config">설정</button>`;
}
/** 기록: 이번 판에 둔 것과 지난 판들 */
function logModal() {
  const t = G.t, h = t.hand;
  let st = -1;
  const now = h && t.kind === 'pot' ? h.log.map((r) => {
    const head = r.street !== st ? `<li class="st">${streetName(r.street)}</li>` : '';
    st = r.street;
    const amt = r.t === 'raise' ? ` +${fmt(r.amount)} · 모두 ${fmt(r.to)}` : r.amount ? ` ${fmt(r.amount)}` : '';
    return `${head}<li><b>${nm(r.i)}</b> ${actName(r.t)}${amt}${r.allin ? ' · 올인' : ''}</li>`;
  }).join('') : '';
  const past = t.past.slice().reverse().map((x) => `<li><span class="at">${x.side ? '따로' : x.at}</span><span>${x.delta.map((d, i) => (d ? `<b>${nm(i)}</b>&nbsp;${deltaHTML(d)}` : '')).filter(Boolean).join(' ') || '±0'}</span></li>`).join('');
  modal(`<h2>기록</h2>
    ${now ? `<h3>${idle() ? '마지막 판' : '이번 판'}</h3><ul class="hist">${now}</ul>` : ''}
    ${past ? `<h3>지난 판</h3><ul class="hist past">${past}</ul>` : ''}
    ${now || past ? '' : '<p>아직 아무것도 없다.</p>'}
    <div class="row"><button type="button" class="tb primary" data-x>닫기</button></div>`);
}

function render() { face(); renderRing(); renderPanel(); renderFoot(); }

/* ── 누르기 ───────────────────────────────────────────────────────── */

/** 규칙을 바꾼다. 판돈이 달라졌으면 거기서부터 다시 한 단계씩 센다 */
function setRules(t, r) {
  const moved = ['sb', 'bb', 'ante', 'min', 'every'].some((k) => t[k] !== r[k]);
  Object.assign(t, r);
  if (moved) P.setBase(t);
}
const applyNext = (t) => { if (G.next) { setRules(t, G.next); G.next = null; } };
const buzz = (ms) => { if (navigator.vibrate) navigator.vibrate(ms); };   // 되는 기기에서만
const DO = {
  start: () => change((t) => { applyNext(t); P.tick(t, Date.now()); P.startHand(t); }),
  next: () => change((t) => P.nextStreet(t)),
  show: () => change((t) => P.toShowdown(t)),
  settle: () => { const w = G.win.map((x) => x.set); change((t) => P.settle(t, w)); },
  replay: () => change((t) => P.replay(t)),
  carry: () => change((t) => P.carryOver(t)),
  side: () => { G.pay = null; modal('', (el) => renderPay(el, closeModal)); },
  undo,
  log: () => logModal(),
  face: () => { setFace(!G.face); render(); },
  config: () => configModal(),
};

$('#table').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b || b.disabled || !G.t || (performance.now() < G.lock && b.closest('#panel'))) return;
  const d = b.dataset;
  buzz(d.act ? 20 : 8);
  if (d.do) DO[d.do]();
  else if (d.seat) seatModal(+d.seat);
  else if (d.win) pickWinner(+d.pot, +d.win);
  else if (d.rebuy) change((t) => P.rebuy(t, +d.rebuy, t.start));
  else if (d.act) { const by = G.add; change((t) => P.act(t, d.act === 'raise' ? { t: 'raise', by: Math.min(by, P.options(t).raise.max) } : { t: d.act })); }
  else if (d.chip || d.by) {
    const o = P.options(G.t);
    G.add = d.chip ? Math.min(G.add + +d.chip, o.raise.max) : sizeOf(d.by, o);
    renderBet();
  }
});

/* ── 창 ───────────────────────────────────────────────────────────── */

/** top: 글자판이 올라오는 창이면 위에 붙인다 */
function modal(html, bind, top = false) {
  $('#modal').classList.toggle('top', top);
  $('#modalBox').innerHTML = html;
  $('#modalBox').scrollTop = 0;
  $('#modal').hidden = false;
  const x = $('#modalBox [data-x]');
  if (x) x.onclick = closeModal;
  bind && bind($('#modalBox'));
}
function closeModal() { $('#modal').hidden = true; $('#modalBox').onclick = null; }
$('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal') closeModal(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });
/** 수를 적는 칸은 벗어날 때 쉼표를 넣는다 */
document.addEventListener('focusout', (e) => { if (e.target.matches('input[inputmode=numeric]')) e.target.value = fmt(parse(e.target.value)); });
// 빅은 보통 스몰의 두 배
$('#modal').addEventListener('change', (e) => { const bb = $('#modal [name=bb]'); if (e.target.name === 'sb' && bb) bb.value = fmt(parse(e.target.value) * 2); });
document.addEventListener('focusin', (e) => { if (e.target.matches('input[inputmode=numeric]')) e.target.select(); });

const field = (label, name, value, numeric = true) => `<label class="field"><span>${label}</span><i></i><input name="${name}" value="${numeric ? fmt(value) : esc(value)}"${numeric ? ' inputmode="numeric"' : ' maxlength="12"'}></label>`;
const val = (el, name) => el.querySelector(`[name=${name}]`).value;

function seatModal(i) {
  const t = G.t, p = t.players[i];
  const playing = !idle() && P.live(t, i);
  const act = (k, label) => `<button type="button" class="tb" data-k="${k}">${label}</button>`;
  const more = P.canRebuy(t, i) ? [t.start / 2, t.start, t.start * 2].map((x) => Math.round(x)) : [];
  modal(`<h2>${esc(p.name)}</h2><p class="sub">칩 ${fmt(p.stack)}</p>
    ${field('이름', 'name', p.name, false)}
    ${more.length ? `<h3>칩 더하기</h3><div class="quick">${more.map((x) => `<button type="button" class="tb" data-add="${x}">+${fmt(x)}</button>`).join('')}</div>` : ''}
    <div class="acts">${P.canLead(t, i) ? act('lead', '이 사람부터 베팅') : ''}${P.canRejoin(t, i) ? act('rejoin', `${fmt(P.rejoinCost(t))} 내고 다시 낀다`) : ''}
      ${t.kind === 'pot' && idle() && !p.away && p.stack && P.dealerNext(t) !== i ? act('dealer', `다음 판의 ${W().to}`) : ''}
      ${playing ? '' : act('away', p.away ? '돌아왔다' : '자리를 비운다')}</div>
    ${playing ? '<p>판이 도는 동안에는 칩을 더하거나 자리를 비울 수 없다.</p>' : ''}
    <div class="row"><button type="button" class="tb primary" data-x>닫기</button></div>`, (el) => {
    // 이름은 칸을 벗어나면 바로 바뀐다 (무르기에는 들지 않는다)
    el.querySelector('[name=name]').onchange = (e) => { p.name = e.target.value.trim() || p.name; save(); render(); };
    el.querySelectorAll('[data-add]').forEach((b) => (b.onclick = () => { closeModal(); change((x) => P.rebuy(x, i, +b.dataset.add)); }));
    el.querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => {
      closeModal();
      change((x) => ({
        lead: () => P.lead(x, i), rejoin: () => P.rejoin(x, i),
        dealer: () => { x.nextDealer = i; }, away: () => { x.players[i].away = !x.players[i].away; },
      }[b.dataset.k]()));
    }));
  }, true);
}

/* ── 규칙을 적는 칸: 처음 화면과 설정이 함께 쓴다 ─────────────────── */

const pick = (label, name, value, opts) => `<label class="field"><span>${label}</span><i></i><select name="${name}">${opts.map(([v, x]) => `<option value="${v}"${String(v) === String(value) ? ' selected' : ''}>${x}</option>`).join('')}</select></label>`;
function rulesHTML(game, r) {
  if (r.kind === 'pay') return field('가장 작은 칩', 'min', r.min);
  const free = game === 'free', blind = free || game === 'holdem';
  return (blind ? field('스몰 블라인드', 'sb', r.sb) + field('빅 블라인드', 'bb', r.bb) : '') + field('앤티', 'ante', r.ante)
    + (free ? field('가장 작은 베팅', 'min', r.min) : '')
    + pick('한 번에 거는 한도', 'limit', r.limit, [[0, '없음'], [0.5, '하프'], [1, '팟']])
    + (free ? pick('첫 베팅', 'first', r.first, [['self', '선부터'], ['next', '선 다음 사람부터']]) : '')
    + (game === 'holdem' ? '' : pick('다음 판의 선', 'next', r.next, [['winner', '이긴 사람'], ['turn', '시계 방향으로']]))
    + pick(blind ? '블라인드 올리기' : '앤티 올리기', 'every', r.every, [[0, '없음'], ...[10, 15, 20, 30].map((m) => [m, `${m}분마다`])]);
}
/** 칸에서 규칙을 읽는다. 말이 안 되면 { bad: 까닭 } */
function readRules(el, base) {
  const r = { ...base };
  for (const k of ['sb', 'bb', 'ante', 'min']) if (el.querySelector(`[name=${k}]`)) r[k] = parse(val(el, k));
  for (const k of ['first', 'next']) if (el.querySelector(`[name=${k}]`)) r[k] = val(el, k);
  for (const k of ['limit', 'every']) if (el.querySelector(`[name=${k}]`)) r[k] = Number(val(el, k));
  if (r.kind === 'pot' && !el.querySelector('[name=min]')) r.min = r.bb || r.ante;
  if (r.bb < r.sb) return { bad: '빅 블라인드는 스몰 블라인드보다 작을 수 없다.' };
  if (r.bb && r.min < r.bb) r.min = r.bb;
  if (!r.min) return { bad: r.bb === 0 && el.querySelector('[name=sb]') && !el.querySelector('[name=min]') ? '블라인드를 적는다.' : el.querySelector('[name=min]') ? '0보다 큰 수를 적는다.' : '앤티를 적는다.' };
  return r;
}
const RULE_KEYS = ['sb', 'bb', 'ante', 'min', 'limit', 'first', 'next', 'every'];
const rulesOf = (t) => Object.fromEntries(RULE_KEYS.map((k) => [k, t[k]]));

function configModal() {
  const t = G.t, cur = { kind: t.kind, ...rulesOf(t), ...G.next };
  modal(`<h2>설정</h2><p class="sub">다음 판부터</p>
    ${rulesHTML(t.game, cur)}
    ${t.players.length < 10 ? field('새로 앉는 사람', 'join', '', false) : ''}
    ${t.kind === 'pot' ? pick('차례인 사람 쪽으로 화면을', 'face', G.face ? 1 : 0, [[0, '그대로'], [1, '돌린다']]) : ''}
    <p class="err"></p>
    <div class="row"><button type="button" class="tb" data-x>닫기</button><button type="button" class="tb primary" data-ok>바꾸기</button></div>
    <div class="acts"><button type="button" class="tb" data-end>이 탁자를 끝낸다</button></div>`, (el) => {
    el.querySelector('[data-ok]').onclick = () => {
      const nx = readRules(el, cur);
      if (nx.bad) { el.querySelector('.err').textContent = nx.bad; return; }
      const name = el.querySelector('[name=join]') ? val(el, 'join').trim() : '';
      if (el.querySelector('[name=face]')) setFace(val(el, 'face') === '1');
      closeModal();
      // 바뀐 것이 화면 방향뿐이면 무르기에 남기지 않는다
      if (!name && JSON.stringify(rulesOf(nx)) === JSON.stringify(rulesOf(cur))) return render();
      change((x) => {
        if (idle()) setRules(x, rulesOf(nx)); else G.next = rulesOf(nx);
        if (name) P.join(x, name);
      });
    };
    el.querySelector('[data-end]').onclick = () => settleModal(true);
  }, true);
}

/** 누가 누구에게 얼마: 가장 많이 잃은 사람부터 가장 많이 딴 사람에게. 되도록 적은 번으로 */
function settleUp(list) {
  const lose = list.filter((x) => x.d < 0).map((x) => ({ ...x, d: -x.d })), gain = list.filter((x) => x.d > 0).map((x) => ({ ...x }));
  const out = [];
  while (lose.some((x) => x.d) && gain.some((x) => x.d)) {
    lose.sort((a, b) => b.d - a.d); gain.sort((a, b) => b.d - a.d);
    // 딱 맞는 짝이 있으면 먼저
    const g = gain.find((x) => x.d === lose[0].d) || gain[0];
    const amount = Math.min(lose[0].d, g.d);
    out.push({ from: lose[0].name, to: g.name, amount });
    lose[0].d -= amount; g.d -= amount;
  }
  return out;
}

/** 정산: 산 칩과 지금 칩의 차. 도는 판에 낸 칩은 아직 낸 사람의 것으로 센다 */
function settleModal(end = false) {
  const t = G.t, h = t.hand;
  const left = t.carry || (idle() ? 0 : h.carry - h.sunk.reduce((a, b) => a + b, 0));   // 비겨서 넘긴 팟은 아직 누구의 것도 아니다
  const rows = t.players.map((p, i) => ({ name: esc(p.name), buyin: p.buyin, now: p.stack + (h && h.phase !== 'over' ? (h.put[i] || 0) + (h.sunk[i] || 0) : 0) }))
    .sort((a, b) => (b.now - b.buyin) - (a.now - a.buyin));
  const pays = settleUp(rows.map((r) => ({ name: r.name, d: r.now - r.buyin })));
  modal(`<h2>${end ? '탁자를 끝낸다' : '정산'}</h2><p class="sub">${t.hands}판${idle() ? '' : ' · 도는 판에 낸 칩은 낸 사람의 것으로 셈'}${left ? ` · 넘긴 팟 ${fmt(left)}은 따로` : ''}</p>
    <ul class="toc">${rows.map((r) => { const d = r.now - r.buyin; return `<li><span>${r.name} <small>${fmt(r.buyin)} → ${fmt(r.now)}</small></span><i></i><span class="${d > 0 ? 'plus' : d < 0 ? 'minus' : ''}">${d > 0 ? '+' : d < 0 ? '−' : '±'}${fmt(Math.abs(d))}</span></li>`; }).join('')}</ul>
    ${pays.length ? `<h3>주고받을 것</h3><ul class="toc">${pays.map((x) => `<li><span>${x.from} → ${x.to}</span><i></i><span>${fmt(x.amount)}</span></li>`).join('')}</ul>
    <div class="acts"><button type="button" class="tb" data-send>정산 보내기</button></div>` : ''}
    <div class="row">${end ? '<button type="button" class="tb" data-x>그만두기</button><button type="button" class="tb primary" data-end>끝내기</button>' : '<button type="button" class="tb primary" data-x>닫기</button>'}</div>`, (el) => {
    const send = el.querySelector('[data-send]');
    if (send) send.onclick = async () => {
      const sign = (d) => `${d > 0 ? '+' : d < 0 ? '−' : '±'}${fmt(Math.abs(d))}`;
      const plain = (s) => { const x = document.createElement('i'); x.innerHTML = s; return x.textContent; };
      const text = plain([`칩 정산 · ${GAME[t.game] === '직접' ? '' : `${GAME[t.game]} `}${t.hands}판`, ...rows.map((r) => `${r.name} ${sign(r.now - r.buyin)}`), '', ...pays.map((x) => `${x.from} → ${x.to} ${fmt(x.amount)}`)].join('\n'));
      try {
        if (navigator.share) await navigator.share({ text });
        else { await navigator.clipboard.writeText(text); send.textContent = '복사했다'; }
      } catch (e) { if (e.name !== 'AbortError') send.textContent = '보내지 못했다'; }
    };
    if (end) el.querySelector('[data-end]').onclick = () => { closeModal(); Object.assign(G, { t: null, hist: [], next: null, pay: null }); save(); show(false); };
  });
}
$('#settleBtn').onclick = () => settleModal();

/* ── 처음 화면 ────────────────────────────────────────────────────── */

/* 늘 쓰는 것은 −·+ 로 고르고, 글자판이 필요한 것(이름, 드문 규칙)만 창에서 적는다 */
const ABOUT = {
  holdem: '블라인드를 내고 네 번 베팅한다.', seven: '앤티를 내고, 몇 번 베팅할지는 그때그때 정한다.',
  sutda: '앤티를 내고 선부터 베팅한다. 구사면 팟을 두고 다시.',
  gostop: '팟 없이, 판이 끝나면 이긴 사람에게 저마다 낸다.', free: '무엇이든. 다른 규칙에서 직접 정한다.',
};
const STACKS = [1000, 2000, 3000, 5000, 10000, 20000, 30000, 50000, 100000, 200000, 300000, 500000, 1000000];
const BETS = [1, 5, 10, 25, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000, 100000];

const was = store.get('chips.setup') || {};
const S = { game: GAME[was.game] ? was.game : 'holdem', n: 4, stack: 10000, rules: null, ...was, names: Array.from({ length: 10 }, (_, i) => (store.get('chips.names') || [])[i] || '') };
const preset = (game) => ({ ...P.RULES, ...P.PRESETS[game] });
if (!S.rules) S.rules = preset(S.game);
const keepSetup = () => { store.set('chips.setup', { game: S.game, n: S.n, stack: S.stack, rules: S.rules }); store.set('chips.names', S.names); };

/** 사다리에서 다음 값. 끝이면 그대로 */
const rung = (list, v, d) => (d > 0 ? list.find((x) => x > v) : list.filter((x) => x < v).pop()) ?? v;
/** 한 줄에 하나: [이름, 보이는 값, 바꾸기(방향) → 바뀌었는가] */
function lines() {
  const r = S.rules;
  const set = (o, k, v) => { const moved = o[k] !== v; o[k] = v; return moved; };
  const out = {
    n: ['사람', `${S.n}명`, (d) => set(S, 'n', Math.min(10, Math.max(2, S.n + d)))],
    stack: ['한 사람의 칩', fmt(S.stack), (d) => set(S, 'stack', rung(STACKS, S.stack, d))],
  };
  if (r.kind === 'pay') out.min = ['가장 작은 칩', fmt(r.min), (d) => set(r, 'min', rung(BETS, r.min, d))];
  else if (S.game === 'holdem') out.sb = ['블라인드', `${fmt(r.sb)} / ${fmt(r.bb)}`, (d) => { const m = set(r, 'sb', rung(BETS, r.sb, d)); r.bb = r.min = r.sb * 2; return m; }];
  else out.ante = ['앤티', fmt(r.ante), (d) => { const m = set(r, 'ante', rung(S.game === 'free' ? [0, ...BETS] : BETS, r.ante, d)); if (S.game !== 'free') r.min = r.ante; return m; }];
  return out;
}
function renderSetup() {
  document.querySelector(`[name=game][value=${S.game}]`).checked = true;
  $('#about').textContent = ABOUT[S.game];
  $('#lines').innerHTML = Object.entries(lines()).map(([k, [label, value]]) => `<div class="line"><span>${label}</span><i></i><span class="step">`
    + `<button type="button" data-k="${k}" data-d="-1" aria-label="${label} 줄이기">−</button><output>${value}</output><button type="button" data-k="${k}" data-d="1" aria-label="${label} 늘리기">+</button></span></div>`).join('');
  $('#setupErr').textContent = '';
  const saved = store.get(KEY);
  $('#resume').hidden = !saved;
  if (saved) $('#resumeBtn').textContent = `하던 판 이어 하기 · ${GAME[saved.t.game]} ${saved.t.players.length}명 ${saved.t.hands}판`;
}
$('#lines').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const { k, d } = b.dataset;
  if (!lines()[k][2](+d)) return;
  buzz(8);
  keepSetup();
  // 값만 바꾼다: 단추를 새로 그리면 이어서 누를 때 놓친다
  b.closest('.step').querySelector('output').textContent = lines()[k][1];
};
$('#setup').addEventListener('change', (e) => { if (e.target.name === 'game') { S.game = e.target.value; S.rules = preset(S.game); keepSetup(); renderSetup(); } });

$('#namesBtn').onclick = () => modal(`<h2>이름</h2><p class="sub">시계 방향으로 앉은 순서대로. 첫 사람이 첫 선(딜러)</p>
  <ol id="namesList">${S.names.slice(0, S.n).map((n, i) => `<li><input value="${esc(n)}" placeholder="${i + 1}번" maxlength="12" enterkeyhint="${i < S.n - 1 ? 'next' : 'done'}" autocomplete="off" aria-label="${i + 1}번째 사람"></li>`).join('')}</ol>
  <div class="row"><button type="button" class="tb primary" data-x>완료</button></div>`, (el) => {
  const ins = [...el.querySelectorAll('input')];
  ins.forEach((x, i) => {
    x.oninput = () => { S.names[i] = x.value.trim(); keepSetup(); };
    x.onkeydown = (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); if (ins[i + 1]) ins[i + 1].focus(); else { x.blur(); closeModal(); } } };
  });
}, true);

function rulesModal(kind) {
  const r = kind ? { ...preset(S.game), kind } : S.rules;
  modal(`<h2>${GAME[S.game]}${S.game === 'free' ? '' : '의'} 규칙</h2>
    ${S.game === 'free' ? pick('칩은', 'kind', r.kind, [['pot', '팟에 모은다'], ['pay', '사람끼리 주고받는다']]) : ''}
    ${field('한 사람의 칩', 'stack', S.stack)}${rulesHTML(S.game, r)}
    <p class="err"></p>
    <div class="row"><button type="button" class="tb" data-reset>기본값으로</button><button type="button" class="tb primary" data-ok>완료</button></div>`, (el) => {
    const k = el.querySelector('[name=kind]');
    if (k) k.onchange = () => rulesModal(k.value);
    el.querySelector('[data-reset]').onclick = () => { S.rules = preset(S.game); S.stack = 10000; keepSetup(); renderSetup(); rulesModal(); };
    el.querySelector('[data-ok]').onclick = () => {
      const nx = readRules(el, r);
      if (nx.bad) { el.querySelector('.err').textContent = nx.bad; return; }
      S.rules = nx;
      S.stack = parse(val(el, 'stack')) || S.stack;
      keepSetup(); closeModal(); renderSetup();
    };
  }, true);
}
$('#rulesBtn').onclick = () => rulesModal();

$('#setup').onsubmit = (e) => {
  e.preventDefault();
  if (S.stack < Math.max(S.rules.min, S.rules.ante)) { $('#setupErr').textContent = '한 사람의 칩이 첫 베팅보다 적다.'; return; }
  Object.assign(G, { t: P.newTable({ game: S.game, ...S.rules, stack: S.stack, names: S.names.slice(0, S.n).map((n, i) => n || `${i + 1}번`) }), hist: [], next: null, add: 0, win: null, pay: null });
  save();
  show(true);
};

/** 치는 동안 화면이 꺼지지 않게 (되는 기기에서만) */
let lock = null;
async function awake() { try { lock = document.body.classList.contains('playing') && navigator.wakeLock ? await navigator.wakeLock.request('screen') : null; } catch { lock = null; } }
document.addEventListener('visibilitychange', () => { if (!document.hidden) awake(); });

function setFace(on) { G.face = on; store.set('chips.face', on || null); }

function show(playing) {
  $('#start').hidden = playing;
  $('#table').hidden = !playing;
  document.body.classList.toggle('playing', playing);
  if (playing) { awake(); render(); } else { G.flip = false; document.body.classList.remove('flip'); renderSetup(); }
  if (!playing && lock) { lock.release().catch(() => {}); lock = null; }
  scrollTo(0, 0);
}
$('#resumeBtn').onclick = () => { Object.assign(G, store.get(KEY), { add: 0, win: null, pay: null }); P.upgrade(G.t); show(true); };

drawPlate($('#plate'));
renderSetup();
G.face = !!store.get('chips.face');

/* ── 앱처럼: 한 번 열어 두면 인터넷 없이도 돈다 (sw.js) ─────────────── */

const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
$('#install').hidden = !!standalone || !matchMedia('(pointer: coarse)').matches;
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then((reg) => {
    // 처음 열 때는 일꾼보다 먼저 받은 것들이 있으므로, 그 주소를 알려 주어 담게 한다
    const tell = () => reg.active.postMessage(performance.getEntriesByType('resource').map((x) => x.name));
    if (document.readyState === 'complete') setTimeout(tell, 1500); else addEventListener('load', () => setTimeout(tell, 1500));
  }).catch(() => { /* 없어도 판은 돈다 */ });
}

// 시험용
window.chips = G;
