/* Tic-Tac-Toe — local two-player or play against the computer. */
(function () {
  'use strict';
  var WINS = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  GF.register({
    id: 'tictactoe',
    name: 'Tic-Tac-Toe',
    emoji: '✕',
    tag: 'Strategy · 1–2 players',
    blurb: 'Classic three-in-a-row. Challenge the computer or play locally with a friend.',
    start: function (root) {
      var board = Array(9).fill('');
      var mode = 'cpu', difficulty = 'hard', turn = 'X', over = false;
      var scores = GF.load('ttt_scores', { X: 0, O: 0, D: 0 });
      var status, boardNode, scoreNode, modeSelect, diffSelect;
      var section = GF.panel([], 'ttt-panel');
      var setup = GF.el('div', { class: 'ttt-controls row' });
      modeSelect = GF.el('select', { 'aria-label': 'Game mode' }, [
        GF.el('option', { value: 'cpu', text: 'VS COMPUTER' }),
        GF.el('option', { value: 'local', text: '2 PLAYERS' })
      ]);
      diffSelect = GF.el('select', { 'aria-label': 'Computer difficulty' }, [
        GF.el('option', { value: 'easy', text: 'EASY CPU' }),
        GF.el('option', { value: 'medium', text: 'MEDIUM CPU' }),
        GF.el('option', { value: 'hard', text: 'HARD CPU' })
      ]);
      setup.appendChild(modeSelect);
      setup.appendChild(diffSelect);
      status = GF.el('div', { class: 'ttt-status', text: 'YOUR MOVE — X' });
      boardNode = GF.el('div', { class: 'ttt-board', role: 'group', 'aria-label': 'Tic-Tac-Toe board' });
      scoreNode = GF.el('div', { class: 'ttt-scores' });
      var actions = GF.el('div', { class: 'row ttt-actions' });
      actions.appendChild(GF.btn('NEW ROUND', reset, ''));
      actions.appendChild(GF.btn('RESET SCORES', resetScores, 'alt'));
      section.appendChild(setup);
      section.appendChild(status);
      section.appendChild(boardNode);
      section.appendChild(scoreNode);
      section.appendChild(actions);
      root.appendChild(section);

      function winner(b) {
        for (var i = 0; i < WINS.length; i++) {
          var line = WINS[i];
          if (b[line[0]] && b[line[0]] === b[line[1]] && b[line[1]] === b[line[2]]) return b[line[0]];
        }
        return b.every(Boolean) ? 'D' : '';
      }
      function minimax(b, player, depth) {
        var result = winner(b);
        if (result === 'O') return 10 - depth;
        if (result === 'X') return depth - 10;
        if (result === 'D') return 0;
        var best = player === 'O' ? -Infinity : Infinity;
        for (var i = 0; i < 9; i++) {
          if (!b[i]) {
            b[i] = player;
            var score = minimax(b, player === 'O' ? 'X' : 'O', depth + 1);
            b[i] = '';
            best = player === 'O' ? Math.max(best, score) : Math.min(best, score);
          }
        }
        return best;
      }
      function cpuMove() {
        var empty = board.map(function (v, i) { return v ? -1 : i; }).filter(function (i) { return i >= 0; });
        if (!empty.length) return;
        var chosen;
        if (difficulty === 'easy') chosen = GF.pick(empty);
        else if (difficulty === 'medium' && Math.random() < 0.55) chosen = GF.pick(empty);
        else {
          var best = -Infinity, options = [];
          empty.forEach(function (i) {
            board[i] = 'O';
            var score = minimax(board, 'X', 0);
            board[i] = '';
            if (score > best) { best = score; options = [i]; }
            else if (score === best) options.push(i);
          });
          chosen = GF.pick(options);
        }
        board[chosen] = 'O';
        finishOrContinue();
      }
      function finishOrContinue() {
        var result = winner(board);
        if (result) {
          over = true;
          scores[result] = (scores[result] || 0) + 1;
          GF.save('ttt_scores', scores);
          status.textContent = result === 'D' ? 'DRAW — NO WINNER' : (result === 'X' ? 'X WINS THE ROUND' : (mode === 'cpu' ? 'COMPUTER WINS' : 'O WINS THE ROUND'));
        } else {
          turn = turn === 'X' ? 'O' : 'X';
          status.textContent = mode === 'cpu' ? (turn === 'X' ? 'YOUR MOVE — X' : 'COMPUTER THINKING — O') : ('PLAYER ' + turn + ' TO MOVE');
          if (mode === 'cpu' && turn === 'O') {
            render();
            window.setTimeout(function () {
              if (!over && turn === 'O') { cpuMove(); render(); }
            }, 260);
          }
        }
        render();
      }
      function play(i) {
        if (over || board[i] || (mode === 'cpu' && turn === 'O')) return;
        board[i] = turn;
        finishOrContinue();
      }
      function render() {
        GF.clear(boardNode);
        board.forEach(function (v, i) {
          var isDisabled = !!v || over || (mode === 'cpu' && turn === 'O');
          var cell = GF.el('button', {
            class: 'ttt-cell' + (v ? ' mark-' + v.toLowerCase() : ''),
            type: 'button',
            text: v || '·',
            'aria-label': 'Square ' + (i + 1) + (v ? ', ' + v : ', empty'),
            disabled: isDisabled,
            onclick: function () { play(i); }
          });
          // GF.el writes attributes generically; HTML boolean attributes are
          // enabled by presence, even when their text is "false". Set the
          // actual DOM property so empty squares remain clickable.
          cell.disabled = isDisabled;
          boardNode.appendChild(cell);
        });
        scoreNode.innerHTML = '<span><b>X</b> ' + scores.X + '</span><span><b>DRAWS</b> ' + scores.D + '</span><span><b>O</b> ' + scores.O + '</span>';
        diffSelect.hidden = mode !== 'cpu';
      }
      function reset() {
        board = Array(9).fill('');
        turn = 'X'; over = false;
        status.textContent = mode === 'cpu' ? 'YOUR MOVE — X' : 'PLAYER X TO MOVE';
        render();
      }
      function resetScores() {
        scores = { X: 0, O: 0, D: 0 };
        GF.save('ttt_scores', scores);
        render();
      }
      modeSelect.addEventListener('change', function () { mode = modeSelect.value; reset(); });
      diffSelect.addEventListener('change', function () { difficulty = diffSelect.value; reset(); });
      render();
      return function () {};
    }
  });
})();