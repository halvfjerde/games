/*
 * g.halv.kr 의 틀: 글꼴과 공통 양식, 머리, 처음 화면, 꼬리, 창을 games.js 에서 그린다.
 * 화면이 그려지기 전에 자리를 잡아야 하므로 모듈이 아니라, 읽는 그 자리에 써 넣는 스크립트다.
 *   <head> 에서  lang.js, games.js 다음에 <script src="../shell.js" data-game="omok" data-css="board style" ></script>
 *   <body> 에서  Shell.mast(); Shell.start(); … Shell.end('미리 받을 漢字');
 * data-ts="no" 면 TypeSquare 를 쓰지 않는다 (漢字가 없는 화면).
 */
(() => {
  const V = { common: 15, board: 5 };   // 고치면 올린다
  const at = document.currentScript, id = at.dataset.game || '', up = id ? '../' : '';
  const { cats, list, scores } = window.GAMES;
  const game = list.find((g) => g.id === id);
  const w = (html) => document.write(html);
  const css = (href) => `<link rel="stylesheet" href="${href}">`;

  w('<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>'
    + css('https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@0,6..72,400..700;1,6..72,400..600&display=swap')
    + css('https://halv.kr/fonts/un/unbatang.css?v=2') + css('https://halv.kr/fonts/un/undotum.css?v=2')
    + css(`${up}ilodici/fonts-sans/sans.css?v=13`)
    // 寫硏 (등록한 도메인에서만 나온다)
    + (at.dataset.ts === 'no' && LANG === 'ko' ? '' : '<script src="//typesquare.com/accessor/ko/script/typesquare.js?ee85a1e0da0743cc9ca6031dd3b19c5d" charset="utf-8"><\/script>')
    + css(`${up}common.css?v=${V.common}`) + ('board' in at.dataset ? css(`${up}board.css?v=${V.board}`) : '')
    + (game ? `<style>:root{--h:${game.h}}</style><meta name="description" content="${game.desc}">` : ''));
  document.title = game ? game.name : '遊戲';

  /** 점수: 이름, 다섯 점, 뜻. 누르면 기준을 모두 보인다 (kit.js) */
  const dots = (n) => `<span class="dots" role="img" aria-label="${L(`5점 만점에 ${n}점`, `5点中${n}点`)}">${'<i class="on"></i>'.repeat(n)}${'<i></i>'.repeat(5 - n)}</span>`;
  const scoreTable = (g) => (!g.score ? '' : `<section class="scores"><h2>${L('점수', '評価')}<span>${L('누르면 기준', '押すと基準')}</span></h2>${scores.map((s, k) =>
    `<button type="button" data-score="${k}"><span class="k">${s.name}</span>${dots(g.score[k])}<span class="v">${s.means[g.score[k]]}</span></button>`).join('')}</section>`);
  const scoreLine = (g) => (!g.score ? '' : scores.map((s, k) => `<span>${s.name} <b>${g.score[k]}</b></span>`).join(''));

  /* 日本語 화면에서 나중에 그릴 글자 (寫硏). 글을 고쳐 새 漢字가 생기면 여기에 더한다 */
  const JA = '、。「」〜あいうえおかがきぎくぐけげこごさしじすずせぜそぞただちっつてでとどなにねのはばぱひびふぶへべほぽまみむめもやょよらりるれろわをんアィイェォオカキギクグケゲコゴサシジスズセソタダチッツテデトドナヌネノハバパヒビピフブプベペホボポマムメモャヤユョラリルレロン・ー一丁七万三上下不両並中主九了二互五交人今他付以伏休体何作使価係倉個倍値側偶傘億先入全八六共兵具内冇再冠出分列初判別則前力加動務勝包化北千卒卓南印反取受口台右号合同名向含味和員善四回囲国圭地均埋城基場塗増士変外多大天太央奥奪始字孤学完定実宮家対封将將對小少局届展山崩川左差帆席帯平度座引当形影役待後心必慣成戦戲戻所手打払投抜押抽持指捕排描換敗数數文斜新方旗日昇明時暗曲書替最月期木未本札杏来東枚枠格桂棋棒楚榮様模横次止正步歩残段氣決河沿流消深混減渡満準滑漢点然片牌物狙独猫獨率玉王現球生由画略番発發白的盃盤目直相省真着知短石研碁確示移種積穴究空立端第等筋筒答算精純素索紫終組経結絵続緒線縦置義考者自船色花萬落薄行表裏西要見規覚覧親角解言計記設評詰話語説読誰課譜象負貫賭赤超越足踏車近返追送逃途通連進遊運過道違選避部都配重金銀錄録鍵鎖鐘長閉開間関降限陣除集離雪雷電面韓響順頼題類飛香馬駒験高魚黑黒齊龍（）：';

  const nameOf = (g) => `${g.name}${g.sub ? ` <small>${g.sub}</small>` : ''}`;

  window.Shell = {
    game, scoreTable,
    /** 머리. end: 오른쪽 위의 단추 (없으면 규칙) */
    mast(end) {
      // 목록에서는 그 자리에 말을 바꾸는 단추가 온다
      const rule = !game ? `<button type="button" class="side end" id="langBtn">${L('日本語', '한국어')}</button>` : game.rules
        ? `<a class="side end" href="${game.rules}" target="_blank" rel="noopener">${L('규칙', 'ルール')}</a>`
        : `<button type="button" class="side end" id="rulesBtn">${L('규칙', 'ルール')}</button>`;
      // 목록은 題字 와 갈래 줄, 놀이는 책의 柱처럼 한 줄 (가운데가 처음 화면에서는 遊戲, 놀이 화면에서는 놀이의 이름)
      w(game ? `<header class="mast slim">
        <a class="side" href="../#${game.cat}">${L('목록', '一覧')}</a>
        <p class="brand"><a href="../">遊戲</a></p><span class="run">${game.name}</span>
        ${end == null ? rule : end}
      </header>` : `<header class="mast">
        <a class="side" href="https://halv.kr/">halv.kr</a>
        <h1 class="brand">遊戲</h1>
        ${rule}
        <nav aria-label="${L('분류', '種類')}">${cats.map((c) => `<a href="#${c.id}">${c.name}</a>`).join('')}</nav>
      </header>`);
      const b = document.getElementById('langBtn');
      if (b) b.onclick = () => { location.search = `?lang=${L('ja', 'ko')}`; };
    },
    /** 처음 화면: 표지, 이름, 글, 고르는 단추, 規則. opts: 단추 위에 놓을 설정 줄 */
    start(opts = '') {
      w(`<section id="start" class="start">
        <div class="table plate" id="plate"></div>
        <h1 class="name">${game.name}</h1>
        <p class="cap">${game.sub ? `<span>${game.sub}</span>` : ''}<span>${game.count}</span></p>
        <p class="lead">${game.lead}</p>
        <div class="opts" id="opts">${opts}</div>
        <div class="choose">${game.starts.map(([v, t]) => `<button type="button" data-start="${v}"><span>${t}</span></button>`).join('')}</div>
        ${scoreTable(game)}
        <div id="more"></div>
      </section>`);
    },
    /** 두 사람이 두는 판 (duel.js 가 쓴다) */
    board(label = L('판', '盤')) {
      w(`<main id="table" hidden>
        <div id="whoTop"></div>
        <div class="table board-wrap"><svg id="board" class="board" role="group" aria-label="${label}"></svg></div>
        <div id="whoBottom"></div>
        <p class="msg"><span id="msg" aria-live="polite"></span><span id="info"></span></p>
        <div class="acts" id="acts"></div>
        <ol class="log" id="log" hidden></ol>
        <div class="bar" id="bar"></div>
      </main>`);
    },
    /** 꼬리와 창. glyphs: 나중에 그려질 漢字 (TypeSquare 는 처음 읽을 때 문서에 있는 글자만 받아 온다) */
    end(glyphs = '') {
      w(`<footer class="colophon">© 2026 ${L('삼쩌모', 'halvfjerde')}</footer>`
        + '<div class="modal" id="modal" hidden><div class="box" id="modalBox" role="dialog" aria-modal="true"></div></div>'
        + ['', ' b', ' r'].map((k) => `<div class="ts${k}" aria-hidden="true">遊戲規則${glyphs}${L('', JA)}</div>`).join(''));
      // 화면에 적어 둔 글(한국어)을 日本語로: data-ja 는 글, data-ja-* 는 그 이름의 속성
      if (LANG === 'ja') {
        for (const el of document.querySelectorAll('[data-ja]')) el.textContent = el.dataset.ja;
        for (const [k, name] of [['ja-tip', 'data-tip'], ['ja-label', 'aria-label']]) for (const el of document.querySelectorAll(`[data-${k}]`)) el.setAttribute(name, el.getAttribute(`data-${k}`));
      }
    },
    /** 目錄 */
    list() {
      w(cats.map((c) => {
        const gs = list.filter((g) => g.cat === c.id);
        return `<section class="part" id="${c.id}"><h2>${c.name}<span>${gs.length}${L('종', '種')}</span></h2><ol class="games">${gs.map((g) =>
          `<li class="game" style="--h:${g.h}"><a href="${g.id}/"><div class="table plate" data-plate="${g.id}"></div>`
          + `<div><h3 class="name">${nameOf(g)}</h3><p class="desc">${g.desc}</p><p class="count"><span>${g.count}</span>${scoreLine(g)}</p></div></a></li>`).join('')}</ol></section>`;
      }).join(''));
    },
  };
})();
