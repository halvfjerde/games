/* 진 — CPU 를 화면과 다른 일꾼(worker)에서 돌린다. 생각하는 동안에도 화면이 멈추지 않게 */
import { choose } from './ai.js';

self.onmessage = (e) => {
  const { st, ms } = e.data;
  self.postMessage(choose(st, { ms }));
};
