/* g.halv.kr 의 화면 도구: 창, 풀이, 저장, 맨 아래 줄, 돌, 일꾼. 모든 놀이가 함께 쓴다 */

export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
/** 시험용: ?fast 면 기다림과 움직임을 줄인다 */
export const FAST = new URLSearchParams(location.search).has('fast');
export const touch = matchMedia('(pointer: coarse)');

/** 브라우저에 남기는 값. 저장하지 못해도 놀이는 돈다 */
export const store = {
  get(k, or = null) { try { return JSON.parse(localStorage.getItem(k)) ?? or; } catch { return or; } },
  set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { /* 없어도 된다 */ } },
};

/** 조사: josa('흑', '이가') → '흑이', josa('초', '이가') → '초가' */
export function josa(word, pair) {
  const c = word.charCodeAt(word.length - 1) - 0xac00;
  return word + (c >= 0 && c < 11172 && c % 28 ? pair[0] : pair[1]);
}

/* ── 처음 화면과 놀이 화면 ────────────────────────────────────────── */

export function show(playing) {
  if ($('#table').hidden === !playing) return;
  $('#start').hidden = playing;
  $('#table').hidden = !playing;
  document.body.classList.toggle('playing', playing);
  scrollTo(0, 0);
}
/** 처음 화면의 고르는 단추. icon(v): 단추 위의 그림 */
export function starts(fn, icon) {
  for (const b of $$('#start [data-start]')) {
    if (icon) b.insertAdjacentHTML('afterbegin', icon(b.dataset.start));
    b.onclick = () => fn(b.dataset.start);
  }
}
/** 規則: 처음 화면 아래의 절과, 놀이 가운데 여는 창 */
export function rules(html) {
  $('#more').insertAdjacentHTML('beforeend', `<section class="rules"><h2>${L('규칙', 'ルール')}</h2>${html}</section>`);
  $('#rulesBtn').onclick = () => (document.body.classList.contains('playing')
    ? modal(`<h2>${L('규칙', 'ルール')}</h2><div class="rules">${html}</div><div class="row"><button type="button" class="tb" data-x>${L('닫기', '閉じる')}</button></div>`, null, { wide: true })
    : $('.rules').scrollIntoView({ behavior: FAST ? 'auto' : 'smooth' }));
}

/** 점수를 누르면 그 기준을 모두 보인다. 이 놀이의 점수만 짙게 */
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-score]');
  if (!b) return;
  const k = +b.dataset.score, s = GAMES.scores[k], now = Shell.game.score[k];
  modal(`<h2>${s.name}</h2><p class="sub">${s.what}</p><ol class="grade">${s.means.map((m, n) =>
    `<li${n === now ? ' class="on"' : ''}><b>${n}</b><span>${m}${s.more ? ` <small>${s.more[n]}</small>` : ''}</span></li>`).join('')}</ol>${s.note ? `<p class="hint">※ ${s.note}</p>` : ''}
    <div class="row"><button type="button" class="tb" data-x>${L('닫기', '閉じる')}</button></div>`);
});

/** 이어 붙인 칸으로 하나를 고르는 설정 줄. 고른 것은 key 로 남는다 */
export function choice(box, { name, key, items, or = 0 }) {
  let now = store.get(key, or);
  if (!(now in items)) now = or;
  const row = document.createElement('div');
  row.className = 'line';
  row.innerHTML = `<span>${name}</span><i></i><div class="seg" role="group" aria-label="${name}">${items.map((t, i) => `<button type="button" value="${i}">${t}</button>`).join('')}</div>`;
  const mark = () => $$('button', row).forEach((b) => b.setAttribute('aria-pressed', +b.value === now));
  row.onclick = (e) => { const b = e.target.closest('button'); if (b) { now = +b.value; store.set(key, now); mark(); } };
  mark();
  box.append(row);
  return () => now;
}

/* ── 단추 ─────────────────────────────────────────────────────────── */

/** items: [글, 할 일, { cls, off, tip, on }]. 거짓인 것은 건너뛴다 */
export function buttons(box, items, base = '') {
  box.replaceChildren(...items.filter(Boolean).map(([html, fn, o = {}]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `${base} ${o.cls || ''}`.trim();
    b.innerHTML = html;
    b.disabled = !!o.off;
    if (o.tip) b.dataset.tip = o.tip;
    if (o.on != null) b.setAttribute('aria-pressed', !!o.on);
    b.onclick = fn;
    return b;
  }));
}

/* ── 창 ───────────────────────────────────────────────────────────── */

/** data-x 가 붙은 단추는 닫는다. lock: 바깥이나 Esc 로는 닫히지 않는다. top: 글자판이 올라오는 창 */
let locked = false;
export function modal(html, bind, { wide = false, top = false, lock = false } = {}) {
  locked = lock;
  const box = $('#modalBox');
  $('#modal').classList.toggle('top', top);
  box.className = `box${wide ? ' wide' : ''}`;
  box.onclick = null;
  box.innerHTML = html;
  box.scrollTop = 0;
  $('#modal').hidden = false;
  for (const x of $$('[data-x]', box)) x.onclick = closeModal;
  if (bind) bind(box);
  tsReload();
}
export function closeModal() { $('#modal').hidden = true; }
$('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal' && !locked) closeModal(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#modal').hidden) { if (!locked) closeModal(); e.stopImmediatePropagation(); } });

/** 나중에 그린 漢字에도 寫硏을 입힌다 */
let tsTimer = 0;
export function tsReload() { clearTimeout(tsTimer); tsTimer = setTimeout(() => window.Ts && Ts.loadFont && Ts.loadFont(), 900); }

/* ── 풀이: data-tip. 마우스는 올리면, 손가락은 길게 누르면 ─────────── */

const tipEl = document.createElement('div');
tipEl.id = 'tip';
tipEl.hidden = true;
document.body.append(tipEl);
let tipTimer = 0, tipEat = false;
function showTip(el) {
  tipEl.textContent = el.dataset.tip;
  tipEl.hidden = false;
  const r = el.getBoundingClientRect(), w = tipEl.offsetWidth, h = tipEl.offsetHeight;
  const above = r.top - h - 8 >= 8 && !el.closest('#whoBottom');   // 내 줄의 풀이는 판을 가리지 않게 아래로
  tipEl.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2))}px`;
  tipEl.style.top = `${above ? r.top - h - 8 : r.bottom + 8}px`;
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
for (const t of ['pointerup', 'pointercancel']) document.addEventListener(t, () => clearTimeout(tipTimer));
// 길게 눌러 풀이를 본 뒤의 누름은 행동으로 치지 않는다
document.addEventListener('click', (e) => { if (tipEat) { tipEat = false; e.stopPropagation(); e.preventDefault(); } }, true);
document.addEventListener('scroll', hideTip, true);

/* ── 그림 ─────────────────────────────────────────────────────────── */

/** 원점에 놓인 돌. s > 0 흑, s < 0 백 */
export const stone = (s, r = 18, inner = '') => `<g class="stone ${s > 0 ? 'b' : 'w'}"><circle class="sh" cy="1.4" r="${r}"/><circle class="body" r="${r}"/>${inner}</g>`;
/** 고르는 단추의 그림: 흑, 백, 둘 다. draw(s): 원점에 놓인 말 하나 */
export const sideIcon = (draw = (s) => stone(s)) => (mode) => {
  const one = (s, x) => `<g transform="translate(${x} 20)">${draw(s)}</g>`;
  return mode === '2' ? `<svg viewBox="0 0 64 40" aria-hidden="true">${one(-1, 44)}${one(1, 20)}</svg>`
    : `<svg viewBox="0 0 40 40" aria-hidden="true">${one(mode === 'b' ? 1 : -1, 20)}</svg>`;
};
/** 표지: 게임의 색 한 판 (640 × 280) */
export const cover = (el, svg) => { el.innerHTML = `<svg viewBox="0 0 640 280" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${svg}</svg>`; };

/* ── CPU: 될 수 있으면 일꾼에서 (화면이 멈추지 않게), 안 되면 여기서 ── */

/** url: ai.js 의 주소. 그 안의 choose(st, opts) 를 부른다. import.meta.url 은 이 파일이므로 온전한 주소를 받는다 */
export function thinker(url) {
  let worker = null;
  try {
    worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
    worker.onerror = () => { worker = null; };
    worker.postMessage({ url });
  } catch { worker = null; }
  const local = async (st, opts) => { const ai = await import(url); await wait(30); return ai.choose(st, opts); };
  return (st, opts) => {
    if (!worker) return local(st, opts);
    return new Promise((res) => {
      const w = worker;
      w.onmessage = (e) => res(e.data);
      w.onerror = () => { worker = null; local(st, opts).then(res); };
      w.postMessage({ url, st, opts });
    });
  };
}
