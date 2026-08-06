/* Golf Nine — an original nine-hole golf-style card game for one player vs. the computer.
   Lowest score after nine holes wins. Cards run from -5 to 12; matched columns cancel out. */
(function () {
  'use strict';

  function buildDeck() {
    var d = [];
    for (var v = 0; v <= 12; v++) for (var i = 0; i < 8; i++) d.push(v);
    for (var j = 0; j < 4; j++) d.push(-5);
    return GF.shuffle(d);
  }

  function scoreHand(cards) {
    // cards: array of 8 values, laid out as two rows of four (i and i+4 are a column)
    var total = 0;
    for (var c = 0; c < 4; c++) {
      var a = cards[c], b = cards[c + 4];
      if (a === b) { total += (a === -5) ? -10 : 0; }
      else { total += a + b; }
    }
    return total;
  }

  GF.register({
    id: 'golf9',
    name: 'Golf Nine',
    emoji: '🃏',
    tag: 'Cards · 1 player',
    blurb: 'Nine holes of golf card play. Swap, match columns to zero them out, and shoot the lowest score.',

    start: function (root) {
      var HOLES = 9;
      var deck, discard, hands, up, hole, scores, turn, phase, drawn, drawnFrom, finalFor, over, msg, log;
      var elDeck, elDiscard, elMy, elAi, elMsg, elScore, elActions;

      function newMatch() {
        hole = 1; scores = [[], []]; over = false;
        log.clear();
        newHole();
      }

      function newHole() {
        deck = buildDeck();
        discard = [deck.pop()];
        hands = [[], []];
        up = [[], []];
        for (var p = 0; p < 2; p++) {
          for (var i = 0; i < 8; i++) { hands[p].push(deck.pop()); up[p].push(false); }
          var flip = GF.shuffle(GF.range(8)).slice(0, 2);
          flip.forEach(function (i) { up[p][i] = true; });
        }
        turn = 0; phase = 'draw'; drawn = null; drawnFrom = null; finalFor = null;
        log.add('<b>Hole ' + hole + '</b> — your turn. Draw from the deck or take the discard.');
        render();
      }

      function allUp(p) { return up[p].every(function (x) { return x; }); }

      function endTurn() {
        if (allUp(turn) && finalFor === null) {
          finalFor = 1 - turn;
          log.add('<b>' + (turn === 0 ? 'You' : 'Computer') + '</b> flipped every card — one last turn for the other player.');
        }
        if (finalFor !== null && turn === finalFor) { return endHole(); }
        turn = 1 - turn; phase = 'draw'; drawn = null;
        render();
        if (turn === 1) setTimeout(aiTurn, 800);
      }

      function endHole() {
        for (var p = 0; p < 2; p++) { for (var i = 0; i < 8; i++) up[p][i] = true; }
        var s0 = scoreHand(hands[0]), s1 = scoreHand(hands[1]);
        scores[0].push(s0); scores[1].push(s1);
        log.add('Hole ' + hole + ' — you <b>' + s0 + '</b>, computer <b>' + s1 + '</b>.');
        if (hole >= HOLES) {
          over = true;
          var t0 = scores[0].reduce(function (a, b) { return a + b; }, 0);
          var t1 = scores[1].reduce(function (a, b) { return a + b; }, 0);
          var res = t0 < t1 ? '🏆 You win the match!' : (t0 > t1 ? '💀 The computer wins.' : '🤝 Dead heat!');
          if (t0 < t1) GF.best('golf9', t0, true);
          log.add('<b>Final: you ' + t0 + ', computer ' + t1 + '. ' + res + '</b>');
          render();
          elMsg.className = 'banner ' + (t0 < t1 ? 'win' : (t0 > t1 ? 'lose' : ''));
          elMsg.innerHTML = res + ' You ' + t0 + ' · Computer ' + t1 +
            '<br><span class="small">Best winning score: ' + (GF.load('best_golf9', '—')) + '</span>';
        } else {
          hole++;
          render();
          setTimeout(newHole, 1200);
        }
      }

      /* ---------- player actions ---------- */
      function takeDeck() {
        if (over || turn !== 0 || phase !== 'draw' || !deck.length) return;
        drawn = deck.pop(); drawnFrom = 'deck'; phase = 'place'; render();
      }
      function takeDiscard() {
        if (over || turn !== 0 || phase !== 'draw' || !discard.length) return;
        drawn = discard.pop(); drawnFrom = 'discard'; phase = 'place'; render();
      }
      function placeAt(i) {
        if (over) return;
        if (turn !== 0) return;
        if (phase === 'place') {
          discard.push(hands[0][i]);
          hands[0][i] = drawn; up[0][i] = true;
          log.add('You placed <b>' + drawn + '</b>.');
          drawn = null; endTurn();
        } else if (phase === 'flip') {
          if (up[0][i]) return;
          up[0][i] = true;
          log.add('You flipped a <b>' + hands[0][i] + '</b>.');
          endTurn();
        }
      }
      function discardAndFlip() {
        if (over || turn !== 0 || phase !== 'place' || drawnFrom !== 'deck') return;
        discard.push(drawn); log.add('You discarded <b>' + drawn + '</b>.');
        drawn = null; phase = 'flip'; render();
      }

      /* ---------- computer ---------- */
      function worstUpIndex(p) {
        var idx = -1, val = -99;
        for (var i = 0; i < 8; i++) {
          if (!up[p][i]) continue;
          var partner = hands[p][(i + 4) % 8];
          var paired = up[p][(i + 4) % 8] && partner === hands[p][i];
          if (paired) continue;
          if (hands[p][i] > val) { val = hands[p][i]; idx = i; }
        }
        return { idx: idx, val: val };
      }
      function pairSpot(p, card) {
        for (var c = 0; c < 8; c++) {
          var other = (c + 4) % 8;
          if (up[p][other] && hands[p][other] === card && hands[p][c] !== card) return c;
        }
        return -1;
      }
      function firstDown(p) { for (var i = 0; i < 8; i++) if (!up[p][i]) return i; return -1; }

      function aiTurn() {
        if (over || turn !== 1) return;
        var top = discard.length ? discard[discard.length - 1] : 99;
        var w = worstUpIndex(1);
        var pair = pairSpot(1, top);
        var card = null;

        if (pair >= 0 && top <= 6) { card = discard.pop(); aiPlace(pair, card, 'took the discard to make a pair'); return; }
        if (top <= 3 && (w.idx >= 0 && top < w.val - 2)) { card = discard.pop(); aiPlace(w.idx, card, 'took the discard'); return; }
        if (top <= 1) {
          var d = firstDown(1);
          card = discard.pop();
          aiPlace(d >= 0 ? d : (w.idx >= 0 ? w.idx : 0), card, 'took the discard');
          return;
        }
        card = deck.pop();
        if (card === undefined) { return endHole(); }
        var p2 = pairSpot(1, card);
        if (p2 >= 0 && card <= 8) return aiPlace(p2, card, 'drew and made a pair');
        if (w.idx >= 0 && card < w.val - 1) return aiPlace(w.idx, card, 'drew and swapped');
        if (card <= 4) {
          var d2 = firstDown(1);
          if (d2 >= 0) return aiPlace(d2, card, 'drew a low card');
          if (w.idx >= 0 && card < w.val) return aiPlace(w.idx, card, 'drew and swapped');
        }
        discard.push(card);
        var f = firstDown(1);
        if (f >= 0) { up[1][f] = true; log.add('Computer discarded <b>' + card + '</b> and flipped a <b>' + hands[1][f] + '</b>.'); }
        else log.add('Computer discarded <b>' + card + '</b>.');
        endTurn();
      }
      function aiPlace(i, card, why) {
        discard.push(hands[1][i]);
        hands[1][i] = card; up[1][i] = true;
        log.add('Computer ' + why + ': played <b>' + card + '</b>.');
        endTurn();
      }

      /* ---------- rendering ---------- */
      function cardNode(val, faceUp, cls, onclick) {
        var n = GF.el('div', {
          class: 'pcard ' + (faceUp ? '' : 'hidden ') + (val < 0 && faceUp ? 'neg ' : '') + (cls || ''),
          text: faceUp ? String(val) : '?'
        });
        if (onclick) n.addEventListener('click', onclick);
        return n;
      }

      function render() {
        // my hand
        GF.clear(elMy);
        for (var i = 0; i < 8; i++) {
          (function (i) {
            var clickable = !over && turn === 0 && (phase === 'place' || (phase === 'flip' && !up[0][i]));
            elMy.appendChild(cardNode(hands[0][i], up[0][i], clickable ? 'sel' : '', clickable ? function () { placeAt(i); } : null));
          })(i);
        }
        GF.clear(elAi);
        for (var j = 0; j < 8; j++) elAi.appendChild(cardNode(hands[1][j], up[1][j], ''));

        GF.clear(elDeck);
        elDeck.appendChild(GF.el('div', { class: 'muted', text: 'Deck (' + deck.length + ')' }));
        elDeck.appendChild(cardNode(0, false, 'big', takeDeck));
        GF.clear(elDiscard);
        elDiscard.appendChild(GF.el('div', { class: 'muted', text: 'Discard' }));
        elDiscard.appendChild(discard.length ? cardNode(discard[discard.length - 1], true, 'big', takeDiscard)
          : GF.el('div', { class: 'pcard big hidden', text: '·' }));

        GF.clear(elActions);
        if (drawn !== null) {
          elActions.appendChild(GF.el('div', { class: 'row' }, [
            GF.el('span', { class: 'muted', text: 'In hand:' }),
            cardNode(drawn, true, 'big'),
            drawnFrom === 'deck' ? GF.btn('Discard & flip a card', discardAndFlip, 'alt') : null
          ]));
        }

        GF.clear(elScore);
        var t0 = scores[0].reduce(function (a, b) { return a + b; }, 0);
        var t1 = scores[1].reduce(function (a, b) { return a + b; }, 0);
        elScore.appendChild(GF.el('div', { class: 'muted', html: 'Hole <b>' + Math.min(hole, HOLES) + '</b> of ' + HOLES + ' · running total — you <b>' + t0 + '</b>, computer <b>' + t1 + '</b>' }));

        if (!over) {
          elMsg.className = 'banner';
          elMsg.innerHTML = turn === 0
            ? (phase === 'draw' ? 'Your turn — tap the <b>deck</b> or the <b>discard</b>.'
              : phase === 'place' ? 'Tap one of your cards to swap it, or discard &amp; flip.'
                : 'Tap a face-down card to flip it.')
            : 'Computer is thinking…';
        }
      }

      elMsg = GF.el('div', { class: 'banner' });
      elScore = GF.el('div', {});
      elMy = GF.el('div', { class: 'cardgrid' });
      elAi = GF.el('div', { class: 'cardgrid' });
      elDeck = GF.el('div', { class: 'row', style: 'flex-direction:column;align-items:flex-start' });
      elDiscard = GF.el('div', { class: 'row', style: 'flex-direction:column;align-items:flex-start' });
      elActions = GF.el('div', {});
      log = GF.makeLog();

      root.appendChild(elMsg);
      root.appendChild(GF.panel([elScore]));
      root.appendChild(GF.panel([
        GF.el('div', { class: 'h2', text: 'Computer' }), elAi
      ]));
      root.appendChild(GF.panel([
        GF.el('div', { class: 'row', style: 'gap:24px' }, [elDeck, elDiscard]), elActions
      ]));
      root.appendChild(GF.panel([
        GF.el('div', { class: 'h2', text: 'Your cards' }), elMy
      ]));
      root.appendChild(GF.panel([
        GF.el('div', { class: 'h2', text: 'How to score' }),
        GF.el('div', { class: 'muted', text: 'Two rows of four. A column with two matching cards scores 0 — a matching pair of -5s scores -10. Everything else adds up. Lowest total after nine holes wins.' }),
        GF.el('div', { class: 'row', style: 'margin-top:10px' }, [GF.btn('New match', newMatch, 'alt')]),
        log.node
      ]));

      newMatch();
    }
  });
})();
