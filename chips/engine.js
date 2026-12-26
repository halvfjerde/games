/*
 * 칩 — 베팅 엔진. 카드도 화투도 진짜로 하고, 칩만 여기서 센다. 화면과 떨어진 순수 함수 모음.
 *
 * 놀이마다 다른 것은 모두 규칙(RULES)의 값이고, 이름난 놀이(PRESETS)는 그 값을 미리 채운 것일 뿐이다.
 *   kind    'pot' 팟에 모아 이긴 사람이 가져간다 | 'pay' 팟 없이 사람끼리 주고받는다
 *   sb, bb  블라인드 (없으면 0)          ante  앤티 (없으면 0)          min  가장 작은 베팅
 *   limit   한 번에 얹을 수 있는 칩: 0 한도 없음, 0.5 하프, 1 팟 (콜한 뒤의 팟을 기준으로)
 *   streets 베팅의 이름들 | null 이면 몇 번 베팅할지 사람이 그때그때 정한다
 *   first   먼저 베팅하는 사람: 'self' 선 | 'next' 선(딜러)의 다음 사람
 *   next    다음 판의 선: 'turn' 시계 방향으로 | 'winner' 이긴 사람
 *   every   몇 분마다 블라인드와 앤티를 한 단계 올리는가 (0 이면 올리지 않는다)
 * 자리는 시계 방향 순서. 최소 레이즈는 앞의 (온전한) 레이즈만큼이고, 모자란 올인은 이미 둔 사람에게 레이즈할 권리를 다시 주지 않는다.
 */
import '../lang.js';

export const RULES = { kind: 'pot', sb: 0, bb: 0, ante: 0, min: 100, limit: 0, streets: null, first: 'self', next: 'winner', every: 0 };
export const PRESETS = {
  holdem: { sb: 50, bb: 100, min: 100, streets: L(['프리플랍', '플랍', '턴', '리버'], ['プリフロップ', 'フロップ', 'ターン', 'リバー']), first: 'next', next: 'turn' },
  seven: { ante: 100, limit: 0.5 },
  sutda: { ante: 100, limit: 0.5 },
  gostop: { kind: 'pay' },
  free: { ante: 100 },
};

export function newTable({ names, stack, game = 'free', ...rules }) {
  return setBase({
    game, ...RULES, ...PRESETS[game], ...rules, start: stack,
    players: names.map((name) => ({ name, stack, buyin: stack, away: false })),
    dealer: 0,        // 이번 판(아직 시작 전이면 첫 판)의 선
    nextDealer: null, // 사람이 정한 다음 선
    carry: 0,         // 비겨서 다음 판으로 넘긴 팟
    hands: 0,
    hand: null,
    past: [],         // 지난 판과 주고받은 기록: [{ at 몇째 판, delta 사람마다 늘고 준 칩, side 판과 따로인가 }]
  });
}

/* ── 판돈 올리기 ──────────────────────────────────────────────────── */

const STAKES = ['sb', 'bb', 'ante', 'min'];
const LADDER = [1, 2, 3, 4, 6, 8, 10, 15, 20, 30, 40, 60, 80, 100, 150, 200, 300, 400, 600, 800, 1000];
/** 지금의 판돈을 첫 단계로 삼는다 */
export function setBase(t) {
  t.base = Object.fromEntries(STAKES.map((k) => [k, t[k]]));
  t.level = 0;
  t.levelAt = null;   // 이 단계가 시작된 때 (ms). 첫 판을 시작할 때 정해진다
  return t;
}
/** 다음 단계의 판돈 */
export const nextStakes = (t) => Object.fromEntries(STAKES.map((k) => [k, t.base[k] * LADDER[Math.min(t.level + 1, LADDER.length - 1)]]));
/** 다음 단계까지 남은 ms (올리지 않으면 null) */
export const timeLeft = (t, now) => (!t.every ? null : t.levelAt == null ? t.every * 60000 : Math.max(0, t.levelAt + t.every * 60000 - now));
/** 판을 시작하기 직전에: 때가 되었으면 한 단계 올린다 */
export function tick(t, now) {
  if (!t.every) return false;
  if (t.levelAt == null) { t.levelAt = now; return false; }
  if (timeLeft(t, now) > 0) return false;
  Object.assign(t, nextStakes(t));
  t.level++;
  t.levelAt = now;
  return true;
}

/** 앞 버전에서 저장한 탁자에 없는 값을 채운다 */
export function upgrade(t) {
  if (!t.base) { t.every = t.every || 0; setBase(t); }
  if (t.hand && !t.hand.sunk) t.hand.sunk = t.hand.put.map(() => 0);
  return t;
}

/** 판이 끝났다: 사람마다 늘고 준 칩을 적어 둔다 */
function record(t) {
  const h = t.hand;
  keep(t, { at: t.hands, delta: t.players.map((_, i) => (h.won[i] || 0) - (h.put[i] || 0) - (h.sunk[i] || 0)) });
}
function keep(t, x) { t.past.push(x); if (t.past.length > 100) t.past.shift(); }

/* ── 자리 ─────────────────────────────────────────────────────────── */

const seats = (t) => t.players.map((_, i) => i);
const ready = (t, i) => !t.players[i].away && t.players[i].stack > 0;
/** i 다음 자리부터 돌며 f 에 맞는 첫 자리 (없으면 −1) */
function after(t, i, f) {
  const n = t.players.length;
  for (let k = 1; k <= n; k++) { const j = (i + k) % n; if (f(j)) return j; }
  return -1;
}
export const canStart = (t) => seats(t).filter((i) => ready(t, i)).length >= 2;
/** 다음 판의 선 (홀덤이면 딜러) */
export function dealerNext(t) {
  const h = t.hand;
  if (t.nextDealer != null && ready(t, t.nextDealer)) return t.nextDealer;
  if ((!h || h.drawn) && ready(t, t.dealer)) return t.dealer;       // 첫 판, 또는 비긴 다음 판
  if (h && t.next === 'winner') {
    const w = after(t, t.dealer, (j) => h.winners.includes(j) && ready(t, j));
    if (w >= 0) return w;
  }
  return after(t, t.dealer, (j) => ready(t, j));
}

/** 이번 판에 남아 있는가 (폴드하지 않았는가) */
export const live = (t, i) => !!t.hand && !!t.hand.in[i] && !t.hand.folded[i];
export const allIn = (t, i) => live(t, i) && t.players[i].stack === 0;
const canAct = (t, i) => live(t, i) && t.players[i].stack > 0;

/* ── 판의 시작 ────────────────────────────────────────────────────── */

export function startHand(t) {
  if (!canStart(t)) throw new Error('need two players');
  const n = t.players.length;
  t.dealer = dealerNext(t);
  t.nextDealer = null;
  t.hands++;
  const h = t.hand = {
    street: 0, phase: 'bet',
    in: seats(t).map((i) => ready(t, i)),
    folded: Array(n).fill(false),
    bet: Array(n).fill(0),       // 이번 베팅에 낸 칩
    put: Array(n).fill(0),       // 이번 판에 낸 칩 (앤티 포함)
    sunk: Array(n).fill(0),      // 그 가운데 재경기 때 팟에 한데 섞은 것 (carry 에 들어 있다)
    faced: Array(n).fill(null),  // 마지막으로 둘 때의 최고액 (아직 안 두었으면 null)
    high: 0, raise: t.min,
    turn: -1, sbAt: -1, bbAt: -1, won: null, winners: [], drawn: false, log: [],
    carry: t.carry,              // 앞 판에서 넘어온 팟
  };
  t.carry = 0;
  if (t.ante) for (const i of seats(t)) if (h.in[i]) { const a = Math.min(t.ante, t.players[i].stack); t.players[i].stack -= a; h.put[i] += a; }
  if (t.bb) {
    const inn = (j) => h.in[j];
    // 둘이면 딜러가 스몰 블라인드
    h.sbAt = h.in.filter(Boolean).length === 2 ? t.dealer : after(t, t.dealer, inn);
    h.bbAt = after(t, h.sbAt, inn);
    pay(t, h.sbAt, Math.min(t.sb, t.players[h.sbAt].stack));
    pay(t, h.bbAt, Math.min(t.bb, t.players[h.bbAt].stack));
    h.high = t.bb;               // 빅 블라인드가 모자라도 콜은 온전한 빅 블라인드만큼
    h.turn = h.bbAt;
  } else h.turn = opener(t);
  advance(t);
  return t;
}

/** 여기서 한 자리 다음 사람부터 베팅한다 */
const opener = (t) => (t.first === 'self' ? (t.dealer - 1 + t.players.length) % t.players.length : t.dealer);

function pay(t, i, amount) {
  const p = t.players[i], h = t.hand;
  p.stack -= amount;
  h.bet[i] += amount;
  h.put[i] += amount;
}

/* ── 할 수 있는 것 ────────────────────────────────────────────────── */

export const pot = (t) => (t.hand ? t.hand.put.reduce((a, b) => a + b, t.hand.carry) : t.carry);

/** 맞춰야 할 금액: 더 둘 수 있는 상대가 없으면 상대가 실제로 낸 만큼만 */
function level(t, i) {
  const h = t.hand;
  if (seats(t).some((j) => j !== i && canAct(t, j))) return h.high;
  return Math.max(0, ...seats(t).filter((j) => j !== i && live(t, j)).map((j) => h.bet[j]));
}

/**
 * 차례인 사람이 할 수 있는 것.
 * call: 콜에 드는 칩 (0 이면 체크). raise: 할 수 있으면 { min, max, all } — 콜 위에 얹는 칩의 범위. all 은 max 가 올인인가
 */
export function options(t) {
  const h = t.hand, i = h.turn, p = t.players[i];
  const need = Math.max(0, level(t, i) - h.bet[i]);
  const call = Math.min(need, p.stack);
  const rest = p.stack - need;
  const cap = t.limit ? Math.max(h.raise, floorTo((pot(t) + call) * t.limit, unit(t))) : Infinity;
  const max = Math.min(rest, cap);
  const open = h.faced[i] == null || h.high - h.faced[i] >= h.raise;
  const rival = seats(t).some((j) => j !== i && canAct(t, j));
  return {
    i, call, callAllIn: call > 0 && call === p.stack, bet: h.high > 0,
    raise: open && rival && max > 0 ? { min: Math.min(h.raise, max), max, all: max === rest } : null,
  };
}

/** act: { t: 'fold' | 'check' | 'call' | 'raise', by } — by 는 콜 위에 얹는 칩 */
export function act(t, a) {
  const h = t.hand;
  if (!h || h.phase !== 'bet') throw new Error('not betting');
  const o = options(t), i = o.i;
  const rec = { i, t: a.t, street: h.street };
  if (a.t === 'fold') h.folded[i] = true;
  else if (a.t === 'check') { if (o.call) throw new Error('cannot check'); }
  else if (a.t === 'call') { if (!o.call) throw new Error('nothing to call'); pay(t, i, o.call); rec.amount = o.call; }
  else if (a.t === 'raise') {
    if (!o.raise || !Number.isInteger(a.by) || a.by < o.raise.min || a.by > o.raise.max) throw new Error('bad raise');
    rec.t = h.high > 0 ? 'raise' : 'bet';
    pay(t, i, o.call + a.by);
    if (a.by >= h.raise) h.raise = a.by;     // 온전한 레이즈만 최소 레이즈를 바꾼다
    h.high = h.bet[i];
    rec.amount = a.by; rec.to = h.bet[i];
  } else throw new Error('unknown act');
  rec.allin = a.t !== 'fold' && t.players[i].stack === 0;
  h.faced[i] = h.high;
  h.log.push(rec);
  advance(t);
  return t;
}

const needs = (t, j) => {
  const h = t.hand;
  if (!canAct(t, j)) return false;
  const rival = seats(t).some((k) => k !== j && canAct(t, k));
  if (!rival) return h.bet[j] < level(t, j);   // 혼자 남았으면 맞출 것이 있을 때만
  return h.faced[j] == null || h.bet[j] < h.high;
};

/** 다음 사람에게 넘기거나, 베팅을 끝낸다 */
function advance(t) {
  const h = t.hand;
  const left = seats(t).filter((i) => live(t, i));
  if (left.length > 1) {
    const j = after(t, h.turn, (k) => needs(t, k));
    if (j >= 0) { h.turn = j; return; }
  }
  refund(t);
  h.turn = -1;
  if (left.length === 1) { h.phase = 'over'; h.won = give(t, [{ amount: pot(t), who: left }], [left]); record(t); return; }
  if (left.filter((i) => canAct(t, i)).length < 2) { h.phase = 'show'; return; }       // 올인: 더 걸 것이 없다
  if (!t.streets) { h.phase = 'between'; return; }
  if (h.street === t.streets.length - 1) { h.phase = 'show'; return; }
  nextStreet(t);
}

/** 아무도 맞추지 않은 칩은 낸 사람에게 돌려준다 */
function refund(t) {
  const h = t.hand;
  const top = Math.max(...h.bet);
  const who = seats(t).filter((i) => h.bet[i] === top);
  if (!top || who.length > 1) return;
  const back = top - Math.max(0, ...h.bet.filter((_, i) => i !== who[0]));
  t.players[who[0]].stack += back;
  h.bet[who[0]] -= back;
  h.put[who[0]] -= back;
}

/** 다음 베팅 */
export function nextStreet(t, street = t.hand.street + 1) {
  const h = t.hand;
  h.street = street;
  h.phase = 'bet';
  h.bet.fill(0);
  h.faced.fill(null);
  h.high = 0;
  h.raise = t.min;
  h.turn = after(t, opener(t), (j) => canAct(t, j));
}
/** 베팅을 그만하고 승부로 */
export function toShowdown(t) { t.hand.phase = 'show'; }
/** 이번 베팅에서 아직 아무도 두지 않았으면 첫 사람을 바꿀 수 있다 (패에 따라 달라지는 놀이가 있으므로) */
export const canLead = (t, i) => !!t.hand && !t.streets && !t.bb && t.hand.phase === 'bet' && t.hand.faced.every((f) => f == null) && canAct(t, i) && i !== t.hand.turn;
export function lead(t, i) { if (canLead(t, i)) t.hand.turn = i; }

/* ── 팟과 승부 ────────────────────────────────────────────────────── */

/** 메인 팟과 사이드 팟: [{ amount, who }]. who 는 그 팟을 가져갈 수 있는 사람들 */
export function pots(t) {
  const h = t.hand;
  const left = seats(t).filter((i) => live(t, i));
  const out = [];
  let prev = 0;
  for (const lv of [...new Set(left.map((i) => h.put[i]))].sort((a, b) => a - b)) {
    const amount = h.put.reduce((s, x) => s + Math.min(x, lv) - Math.min(x, prev), 0);
    const who = left.filter((i) => h.put[i] >= lv);
    const last = out[out.length - 1];
    if (last && last.who.length === who.length) last.amount += amount;
    else if (amount) out.push({ amount, who });
    prev = lv;
  }
  // 폴드한 사람이 남은 누구보다 많이 냈으면 그 몫은 마지막 팟에
  const over = h.put.reduce((s, x) => s + Math.max(0, x - prev), 0);
  if (!out.length) out.push({ amount: 0, who: left });
  out[out.length - 1].amount += over;
  out[0].amount += h.carry;          // 넘어온 팟은 모두의 것
  return out;
}

const floorTo = (x, u) => Math.floor(x / u) * u;
/** 가장 작은 칩 */
export const unit = (t) => denoms(t)[0];

/** 팟을 나눠 준다. 나누어떨어지지 않는 칩은 딜러 다음 사람부터 하나씩 */
function give(t, ps, winners) {
  const n = t.players.length, u = unit(t);
  const won = Array(n).fill(0);
  ps.forEach(({ amount }, k) => {
    const ws = winners[k].slice().sort((a, b) => ((a - t.dealer - 1 + n) % n) - ((b - t.dealer - 1 + n) % n));
    const share = floorTo(amount / ws.length, u);
    let rest = amount - share * ws.length;
    for (const w of ws) { const x = Math.min(u, rest); won[w] += share + x; rest -= x; }
  });
  won.forEach((x, i) => { t.players[i].stack += x; });
  t.hand.winners = [...new Set(winners.flat())];
  return won;
}

/** winners[k]: k 번째 팟을 이긴 사람들 */
export function settle(t, winners) {
  const h = t.hand;
  if (h.phase !== 'show') throw new Error('not showdown');
  const ps = pots(t);
  ps.forEach((p, k) => { if (!winners[k] || !winners[k].length || winners[k].some((w) => !p.who.includes(w))) throw new Error('bad winners'); });
  h.won = give(t, ps, winners);
  h.phase = 'over';
  record(t);
  return h.won;
}

/** 비겼다: 팟을 그대로 다음 판으로 넘긴다. 모두 다시 낀다 */
export function carryOver(t) {
  const h = t.hand;
  if (h.phase !== 'show') throw new Error('not showdown');
  t.carry = pot(t);
  h.won = h.put.map(() => 0);
  record(t);
  h.put.fill(0); h.bet.fill(0); h.sunk.fill(0); h.carry = 0;
  h.drawn = true;
  h.phase = 'over';
}
/** 재경기: 남은 사람끼리 패만 다시 돌리고 이어서 베팅한다. 낸 칩과 사이드 팟은 그대로 */
export function replay(t) {
  const h = t.hand;
  if (h.phase !== 'show') throw new Error('not showdown');
  h.again = (h.again || 0) + 1;
  // 더 걸 수 있는 사람이 둘이 안 되면 패만 다시 보고 승부
  if (h.put.filter((_, i) => canAct(t, i)).length >= 2) nextStreet(t, t.streets ? 0 : h.street + 1);
}

/** 재경기에 다시 끼는 값: 팟의 절반 */
export const rejoinCost = (t) => floorTo(pot(t) / 2, unit(t));
/** 재경기가 막 시작되었을 때, 폴드했던 사람이 다시 낄 수 있는가. 올인한 사람이 있으면 사이드 팟이 얽히므로 안 된다 */
export function canRejoin(t, i) {
  const h = t.hand;
  return !!h && !!h.again && h.phase === 'bet' && h.faced.every((f) => f == null) && !!h.in[i] && h.folded[i]
    && t.players[i].stack >= rejoinCost(t) && !seats(t).some((j) => allIn(t, j));
}
export function rejoin(t, i) {
  if (!canRejoin(t, i)) return;
  const h = t.hand, cost = rejoinCost(t);
  t.players[i].stack -= cost;
  h.put[i] += cost;
  h.folded[i] = false;
  // 여기까지 낸 칩은 모두의 팟으로 섞는다: 다시 낀 사람도 전부를 놓고 겨룬다
  h.carry = pot(t);
  h.put.forEach((x, j) => { h.sunk[j] += x; });
  h.put.fill(0);
  h.turn = after(t, opener(t), (j) => canAct(t, j));
}

/* ── 판 사이 ──────────────────────────────────────────────────────── */

/** 판이 끝났거나, 이번 판에 남아 있지 않은 사람만 칩을 더할 수 있다 */
export const canRebuy = (t, i) => !t.hand || t.hand.phase === 'over' || !live(t, i);
export function rebuy(t, i, amount) {
  if (!canRebuy(t, i) || !(amount > 0)) return;
  t.players[i].stack += amount;
  t.players[i].buyin += amount;
}
export function join(t, name, stack = t.start) { t.players.push({ name, stack, buyin: stack, away: false }); }

/**
 * 사람끼리 주고받기 (고스톱의 점수, 섯다의 땡값, 따로 한 내기). i 가 나머지에게 받거나(dir 1) 낸다(dir −1).
 * list: [{ i, amount }]. 칩이 모자라면 있는 만큼만. 돌려줌: 사람마다 늘고 준 칩
 */
export function transfer(t, i, dir, list) {
  const delta = t.players.map(() => 0);
  for (const { i: j, amount } of list) {
    const from = dir > 0 ? j : i, to = dir > 0 ? i : j;
    const x = Math.min(amount, t.players[from].stack);
    t.players[from].stack -= x; t.players[to].stack += x;
    delta[from] -= x; delta[to] += x;
  }
  if (t.kind === 'pay') t.hands++;
  keep(t, { at: t.hands, delta, side: t.kind === 'pot' });
  return delta;
}

/* ── 칩의 종류 ────────────────────────────────────────────────────── */

const SERIES = [1, 5, 10, 50, 100, 500, 1000, 5000, 10000, 50000, 100000, 500000, 1000000, 5000000, 10000000];
/** 가장 작은 베팅에 맞춘 다섯 가지 칩 */
export function denoms(t) {
  const base = Math.max(1, t.sb || Math.min(t.min, t.ante || t.min));
  // 그 베팅을 딱 맞출 수 있는 가장 큰 칩부터
  let k = 0;
  SERIES.forEach((d, i) => { if (d <= base && base % d === 0) k = i; });
  k = Math.min(k, SERIES.length - 5);
  return SERIES.slice(k, k + 5);
}
