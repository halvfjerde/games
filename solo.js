/* 혼자 하는 놀이의 틀: 시계, 기록(이긴 판·가장 빠른 때), 하던 판 이어 하기, 끝난 창 */
import { $, store, modal, closeModal, show, starts, FAST } from './kit.js';

export const mmss = (s) => `${(s / 60) | 0}:${String((s | 0) % 60).padStart(2, '0')}`;

/** id 는 저장하는 이름. tick(초): 시계가 갈 때마다 */
export function solo({ id, begin, resume, tick, names }) {
  let sec = 0, on = false, level = '0', timer = 0;
  const key = (l) => `${id}.best.${l}`;
  const api = {
    get sec() { return sec; },
    get level() { return level; },
    run(yes) { on = yes; },
    /** 하던 판을 남긴다. 끝났으면 null */
    keep(st) { store.set(`${id}.now`, st && { st, sec, level }); },
    open(l, st, t = 0) { level = l; sec = t; on = false; closeModal(); show(true); clearInterval(timer); timer = setInterval(() => { if (on && !document.hidden) { sec++; tick(sec); } }, 1000); tick(sec); return st; },
    menu() { on = false; closeModal(); show(false); offer(); },
    best: (l = level) => store.get(key(l), { n: 0, win: 0, t: 0 }),
    /** 끝: 이겼으면 기록하고 창을 연다. again: 이미 센 판이라 다시 세지 않는다 (2048 을 만든 뒤 이어서 한 판) */
    done(win, { title, sub = '', body = '', again = false }) {
      on = false;
      api.keep(null);
      const b = api.best(), first = win && (!b.t || sec < b.t);
      if (!again) store.set(key(level), { n: b.n + 1, win: b.win + (win ? 1 : 0), t: win ? (b.t ? Math.min(b.t, sec) : sec) : b.t });
      const now = api.best();
      setTimeout(() => modal(`<h2>${title}</h2><p class="sub">${sub}</p>${body}<ul class="toc">${win ? `<li><span>${L('걸린 때', '時間')}</span><i></i><span>${mmss(sec)}</span></li>` : ''}
        ${now.t ? `<li><span>${L('가장 빠른 때', '最短')}${first && b.t ? ` <small>${L('새 기록', '新記録')}</small>` : ''}</span><i></i><span>${mmss(now.t)}</span></li>` : ''}<li><span>${names[level] || ''} ${L('이긴 판', '勝ち')}</span><i></i><span>${now.win} / ${now.n}</span></li></ul>
        <div class="row"><button type="button" class="tb primary" data-again>${L('한 판 더', 'もう一度')}</button><button type="button" class="tb" data-x>${L('판 보기', '盤面を見る')}</button><button type="button" class="tb" data-menu>${L('처음으로', '最初に戻る')}</button></div>`,
      (el) => { $('[data-again]', el).onclick = () => begin(level); $('[data-menu]', el).onclick = api.menu; }, { lock: true }), FAST ? 0 : 500);
    },
  };
  /** 처음 화면에 「이어 하기」 */
  function offer() {
    const was = store.get(`${id}.now`), box = $('#opts');
    box.innerHTML = was ? `<button type="button" class="tb wide">${L('이어 하기', '続きから')} <small>${names[was.level] || ''} ${mmss(was.sec)}</small></button>` : '';
    if (was) $('button', box).onclick = () => { try { resume(was.st, was.level, was.sec); } catch { store.set(`${id}.now`, null); api.menu(); } };
  }
  starts(begin);
  offer();
  return api;
}
