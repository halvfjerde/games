/*
 * g.halv.kr 의 틀: 글꼴과 공통 양식, 머리, 처음 화면, 꼬리, 창을 games.js 에서 그린다.
 * 화면이 그려지기 전에 자리를 잡아야 하므로 모듈이 아니라, 읽는 그 자리에 써 넣는 스크립트다.
 *   <head> 에서  <script src="../shell.js" data-game="omok" data-css="board style" ></script>
 *   <body> 에서  Shell.mast(); Shell.start(); … Shell.end('미리 받을 漢字');
 * data-ts="no" 면 TypeSquare 를 쓰지 않는다 (漢字가 없는 화면).
 */
(() => {
  const V = { common: 8, board: 1 };   // 고치면 올린다
  const at = document.currentScript, id = at.dataset.game || '', up = id ? '../' : '';
  const { cats, list, scores } = window.GAMES;
  const game = list.find((g) => g.id === id);
  const w = (html) => document.write(html);
  const css = (href) => `<link rel="stylesheet" href="${href}">`;

  w('<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>'
    + css('https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@0,6..72,400..700;1,6..72,400..600&display=swap')
    + css('https://halv.kr/fonts/un/unbatang.css?v=2') + css('https://halv.kr/fonts/un/undotum.css?v=2')
    + css(`${up}ilodici/fonts-sans/sans.css?v=13`) + css(`${up}ilodici/fonts-cyr/cyr.css?v=1`)
    // 寫硏 (등록한 도메인에서만 나온다)
    + (at.dataset.ts === 'no' ? '' : '<script src="//typesquare.com/accessor/ko/script/typesquare.js?ee85a1e0da0743cc9ca6031dd3b19c5d" charset="utf-8"><\/script>')
    + css(`${up}common.css?v=${V.common}`) + ('board' in at.dataset ? css(`${up}board.css?v=${V.board}`) : '')
    + (game ? `<style>:root{--h:${game.h}}</style><meta name="description" content="${game.desc}">` : ''));

  /** 점수: 이름, 다섯 점, 뜻. 누르면 기준을 모두 보인다 (kit.js) */
  const dots = (n) => `<span class="dots" role="img" aria-label="5점에 ${n}점">${'<i class="on"></i>'.repeat(n)}${'<i></i>'.repeat(5 - n)}</span>`;
  const scoreTable = (g) => (!g.score ? '' : `<section class="scores"><h2>점수<span>누르면 기준</span></h2>${scores.map((s, k) =>
    `<button type="button" data-score="${k}"><span class="k">${s.name}</span>${dots(g.score[k])}<span class="v">${s.means[g.score[k]]}</span></button>`).join('')}</section>`);
  const scoreLine = (g) => (!g.score ? '' : scores.map((s, k) => `<span>${s.name} <b>${g.score[k]}</b></span>`).join(''));

  const nameOf = (g) => `${g.name}${g.sub ? ` <small>${g.sub}</small>` : ''}`;

  window.Shell = {
    game, scoreTable,
    /** 머리. end: 오른쪽 위의 단추 (없으면 규칙) */
    mast(end) {
      const rule = !game ? '' : game.rules
        ? `<a class="side end" href="${game.rules}" target="_blank" rel="noopener">규칙</a>`
        : '<button type="button" class="side end" id="rulesBtn">규칙</button>';
      w(`<header class="mast">
        <a class="side home" href="https://halv.kr/">halv.kr</a>
        ${game ? `<a class="side back" href="../#${game.cat}">목록</a>` : ''}
        ${game ? '<p class="brand"><a href="../">遊戲</a></p>' : '<h1 class="brand">遊戲</h1>'}
        ${game ? `<span class="run">${game.name}</span>` : ''}
        ${end == null ? rule : end}
        <nav aria-label="갈래">${cats.map((c) => `<a href="${up || ''}#${c.id}"${game && game.cat === c.id ? ' aria-current="true"' : ''}>${c.name}</a>`).join('')}</nav>
      </header>`);
    },
    /** 처음 화면: 표지, 이름, 글, 고르는 단추, 規則. opts: 단추 위에 놓을 설정 줄 */
    start(opts = '') {
      w(`<section id="start" class="start">
        <div class="table plate" id="plate"></div>
        <h1 class="name">${nameOf(game)}</h1>
        <p class="lead">${game.lead}</p>
        <div class="opts" id="opts">${opts}</div>
        <div class="choose">${game.starts.map(([v, t]) => `<button type="button" data-start="${v}"><span>${t}</span></button>`).join('')}</div>
        ${scoreTable(game)}
        <div id="more"></div>
      </section>`);
    },
    /** 두 사람이 두는 판 (duel.js 가 쓴다) */
    board(label = '판') {
      w(`<main id="table" hidden>
        <div id="whoTop"></div>
        <div class="table board-wrap"><svg id="board" class="board" role="group" aria-label="${label}"></svg></div>
        <div id="whoBottom"></div>
        <p class="msg"><span id="msg" aria-live="polite"></span><span id="info"></span></p>
        <div class="acts" id="acts"></div>
        <div class="bar" id="bar"></div>
        <ol class="log" id="log" hidden></ol>
      </main>`);
    },
    /** 꼬리와 창. glyphs: 나중에 그려질 漢字 (TypeSquare 는 처음 읽을 때 문서에 있는 글자만 받아 온다) */
    end(glyphs = '') {
      w('<footer class="colophon">© 2026 삼쩌모</footer>'
        + '<div class="modal" id="modal" hidden><div class="box" id="modalBox" role="dialog" aria-modal="true"></div></div>'
        + ['', ' b', ' r'].map((k) => `<div class="ts${k}" aria-hidden="true">遊戲規則${glyphs}</div>`).join(''));
    },
    /** 目錄 */
    list() {
      w(cats.map((c) => {
        const gs = list.filter((g) => g.cat === c.id);
        return `<section class="part" id="${c.id}"><h2>${c.name}<span>${gs.length}가지</span></h2><ol class="games">${gs.map((g) =>
          `<li class="game" style="--h:${g.h}"><a href="${g.id}/"><div class="table plate" data-plate="${g.id}"></div>`
          + `<div><h3 class="name">${nameOf(g)}</h3><p class="desc">${g.desc}</p><p class="count"><span>${g.count}</span>${scoreLine(g)}</p></div></a></li>`).join('')}</ol></section>`;
      }).join(''));
    },
  };
})();
