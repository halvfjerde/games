/* CPU 를 화면과 다른 일꾼에서 돌린다. 어느 놀이의 ai.js 든 주소를 받아 읽는다 */
self.onmessage = async ({ data: { url, st, opts } }) => {
  const ai = await import(url);
  if (st) self.postMessage(ai.choose(st, opts));
};
