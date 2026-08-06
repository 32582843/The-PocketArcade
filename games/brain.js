/* Brain teasers: 2048-style merge puzzle, Memory Match, Sudoku, Slide Puzzle,
   Code Breaker and Minesweeper. All original implementations, all offline. */
(function () {
  'use strict';

  /* shared: swipe + key input */
  function inputs(node, onDir) {
    var sx = 0, sy = 0;
    function ts(e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }
    function te(e) {
      var t = e.changedTouches[0];
      var dx = t.clientX - sx, dy = t.clientY - sy;
      if (Math.abs(dx) < 24 && Math.abs(dy) < 24) return;
      onDir(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
      e.preventDefault();
    }
    function kd(e) {
      var m = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right' };
      if (m[e.key]) { onDir(m[e.key]); e.preventDefault(); }
    }
    node.addEventListener('touchstart', ts, { passive: true });
    node.addEventListener('touchend', te, { passive: false });
    window.addEventListener('keydown', kd);
    return function () { window.removeEventListener('keydown', kd); };
  }

  function dpad(onDir) {
    function b(t, d) { return GF.el('button', { class: 'btn alt', text: t, onclick: function () { onDir(d); } }); }
    return GF.el('div', { class: 'pad' }, [
      GF.el('span', {}), b('▲', 'up'), GF.el('span', {}),
      b('◀', 'left'), GF.el('span', {}), b('▶', 'right'),
      GF.el('span', {}), b('▼', 'down'), GF.el('span', {})
    ]);
  }

  /* ---------------------------------------------------------- 2048 */
  GF.register({
    id: 'merge2048', name: 'Merge 2048', emoji: '🔢', tag: 'Brain teaser',
    blurb: 'Slide the tiles, merge matching numbers and try to build 2048.',
    start: function (root) {
      var g, score, elBoard, elMsg, dead;
      var COLORS = { 2: '#2c3557', 4: '#33406b', 8: '#3f5a8a', 16: '#4a74a3', 32: '#4f8f9e', 64: '#4fa07a', 128: '#6fae57', 256: '#a5c257', 512: '#c79a3f', 1024: '#d2743c', 2048: '#d24c4c' };

      function spawn() {
        var free = [];
        for (var i = 0; i < 16; i++) if (!g[i]) free.push(i);
        if (!free.length) return;
        g[GF.pick(free)] = Math.random() < 0.9 ? 2 : 4;
      }
      function reset() { g = new Array(16).fill(0); score = 0; dead = false; spawn(); spawn(); render(); }

      function line(idx) { return idx.map(function (i) { return g[i]; }); }
      function move(dir) {
        if (dead) return;
        var moved = false;
        for (var k = 0; k < 4; k++) {
          var idx = [];
          for (var j = 0; j < 4; j++) {
            if (dir === 'left') idx.push(k * 4 + j);
            else if (dir === 'right') idx.push(k * 4 + (3 - j));
            else if (dir === 'up') idx.push(j * 4 + k);
            else idx.push((3 - j) * 4 + k);
          }
          var vals = line(idx).filter(function (v) { return v; });
          var out = [];
          for (var i = 0; i < vals.length; i++) {
            if (vals[i] === vals[i + 1]) { out.push(vals[i] * 2); score += vals[i] * 2; i++; }
            else out.push(vals[i]);
          }
          while (out.length < 4) out.push(0);
          idx.forEach(function (cell, n) { if (g[cell] !== out[n]) moved = true; g[cell] = out[n]; });
        }
        if (moved) spawn();
        checkDead();
        render();
      }
      function checkDead() {
        for (var i = 0; i < 16; i++) {
          if (!g[i]) return;
          var r = i % 4;
          if (r < 3 && g[i] === g[i + 1]) return;
          if (i < 12 && g[i] === g[i + 4]) return;
        }
        dead = true;
        GF.best('2048', score, false);
      }
      function render() {
        GF.clear(elBoard);
        g.forEach(function (v) {
          elBoard.appendChild(GF.el('div', {
            class: 'cell', text: v || '',
            style: v ? 'background:' + (COLORS[v] || '#d24c4c') + ';color:#fff' : ''
          }));
        });
        elMsg.className = 'banner' + (dead ? ' lose' : '');
        elMsg.innerHTML = dead
          ? 'No moves left. Score <b>' + score + '</b> · best <b>' + GF.load('best_2048', 0) + '</b>'
          : 'Score <b>' + score + '</b> · best <b>' + GF.load('best_2048', 0) + '</b>';
      }

      elMsg = GF.el('div', { class: 'banner' });
      elBoard = GF.el('div', { class: 'board g2048', style: 'grid-template-columns:repeat(4,70px)' });
      root.appendChild(elMsg);
      root.appendChild(GF.panel([elBoard]));
      root.appendChild(dpad(move));
      root.appendChild(GF.el('div', { class: 'row', style: 'margin-top:12px;justify-content:center' }, [GF.btn('New game', reset, 'alt')]));
      var off = inputs(elBoard, move);
      reset();
      return off;
    }
  });

  /* ---------------------------------------------------------- Memory Match */
  GF.register({
    id: 'memory', name: 'Memory Match', emoji: '🧠', tag: 'Brain teaser',
    blurb: 'Flip the tiles two at a time and pair them all up in as few moves as you can.',
    start: function (root) {
      var EMO = ['🍎', '🚀', '🐙', '🎸', '🌵', '⚓', '🦊', '🍄', '🔔', '🧩', '🐝', '⛵'];
      var deck, shown, matched, moves, busy, elBoard, elMsg, pairs = 8;

      function reset() {
        var e = GF.shuffle(EMO.slice()).slice(0, pairs);
        deck = GF.shuffle(e.concat(e));
        shown = []; matched = {}; moves = 0; busy = false;
        render();
      }
      function tap(i) {
        if (busy || matched[i] || shown.indexOf(i) >= 0) return;
        shown.push(i);
        if (shown.length === 2) {
          moves++;
          busy = true;
          var a = shown[0], b = shown[1];
          setTimeout(function () {
            if (deck[a] === deck[b]) { matched[a] = matched[b] = true; }
            shown = []; busy = false;
            if (Object.keys(matched).length === deck.length) GF.best('memory', moves, true);
            render();
          }, deck[a] === deck[b] ? 250 : 650);
        }
        render();
      }
      function render() {
        GF.clear(elBoard);
        deck.forEach(function (v, i) {
          var open = matched[i] || shown.indexOf(i) >= 0;
          elBoard.appendChild(GF.el('div', {
            class: 'cell' + (matched[i] ? ' flat' : ''),
            text: open ? v : '',
            style: open ? '' : 'background:repeating-linear-gradient(45deg,#28325a,#28325a 6px,#222b4e 6px,#222b4e 12px)',
            onclick: function () { tap(i); }
          }));
        });
        var done = Object.keys(matched).length === deck.length;
        elMsg.className = 'banner' + (done ? ' win' : '');
        elMsg.innerHTML = done
          ? '🎉 All matched in <b>' + moves + '</b> moves! Best: <b>' + GF.load('best_memory', moves) + '</b>'
          : 'Moves: <b>' + moves + '</b> · best <b>' + (GF.load('best_memory', '—')) + '</b>';
      }
      elMsg = GF.el('div', { class: 'banner' });
      elBoard = GF.el('div', { class: 'board gmem', style: 'grid-template-columns:repeat(4,64px)' });
      root.appendChild(elMsg);
      root.appendChild(GF.panel([elBoard]));
      root.appendChild(GF.el('div', { class: 'row', style: 'justify-content:center' }, [GF.btn('New board', reset, 'alt')]));
      reset();
    }
  });

  /* ---------------------------------------------------------- Sudoku */
  GF.register({
    id: 'sudoku', name: 'Sudoku', emoji: '9️⃣', tag: 'Brain teaser',
    blurb: 'Classic 9×9 number logic in three difficulties, with instant mistake checking.',
    start: function (root) {
      var solution, puzzle, grid, sel, elBoard, elMsg, level = 40;

      function ok(b, i, v) {
        var r = Math.floor(i / 9), c = i % 9;
        for (var k = 0; k < 9; k++) {
          if (b[r * 9 + k] === v || b[k * 9 + c] === v) return false;
        }
        var br = Math.floor(r / 3) * 3, bc = Math.floor(c / 3) * 3;
        for (var a = 0; a < 3; a++) for (var d = 0; d < 3; d++) if (b[(br + a) * 9 + bc + d] === v) return false;
        return true;
      }
      function solve(b, i) {
        if (i === 81) return true;
        if (b[i]) return solve(b, i + 1);
        var nums = GF.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
        for (var n = 0; n < 9; n++) {
          if (ok(b, i, nums[n])) { b[i] = nums[n]; if (solve(b, i + 1)) return true; b[i] = 0; }
        }
        return false;
      }
      function reset() {
        solution = new Array(81).fill(0);
        solve(solution, 0);
        puzzle = solution.slice();
        var order = GF.shuffle(GF.range(81));
        for (var k = 0; k < level; k++) puzzle[order[k]] = 0;
        grid = puzzle.slice();
        sel = null;
        render();
      }
      function put(v) {
        if (sel === null || puzzle[sel]) return;
        grid[sel] = (grid[sel] === v) ? 0 : v;
        render();
      }
      function render() {
        GF.clear(elBoard);
        grid.forEach(function (v, i) {
          var fixed = !!puzzle[i];
          var bad = v && v !== solution[i];
          var r = Math.floor(i / 9), c = i % 9;
          var borders = 'border-top-width:' + (r % 3 === 0 ? 2 : 1) + 'px;border-left-width:' + (c % 3 === 0 ? 2 : 1) + 'px;' +
            (r === 8 ? 'border-bottom-width:2px;' : '') + (c === 8 ? 'border-right-width:2px;' : '');
          elBoard.appendChild(GF.el('div', {
            class: 'cell' + (fixed ? ' fixed' : '') + (sel === i ? ' sel' : '') + (bad ? ' bad' : ''),
            text: v || '', style: borders,
            onclick: function () { if (!fixed) { sel = i; render(); } }
          }));
        });
        var done = grid.every(function (v, i) { return v === solution[i]; });
        elMsg.className = 'banner' + (done ? ' win' : '');
        var filled = grid.filter(function (v) { return v; }).length;
        elMsg.innerHTML = done ? '🎉 Solved!' : 'Filled <b>' + filled + '</b> / 81 · tap a square, then a number.';
      }
      elMsg = GF.el('div', { class: 'banner' });
      elBoard = GF.el('div', { class: 'board gsud', style: 'grid-template-columns:repeat(9,36px);gap:0' });
      var pad = GF.el('div', { class: 'row', style: 'justify-content:center;margin-top:10px' });
      [1, 2, 3, 4, 5, 6, 7, 8, 9].forEach(function (n) {
        pad.appendChild(GF.el('button', { class: 'btn alt', text: String(n), style: 'width:38px', onclick: function () { put(n); } }));
      });
      pad.appendChild(GF.btn('⌫', function () { put(grid[sel]); }, 'alt'));
      var levels = GF.el('div', { class: 'row' }, [
        GF.btn('Easy', function () { level = 34; reset(); }, 'alt'),
        GF.btn('Medium', function () { level = 44; reset(); }, 'alt'),
        GF.btn('Hard', function () { level = 52; reset(); }, 'alt')
      ]);
      root.appendChild(elMsg);
      root.appendChild(GF.panel([GF.el('div', { class: 'scroll-x' }, [elBoard]), pad]));
      root.appendChild(GF.panel([GF.el('div', { class: 'h2', text: 'New puzzle' }), levels]));
      reset();
    }
  });

  /* ---------------------------------------------------------- Slide Puzzle */
  GF.register({
    id: 'slide15', name: 'Slide Puzzle', emoji: '🧩', tag: 'Brain teaser',
    blurb: 'The classic 15-puzzle. Slide the tiles back into order in the fewest moves.',
    start: function (root) {
      var t, blank, moves, elBoard, elMsg;
      function reset() {
        t = GF.range(16).map(function (i) { return (i + 1) % 16; });
        blank = 15; moves = 0;
        for (var k = 0; k < 300; k++) { var n = neighbors(blank); slide(GF.pick(n), true); }
        moves = 0;
        render();
      }
      function neighbors(i) {
        var r = Math.floor(i / 4), c = i % 4, o = [];
        if (r > 0) o.push(i - 4); if (r < 3) o.push(i + 4);
        if (c > 0) o.push(i - 1); if (c < 3) o.push(i + 1);
        return o;
      }
      function slide(i, quiet) {
        if (neighbors(blank).indexOf(i) < 0) return;
        t[blank] = t[i]; t[i] = 0; blank = i;
        if (!quiet) { moves++; render(); }
      }
      function solved() { return t.every(function (v, i) { return v === (i + 1) % 16; }); }
      function render() {
        GF.clear(elBoard);
        t.forEach(function (v, i) {
          elBoard.appendChild(GF.el('div', {
            class: 'cell' + (v ? '' : ' flat'), text: v || '',
            style: v ? '' : 'background:transparent;border-style:dashed',
            onclick: function () { slide(i); }
          }));
        });
        var w = solved();
        if (w && moves > 0) GF.best('slide15', moves, true);
        elMsg.className = 'banner' + (w && moves > 0 ? ' win' : '');
        elMsg.innerHTML = (w && moves > 0 ? '🎉 Solved in <b>' + moves + '</b> moves! ' : 'Moves: <b>' + moves + '</b> ') +
          '· best <b>' + GF.load('best_slide15', '—') + '</b>';
      }
      elMsg = GF.el('div', { class: 'banner' });
      elBoard = GF.el('div', { class: 'board g15', style: 'grid-template-columns:repeat(4,70px)' });
      root.appendChild(elMsg);
      root.appendChild(GF.panel([elBoard]));
      root.appendChild(GF.el('div', { class: 'row', style: 'justify-content:center' }, [GF.btn('Shuffle', reset, 'alt')]));
      reset();
    }
  });

  /* ---------------------------------------------------------- Code Breaker */
  GF.register({
    id: 'codebreak', name: 'Code Breaker', emoji: '🎯', tag: 'Brain teaser',
    blurb: 'Crack the hidden four-colour code in ten guesses using the black and white clues.',
    start: function (root) {
      var COLORS = ['#ff6b6b', '#f0b555', '#5ad1a5', '#6aa8ff', '#e879b9', '#eef1ff'];
      var secret, guesses, cur, over, elRows, elMsg, elCur;

      function reset() {
        secret = GF.range(4).map(function () { return GF.rnd(6); });
        guesses = []; cur = [0, 0, 0, 0]; over = false;
        render();
      }
      function score(g) {
        var black = 0, white = 0, s = secret.slice(), q = g.slice();
        for (var i = 0; i < 4; i++) if (q[i] === s[i]) { black++; s[i] = -1; q[i] = -2; }
        for (var j = 0; j < 4; j++) {
          if (q[j] < 0) continue;
          var k = s.indexOf(q[j]);
          if (k >= 0) { white++; s[k] = -1; }
        }
        return { b: black, w: white };
      }
      function submit() {
        if (over) return;
        var sc = score(cur);
        guesses.push({ g: cur.slice(), s: sc });
        if (sc.b === 4) { over = true; GF.best('codebreak', guesses.length, true); }
        else if (guesses.length >= 10) over = true;
        render();
      }
      function pegRow(vals, sc) {
        var row = GF.el('div', { class: 'row', style: 'margin-bottom:6px' });
        var pegs = GF.el('div', { class: 'pegs' });
        vals.forEach(function (v) { pegs.appendChild(GF.el('div', { class: 'peg', style: 'background:' + COLORS[v] })); });
        row.appendChild(pegs);
        if (sc) row.appendChild(GF.el('span', { class: 'muted', text: '  ⚫ ' + sc.b + '   ⚪ ' + sc.w }));
        return row;
      }
      function render() {
        GF.clear(elRows);
        guesses.forEach(function (g) { elRows.appendChild(pegRow(g.g, g.s)); });
        GF.clear(elCur);
        if (!over) {
          cur.forEach(function (v, i) {
            elCur.appendChild(GF.el('div', {
              class: 'peg', style: 'background:' + COLORS[v] + ';width:34px;height:34px;cursor:pointer',
              onclick: function () { cur[i] = (cur[i] + 1) % 6; render(); }
            }));
          });
          elCur.appendChild(GF.btn('Guess', submit));
        }
        elMsg.className = 'banner' + (over ? (guesses.length && guesses[guesses.length - 1].s.b === 4 ? ' win' : ' lose') : '');
        if (over && guesses[guesses.length - 1].s.b === 4)
          elMsg.innerHTML = '🎉 Cracked it in <b>' + guesses.length + '</b> guesses! Best: <b>' + GF.load('best_codebreak', guesses.length) + '</b>';
        else if (over) {
          elMsg.innerHTML = '💀 Out of guesses. The code was:';
          elMsg.appendChild(pegRow(secret, null));
        } else elMsg.innerHTML = 'Guess <b>' + (guesses.length + 1) + '</b> of 10 · ⚫ = right colour &amp; place, ⚪ = right colour, wrong place. Tap a peg to change it.';
      }
      elMsg = GF.el('div', { class: 'banner' });
      elRows = GF.el('div', {});
      elCur = GF.el('div', { class: 'row' });
      root.appendChild(elMsg);
      root.appendChild(GF.panel([GF.el('div', { class: 'h2', text: 'Your guesses' }), elRows]));
      root.appendChild(GF.panel([elCur]));
      root.appendChild(GF.el('div', { class: 'row' }, [GF.btn('New code', reset, 'alt')]));
      reset();
    }
  });

  /* ---------------------------------------------------------- Minesweeper */
  GF.register({
    id: 'mines', name: 'Mine Hunt', emoji: '💣', tag: 'Brain teaser',
    blurb: 'Clear the field without hitting a mine. Flag mode makes it phone-friendly.',
    start: function (root) {
      var W = 9, H = 9, M = 10;
      var mine, open, flag, over, won, flagMode, started, t0, elBoard, elMsg, timer;

      function idx(x, y) { return y * W + x; }
      function reset() {
        mine = new Array(W * H).fill(false);
        open = new Array(W * H).fill(false);
        flag = new Array(W * H).fill(false);
        over = false; won = false; started = false; flagMode = false;
        var spots = GF.shuffle(GF.range(W * H)).slice(0, M);
        spots.forEach(function (i) { mine[i] = true; });
        render();
      }
      function around(i) {
        var x = i % W, y = Math.floor(i / W), o = [];
        for (var dx = -1; dx <= 1; dx++) for (var dy = -1; dy <= 1; dy++) {
          var nx = x + dx, ny = y + dy;
          if ((dx || dy) && nx >= 0 && nx < W && ny >= 0 && ny < H) o.push(idx(nx, ny));
        }
        return o;
      }
      function count(i) { return around(i).filter(function (j) { return mine[j]; }).length; }
      function reveal(i) {
        if (open[i] || flag[i]) return;
        open[i] = true;
        if (mine[i]) { over = true; return; }
        if (count(i) === 0) around(i).forEach(reveal);
      }
      function tap(i) {
        if (over) return;
        if (!started) { started = true; t0 = Date.now(); }
        if (flagMode) { flag[i] = !flag[i]; }
        else {
          if (mine[i] && open.every(function (o) { return !o; })) {
            // never lose on the first tap: move the mine
            mine[i] = false;
            var free = GF.range(W * H).filter(function (j) { return !mine[j] && j !== i; });
            mine[GF.pick(free)] = true;
          }
          reveal(i);
        }
        checkWin();
        render();
      }
      function checkWin() {
        var safe = GF.range(W * H).filter(function (i) { return !mine[i]; });
        if (safe.every(function (i) { return open[i]; })) {
          won = true; over = true;
          GF.best('mines', Math.round((Date.now() - t0) / 1000), true);
        }
      }
      function render() {
        GF.clear(elBoard);
        for (var i = 0; i < W * H; i++) {
          (function (i) {
            var c = count(i);
            var txt = open[i] ? (mine[i] ? '💥' : (c ? String(c) : '')) : (flag[i] ? '🚩' : '');
            if (over && mine[i] && !open[i] && !flag[i]) txt = '💣';
            var colors = ['', '#6aa8ff', '#5ad1a5', '#f0b555', '#ff6b6b', '#e879b9', '#9aa4cc', '#fff', '#fff'];
            elBoard.appendChild(GF.el('div', {
              class: 'cell', text: txt,
              style: (open[i] ? 'background:#141a30;' : '') + (open[i] && c ? 'color:' + colors[c] : ''),
              onclick: function () { tap(i); }
            }));
          })(i);
        }
        var flags = flag.filter(Boolean).length;
        elMsg.className = 'banner' + (over ? (won ? ' win' : ' lose') : '');
        elMsg.innerHTML = over
          ? (won ? '🎉 Field cleared in ' + Math.round((Date.now() - t0) / 1000) + 's! Best: <b>' + GF.load('best_mines', '—') + 's</b>' : '💥 Boom. Try again.')
          : 'Mines: <b>' + (M - flags) + '</b> left · mode: <b>' + (flagMode ? '🚩 flag' : '⛏ dig') + '</b>';
      }
      elMsg = GF.el('div', { class: 'banner' });
      elBoard = GF.el('div', { class: 'board gmine', style: 'grid-template-columns:repeat(9,34px)' });
      var modeBtn = GF.btn('Toggle flag mode 🚩', function () { flagMode = !flagMode; render(); }, 'alt');
      root.appendChild(elMsg);
      root.appendChild(GF.panel([GF.el('div', { class: 'scroll-x' }, [elBoard])]));
      root.appendChild(GF.el('div', { class: 'row', style: 'justify-content:center' }, [modeBtn, GF.btn('New field', reset, 'alt')]));
      reset();
      return function () { clearInterval(timer); };
    }
  });
})();
