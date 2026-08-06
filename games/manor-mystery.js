/* Manor Mystery — an original whodunit deduction game.
   One culprit, one tool, one room are hidden in the case file. Everything else is dealt out.
   Make suggestions, watch who can disprove you, then accuse. */
(function () {
  'use strict';

  var SUSPECTS = ['Baron Ashcroft', 'Dr. Vela Nunn', 'Captain Ives', 'Miss Odette', 'Professor Rhen', 'Sgt. Talbot'];
  var TOOLS = ['Brass Candlestick', 'Garden Shears', 'Silk Rope', 'Antique Revolver', 'Crystal Decanter', 'Iron Wrench'];
  var ROOMS = ['Library', 'Conservatory', 'Ballroom', 'Cellar', 'Study', 'Kitchen', 'Billiard Room', 'Gallery', 'Boathouse'];
  var OPPONENTS = ['Ainsley', 'Bosch', 'Corvin'];

  GF.register({
    id: 'manor',
    name: 'Manor Mystery',
    emoji: '🔎',
    tag: 'Deduction · 1 player',
    blurb: 'Who did it, with what, and where? Question three rival sleuths and crack the case first.',

    start: function (root) {
      var solution, hands, myHand, notes, over, turnNo;
      var selS, selT, selR, log, elMsg, elNotes, elHand, accuseMode;

      function newGame() {
        solution = { s: GF.pick(SUSPECTS), t: GF.pick(TOOLS), r: GF.pick(ROOMS) };
        var pool = [];
        SUSPECTS.forEach(function (x) { if (x !== solution.s) pool.push(x); });
        TOOLS.forEach(function (x) { if (x !== solution.t) pool.push(x); });
        ROOMS.forEach(function (x) { if (x !== solution.r) pool.push(x); });
        GF.shuffle(pool);
        hands = [[], [], [], []]; // 0 = you, 1..3 = opponents
        pool.forEach(function (c, i) { hands[i % 4].push(c); });
        myHand = hands[0];
        notes = {};
        [SUSPECTS, TOOLS, ROOMS].forEach(function (list) {
          list.forEach(function (c) { notes[c] = myHand.indexOf(c) >= 0 ? 'me' : ''; });
        });
        over = false; turnNo = 0; accuseMode = false;
        log.clear();
        log.add('A new case. You hold <b>' + myHand.length + '</b> cards — everything you hold is innocent.');
        render();
      }

      function suggest() {
        if (over) return;
        turnNo++;
        var s = selS.value, t = selT.value, r = selR.value;
        log.add('<b>You suggest:</b> ' + s + ' · ' + t + ' · ' + r);
        var disproved = false;
        for (var p = 1; p <= 3; p++) {
          var matches = hands[p].filter(function (c) { return c === s || c === t || c === r; });
          if (matches.length) {
            var shown = GF.pick(matches);
            notes[shown] = OPPONENTS[p - 1];
            log.add('&nbsp;&nbsp;<b>' + OPPONENTS[p - 1] + '</b> shows you <b>' + shown + '</b> — cross it off.');
            disproved = true;
            break;
          } else {
            log.add('&nbsp;&nbsp;' + OPPONENTS[p - 1] + ' cannot disprove it.');
          }
        }
        if (!disproved) {
          log.add('&nbsp;&nbsp;<b>Nobody could disprove that!</b> One of those three is in the case file.');
        }
        opponentTurns();
        render();
      }

      function opponentTurns() {
        // Opponents make their own suggestions; you see who disproves whom (partial info, like the real game).
        for (var p = 1; p <= 3; p++) {
          var s = GF.pick(SUSPECTS), t = GF.pick(TOOLS), r = GF.pick(ROOMS);
          var line = OPPONENTS[p - 1] + ' suggests ' + s + ' · ' + t + ' · ' + r + ' — ';
          var by = null, shownToYou = null;
          for (var k = 1; k <= 4; k++) {
            var q = (p + k) % 4;
            if (q === p) continue;
            var matches = hands[q].filter(function (c) { return c === s || c === t || c === r; });
            if (matches.length) {
              by = q === 0 ? 'you' : OPPONENTS[q - 1];
              if (q === 0) shownToYou = matches[0];
              break;
            }
          }
          log.add(line + (by ? '<b>' + by + '</b> disproves it.' : '<b>nobody</b> disproves it.'));
          if (shownToYou) log.add('&nbsp;&nbsp;<span class="small">(you showed ' + shownToYou + ')</span>');
        }
      }

      function accuse() {
        if (over) return;
        var s = selS.value, t = selT.value, r = selR.value;
        if (s === solution.s && t === solution.t && r === solution.r) {
          over = true;
          var w = GF.load('manor_w', 0) + 1; GF.save('manor_w', w);
          elMsg.className = 'banner win';
          elMsg.innerHTML = '🎉 Case closed in <b>' + turnNo + '</b> suggestions! It was <b>' + s + '</b> with the <b>' + t + '</b> in the <b>' + r + '</b>.<br><span class="small">Cases solved: ' + w + '</span>';
          GF.best('manor_turns', turnNo, true);
        } else {
          over = true;
          elMsg.className = 'banner lose';
          elMsg.innerHTML = '❌ Wrong accusation. The answer was <b>' + solution.s + '</b> with the <b>' + solution.t + '</b> in the <b>' + solution.r + '</b>.';
        }
        render();
      }

      function noteCycle(card) {
        if (over) return;
        if (notes[card] === 'me') return;
        var seq = ['', '?', 'x'];
        var cur = seq.indexOf(notes[card]);
        notes[card] = (cur === -1) ? '' : seq[(cur + 1) % seq.length];
        if (OPPONENTS.indexOf(notes[card]) >= 0) notes[card] = '';
        render();
      }

      function noteTable(title, list) {
        var rows = list.map(function (c) {
          var mark = notes[c];
          var label = mark === 'me' ? '🖐 yours' : (OPPONENTS.indexOf(mark) >= 0 ? '❌ ' + mark : (mark === 'x' ? '❌' : (mark === '?' ? '❔' : '·')));
          return GF.el('tr', {}, [
            GF.el('td', { style: 'text-align:left', text: c }),
            GF.el('td', { text: label, onclick: function () { noteCycle(c); }, style: 'cursor:pointer' })
          ]);
        });
        return GF.el('div', {}, [
          GF.el('div', { class: 'h2', text: title }),
          GF.el('table', { class: 'mini' }, [GF.el('tbody', {}, rows)])
        ]);
      }

      function render() {
        GF.clear(elNotes);
        elNotes.appendChild(noteTable('Suspects', SUSPECTS));
        elNotes.appendChild(noteTable('Tools', TOOLS));
        elNotes.appendChild(noteTable('Rooms', ROOMS));
        GF.clear(elHand);
        elHand.appendChild(GF.el('div', { class: 'muted', text: 'Your cards: ' + myHand.join(' · ') }));
        if (!over) {
          elMsg.className = 'banner';
          elMsg.innerHTML = 'Suggestion <b>' + turnNo + '</b> — pick a suspect, a tool and a room, then <b>Suggest</b>. Accuse only when you are sure: a wrong accusation ends the case.';
        }
      }

      function sel(list) {
        var s = GF.el('select', {});
        list.forEach(function (x) { s.appendChild(GF.el('option', { value: x, text: x })); });
        return s;
      }

      elMsg = GF.el('div', { class: 'banner' });
      selS = sel(SUSPECTS); selT = sel(TOOLS); selR = sel(ROOMS);
      log = GF.makeLog();
      elNotes = GF.el('div', { class: 'grid' });
      elHand = GF.el('div', {});

      root.appendChild(elMsg);
      root.appendChild(GF.panel([
        GF.el('div', { class: 'h2', text: 'Make your move' }),
        GF.el('div', { class: 'row' }, [selS, selT, selR]),
        GF.el('div', { class: 'row', style: 'margin-top:10px' }, [
          GF.btn('Suggest', suggest),
          GF.btn('Accuse!', accuse, 'warn'),
          GF.btn('New case', newGame, 'alt')
        ]),
        elHand
      ]));
      root.appendChild(GF.panel([GF.el('div', { class: 'h2', text: 'Detective notes' }),
        GF.el('div', { class: 'muted', text: 'Tap a mark to cycle · → ❔ → ❌ as you rule things out.' }), elNotes]));
      root.appendChild(GF.panel([GF.el('div', { class: 'h2', text: 'Case log' }), log.node]));

      newGame();
    }
  });
})();
