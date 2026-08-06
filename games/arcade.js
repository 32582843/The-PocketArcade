/* Extra games: Four in a Row (vs. a thinking computer), Snake and Solitaire-style Pyramid. */
(function () {
  'use strict';

  /* ---------------------------------------------------------- Four in a Row */
  GF.register({
    id: 'four', name: 'Four in a Row', emoji: '🔴', tag: 'Strategy · 1 player',
    blurb: 'Drop discs and line up four before the computer does. Three difficulty levels.',
    start: function (root) {
      var W = 7, H = 6, board, over, msgText, depth = 4, elBoard, elMsg, thinking;

      function reset() { board = new Array(W * H).fill(0); over = false; thinking = false; msgText = ''; render(); }
      function at(b, x, y) { return b[y * W + x]; }
      function drop(b, col, who) {
        for (var y = H - 1; y >= 0; y--) if (!b[y * W + col]) { b[y * W + col] = who; return y; }
        return -1;
      }
      function undrop(b, col) {
        for (var y = 0; y < H; y++) if (b[y * W + col]) { b[y * W + col] = 0; return; }
      }
      function winner(b) {
        var dirs = [[1, 0], [0, 1], [1, 1], [1, -1]];
        for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
          var v = at(b, x, y); if (!v) continue;
          for (var d = 0; d < 4; d++) {
            var dx = dirs[d][0], dy = dirs[d][1], n = 1;
            while (n < 4) {
              var nx = x + dx * n, ny = y + dy * n;
              if (nx < 0 || nx >= W || ny < 0 || ny >= H || at(b, nx, ny) !== v) break;
              n++;
            }
            if (n === 4) return v;
          }
        }
        return 0;
      }
      function full(b) { return b.every(function (v) { return v; }); }
      function heur(b, who) {
        // count open 3-in-a-rows
        var s = 0;
        for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
          if (at(b, x, y) === who) s += (x === 3 ? 3 : x === 2 || x === 4 ? 2 : 1);
        }
        return s;
      }
      function minimax(b, d, alpha, beta, me) {
        var w = winner(b);
        if (w === 2) return 1000 + d;
        if (w === 1) return -1000 - d;
        if (full(b) || d === 0) return heur(b, 2) - heur(b, 1);
        var cols = [3, 2, 4, 1, 5, 0, 6];
        var best = me ? -1e9 : 1e9;
        for (var i = 0; i < cols.length; i++) {
          var c = cols[i];
          if (b[c]) continue;
          drop(b, c, me ? 2 : 1);
          var v = minimax(b, d - 1, alpha, beta, !me);
          undrop(b, c);
          if (me) { best = Math.max(best, v); alpha = Math.max(alpha, v); }
          else { best = Math.min(best, v); beta = Math.min(beta, v); }
          if (beta <= alpha) break;
        }
        return best;
      }
      function aiMove() {
        var best = -1e9, bestCol = 3;
        var cols = GF.shuffle([0, 1, 2, 3, 4, 5, 6]);
        for (var i = 0; i < cols.length; i++) {
          var c = cols[i];
          if (board[c]) continue;
          drop(board, c, 2);
          var v = minimax(board, depth - 1, -1e9, 1e9, false);
          undrop(board, c);
          if (v > best) { best = v; bestCol = c; }
        }
        drop(board, bestCol, 2);
        finishCheck();
        thinking = false;
        render();
      }
      function finishCheck() {
        var w = winner(board);
        if (w === 1) { over = true; msgText = '🎉 You win!'; GF.save('four_w', GF.load('four_w', 0) + 1); }
        else if (w === 2) { over = true; msgText = '💀 The computer wins.'; }
        else if (full(board)) { over = true; msgText = '🤝 Full board — a draw.'; }
      }
      function play(col) {
        if (over || thinking || board[col]) return;
        drop(board, col, 1);
        finishCheck();
        render();
        if (!over) { thinking = true; render(); setTimeout(aiMove, 120); }
      }
      function render() {
        GF.clear(elBoard);
        for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
          (function (x, y) {
            var v = at(board, x, y);
            elBoard.appendChild(GF.el('div', {
              class: 'cell' + (v === 1 ? ' disc-r' : v === 2 ? ' disc-y' : ''),
              onclick: function () { play(x); }
            }));
          })(x, y);
        }
        elMsg.className = 'banner' + (over ? (msgText.indexOf('You win') > 0 ? ' win' : '') : '');
        elMsg.innerHTML = over ? msgText + ' <span class="small">Wins: ' + GF.load('four_w', 0) + '</span>'
          : (thinking ? 'Computer is thinking…' : 'Your turn — tap a column to drop a red disc.');
      }
      elMsg = GF.el('div', { class: 'banner' });
      elBoard = GF.el('div', { class: 'board g4row', style: 'grid-template-columns:repeat(7,44px)' });
      root.appendChild(elMsg);
      root.appendChild(GF.panel([GF.el('div', { class: 'scroll-x' }, [elBoard])]));
      root.appendChild(GF.el('div', { class: 'row', style: 'justify-content:center' }, [
        GF.btn('New game', reset, 'alt'),
        GF.btn('Easy', function () { depth = 2; reset(); }, 'alt'),
        GF.btn('Normal', function () { depth = 4; reset(); }, 'alt'),
        GF.btn('Hard', function () { depth = 6; reset(); }, 'alt')
      ]));
      reset();
    }
  });

  /* ---------------------------------------------------------- Snake */
  GF.register({
    id: 'snake', name: 'Snake', emoji: '🐍', tag: 'Arcade',
    blurb: 'Eat, grow, do not bite yourself. Swipe or use the arrow keys.',
    start: function (root) {
      var N = 17, SZ = 18, snake, dir, nextDir, food, score, dead, loop, cv, ctx, elMsg;

      function reset() {
        snake = [{ x: 8, y: 8 }, { x: 7, y: 8 }, { x: 6, y: 8 }];
        dir = { x: 1, y: 0 }; nextDir = dir; score = 0; dead = false;
        placeFood();
        draw();
      }
      function placeFood() {
        do { food = { x: GF.rnd(N), y: GF.rnd(N) }; }
        while (snake.some(function (s) { return s.x === food.x && s.y === food.y; }));
      }
      function step() {
        if (dead) return;
        dir = nextDir;
        var head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
        if (head.x < 0 || head.y < 0 || head.x >= N || head.y >= N ||
          snake.some(function (s) { return s.x === head.x && s.y === head.y; })) {
          dead = true; GF.best('snake', score, false); draw(); return;
        }
        snake.unshift(head);
        if (head.x === food.x && head.y === food.y) { score += 10; placeFood(); }
        else snake.pop();
        draw();
      }
      function draw() {
        ctx.fillStyle = '#101733'; ctx.fillRect(0, 0, cv.width, cv.height);
        ctx.fillStyle = '#f0b555';
        ctx.fillRect(food.x * SZ + 3, food.y * SZ + 3, SZ - 6, SZ - 6);
        snake.forEach(function (s, i) {
          ctx.fillStyle = i === 0 ? '#5ad1a5' : '#3f8f74';
          ctx.fillRect(s.x * SZ + 1, s.y * SZ + 1, SZ - 2, SZ - 2);
        });
        elMsg.className = 'banner' + (dead ? ' lose' : '');
        elMsg.innerHTML = (dead ? '💀 Game over. ' : '') + 'Score <b>' + score + '</b> · best <b>' + GF.load('best_snake', 0) + '</b>';
      }
      function turn(d) {
        var m = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } }[d];
        if (!m) return;
        if (m.x === -dir.x && m.y === -dir.y) return;
        nextDir = m;
      }
      function kd(e) {
        var m = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right' };
        if (m[e.key]) { turn(m[e.key]); e.preventDefault(); }
      }

      elMsg = GF.el('div', { class: 'banner' });
      cv = GF.el('canvas', { class: 'snake', width: N * SZ, height: N * SZ });
      ctx = cv.getContext('2d');
      root.appendChild(elMsg);
      root.appendChild(GF.panel([GF.el('div', { class: 'row', style: 'justify-content:center' }, [cv])]));
      function padBtn(t, d) { return GF.el('button', { class: 'btn alt', text: t, onclick: function () { turn(d); } }); }
      root.appendChild(GF.el('div', { class: 'pad' }, [
        GF.el('span', {}), padBtn('▲', 'up'), GF.el('span', {}),
        padBtn('◀', 'left'), GF.el('span', {}), padBtn('▶', 'right'),
        GF.el('span', {}), padBtn('▼', 'down'), GF.el('span', {})
      ]));
      root.appendChild(GF.el('div', { class: 'row', style: 'justify-content:center;margin-top:12px' }, [GF.btn('Restart', reset, 'alt')]));

      var sx = 0, sy = 0;
      cv.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
      cv.addEventListener('touchend', function (e) {
        var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
        if (Math.abs(dx) < 18 && Math.abs(dy) < 18) return;
        turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
        e.preventDefault();
      }, { passive: false });
      window.addEventListener('keydown', kd);

      reset();
      loop = setInterval(step, 130);
      return function () { clearInterval(loop); window.removeEventListener('keydown', kd); };
    }
  });

  /* ---------------------------------------------------------- Pyramid Solitaire */
  GF.register({
    id: 'pyramid', name: 'Pyramid Solitaire', emoji: '🔺', tag: 'Cards · 1 player',
    blurb: 'Clear the pyramid by pairing cards that add up to 13. Kings go on their own.',
    start: function (root) {
      var pyramid, stock, waste, picked, elPyr, elStock, elMsg, moves;
      var SUITS = ['♠', '♥', '♦', '♣'];

      function newDeck() {
        var d = [];
        for (var s = 0; s < 4; s++) for (var v = 1; v <= 13; v++) d.push({ v: v, s: SUITS[s], gone: false });
        return GF.shuffle(d);
      }
      function label(c) {
        var n = { 1: 'A', 11: 'J', 12: 'Q', 13: 'K' }[c.v] || String(c.v);
        return n + c.s;
      }
      function reset() {
        var d = newDeck();
        pyramid = [];
        for (var r = 0; r < 7; r++) { var row = []; for (var i = 0; i <= r; i++) row.push(d.pop()); pyramid.push(row); }
        stock = d; waste = []; picked = null; moves = 0;
        render();
      }
      function free(r, i) {
        if (r === 6) return true;
        var a = pyramid[r + 1][i], b = pyramid[r + 1][i + 1];
        return a.gone && b.gone;
      }
      function tapCard(r, i) {
        var c = pyramid[r][i];
        if (c.gone || !free(r, i)) return;
        act({ src: 'p', r: r, i: i, c: c });
      }
      function tapWaste() {
        if (!waste.length) return;
        act({ src: 'w', c: waste[waste.length - 1] });
      }
      function act(sel) {
        if (sel.c.v === 13) { remove(sel); moves++; picked = null; return render(); }
        if (!picked) { picked = sel; return render(); }
        if (picked.src === sel.src && picked.r === sel.r && picked.i === sel.i) { picked = null; return render(); }
        if (picked.c.v + sel.c.v === 13) { remove(picked); remove(sel); moves++; picked = null; }
        else picked = sel;
        render();
      }
      function remove(sel) {
        if (sel.src === 'p') pyramid[sel.r][sel.i].gone = true;
        else waste.pop();
      }
      function deal() {
        if (!stock.length) { stock = waste.splice(0, waste.length).reverse(); }
        else waste.push(stock.pop());
        picked = null;
        render();
      }
      function cleared() { return pyramid.every(function (row) { return row.every(function (c) { return c.gone; }); }); }
      function render() {
        GF.clear(elPyr);
        pyramid.forEach(function (row, r) {
          var rowEl = GF.el('div', { class: 'row', style: 'justify-content:center;gap:4px;flex-wrap:nowrap' });
          row.forEach(function (c, i) {
            var sel = picked && picked.src === 'p' && picked.r === r && picked.i === i;
            rowEl.appendChild(GF.el('div', {
              class: 'pcard' + (c.gone ? ' hidden' : '') + (sel ? ' sel' : ''),
              style: 'width:38px;font-size:13px' + (c.gone ? ';opacity:.15' : '') +
                (!c.gone && (c.s === '♥' || c.s === '♦') ? ';color:#ff8a8a' : ''),
              text: c.gone ? '' : label(c),
              onclick: function () { tapCard(r, i); }
            }));
          });
          elPyr.appendChild(rowEl);
        });

        GF.clear(elStock);
        elStock.appendChild(GF.el('div', { class: 'pcard big hidden', text: String(stock.length), onclick: deal }));
        var top = waste.length ? waste[waste.length - 1] : null;
        elStock.appendChild(GF.el('div', {
          class: 'pcard big' + (top ? '' : ' hidden') + (picked && picked.src === 'w' ? ' sel' : ''),
          text: top ? label(top) : '·', onclick: tapWaste
        }));
        elStock.appendChild(GF.btn('Deal', deal, 'alt'));

        var win = cleared();
        if (win) GF.best('pyramid', moves, true);
        elMsg.className = 'banner' + (win ? ' win' : '');
        elMsg.innerHTML = win ? '🎉 Pyramid cleared in <b>' + moves + '</b> pairs!'
          : 'Pair cards totalling <b>13</b> (A=1, J=11, Q=12, K=13 alone). Stock: ' + stock.length;
      }
      elMsg = GF.el('div', { class: 'banner' });
      elPyr = GF.el('div', { class: 'scroll-x' });
      elStock = GF.el('div', { class: 'row', style: 'justify-content:center;margin-top:10px' });
      root.appendChild(elMsg);
      root.appendChild(GF.panel([elPyr]));
      root.appendChild(GF.panel([elStock]));
      root.appendChild(GF.el('div', { class: 'row', style: 'justify-content:center' }, [GF.btn('New deal', reset, 'alt')]));
      reset();
    }
  });
})();
