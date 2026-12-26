/*
 * 말: 한국어와 日本語. 글은 쓰는 자리에 둘을 나란히 적는다 — L('무르기', '待った').
 * 고르는 차례: 주소의 ?lang= → 이 브라우저에 남은 것 → 브라우저의 언어 (日本語가 아니면 한국어)
 * 화면에서는 games.js 보다 먼저 읽는 보통 스크립트로, 규칙(engine.js)과 일꾼에서는 import 로 읽는다. 두 번 읽어도 같다.
 */
(() => {
  if (globalThis.L) return;
  let l = null;
  try {
    const q = new URLSearchParams(location.search);
    l = q.get('lang');
    if (l === 'ko' || l === 'ja') {
      localStorage.setItem('halv-lang', l);
      q.delete('lang');
      history.replaceState(null, '', location.pathname + (q.size ? `?${q}` : '') + location.hash);
    } else l = localStorage.getItem('halv-lang');
  } catch { /* 일꾼이거나 저장하지 못하는 곳 */ }
  if (l !== 'ko' && l !== 'ja') l = /^ja/.test(globalThis.navigator?.language || '') ? 'ja' : 'ko';
  globalThis.LANG = l;
  globalThis.L = (ko, ja) => (l === 'ja' ? ja : ko);
  if (globalThis.document) document.documentElement.lang = l;
})();
