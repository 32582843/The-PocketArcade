/* Mystery Faces — a two-player deduction game (you vs. the computer).
   Original game by Pocket Arcade; classic "narrow down the suspects" mechanics. */
(function () {
  'use strict';

  var HAIR = [
    { k: 'black', label: 'black hair', color: '#26292f' },
    { k: 'blond', label: 'blond hair', color: '#e6c766' },
    { k: 'red', label: 'red hair', color: '#c8592f' },
    { k: 'brown', label: 'brown hair', color: '#7a4b2a' },
    { k: 'gray', label: 'gray hair', color: '#b9bfd0' }
  ];
  var NAMES = ['Ada', 'Bruno', 'Cleo', 'Dax', 'Elena', 'Finn', 'Gus', 'Hana', 'Ivo', 'Jade',
    'Kip', 'Lena', 'Milo', 'Nia', 'Otto', 'Pia', 'Quin', 'Rosa', 'Sven', 'Tess',
    'Uma', 'Vic', 'Wren', 'Zane'];

  function makeCast() {
    var combos = [];
    HAIR.forEach(function (h) {
      [0, 1].forEach(function (long) {
        [0, 1].forEach(function (glasses) {
          [0, 1].forEach(function (hat) {
            [0, 1].forEach(function (beard) {
              [0, 1].forEach(function (ear) {
                combos.push({ hair: h.k, long: !!long, glasses: !!glasses, hat: !!hat, beard: !!beard, ear: !!ear });
              });
            });
          });
        });
      });
    });
    GF.shuffle(combos);
    var cast = [], seenHair = {};
    // make sure every hair colour appears at least twice for interesting questions
    for (var i = 0; i < combos.length && cast.length < 24; i++) {
      var c = combos[i];
      seenHair[c.hair] = (seenHair[c.hair] || 0) + 1;
      if (seenHair[c.hair] > 6) continue;
      cast.push(c);
    }
    GF.shuffle(NAMES);
    cast.forEach(function (c, i) { c.name = NAMES[i]; c.id = i; });
    return cast;
  }

  var QUESTIONS = [
    { t: 'Do they wear glasses?', f: function (p) { return p.glasses; } },
    { t: 'Do they wear a hat?', f: function (p) { return p.hat; } },
    { t: 'Do they have a beard?', f: function (p) { return p.beard; } },
    { t: 'Do they wear earrings?', f: function (p) { return p.ear; } },
    { t: 'Is their hair long?', f: function (p) { return p.long; } }
  ];
  HAIR.forEach(function (h) {
    QUESTIONS.push({ t: 'Do they have ' + h.label + '?', f: function (p) { return p.hair === h.k; } });
  });

  function hairColor(k) {
    for (var i = 0; i < HAIR.length; i++) if (HAIR[i].k === k) return HAIR[i].color;
    return '#888';
  }
  function describe(p) {
    var bits = [(p.long ? 'long ' : 'short ') + p.hair];
    if (p.glasses) bits.push('glasses');
    if (p.hat) bits.push('hat');
    if (p.beard) bits.push('beard');
    if (p.ear) bits.push('earrings');
    return bits.join(', ');
  }

  GF.register({
    id: 'faces',
    name: 'Mystery Faces',
    emoji: '🕵️',
    tag: 'Deduction · 1 player',
    blurb: 'Ask yes/no questions and flip down suspects until only your opponent\'s secret face is left.',

    start: function (root) {
      var cast, mySecret, aiSecret, aiPool, down, over, turn;
      var facesEl, msgEl, qSel, guessBtn, log, selected;

      function newGame() {
        cast = makeCast();
        mySecret = GF.pick(cast);
        aiSecret = GF.pick(cast);
        aiPool = cast.slice();
        down = {};
        selected = null;
        over = false;
        turn = 'you';
        log.clear();
        log.add('Your secret face is <b>' + mySecret.name + '</b>. Find the computer\'s face first!');
        render();
      }

      function ask() {
        if (over) return;
        var q = QUESTIONS[qSel.value | 0];
        var yes = q.f(aiSecret);
        log.add('You asked: <b>' + q.t + '</b> — computer says <b>' + (yes ? 'YES' : 'NO') + '</b>');
        cast.forEach(function (p) { if (q.f(p) !== yes) down[p.id] = true; });
        render();
        setTimeout(aiTurn, 700);
      }

      function aiTurn() {
        if (over) return;
        if (aiPool.length <= 1) {
          var g = aiPool[0] || GF.pick(cast);
          finish(g.id === mySecret.id ? 'lose' : 'win',
            'The computer guessed <b>' + g.name + '</b>.');
          return;
        }
        // pick the question that splits the remaining pool most evenly
        var bestQ = null, bestScore = 1e9;
        QUESTIONS.forEach(function (q) {
          var y = 0;
          aiPool.forEach(function (p) { if (q.f(p)) y++; });
          var score = Math.abs(aiPool.length / 2 - y);
          if (y === 0 || y === aiPool.length) score += 100;
          if (score < bestScore) { bestScore = score; bestQ = q; }
        });
        var ans = bestQ.f(mySecret);
        aiPool = aiPool.filter(function (p) { return bestQ.f(p) === ans; });
        log.add('Computer asked: <b>' + bestQ.t + '</b> — you answer <b>' + (ans ? 'YES' : 'NO') +
          '</b> <span class="small">(' + aiPool.length + ' suspects left for it)</span>');
        render();
      }

      function guess() {
        if (over || selected === null) return;
        if (selected === aiSecret.id) finish('win', 'You nailed it — it was <b>' + aiSecret.name + '</b>!');
        else finish('lose', 'Wrong — the computer\'s face was <b>' + aiSecret.name + '</b>.');
      }

      function finish(result, text) {
        over = true;
        var w = GF.load('faces_w', 0), l = GF.load('faces_l', 0);
        if (result === 'win') GF.save('faces_w', ++w); else GF.save('faces_l', ++l);
        render();
        msgEl.className = 'banner ' + (result === 'win' ? 'win' : 'lose');
        msgEl.innerHTML = (result === 'win' ? '🎉 You win! ' : '💀 You lost. ') + text +
          '<br><span class="small">Record: ' + w + 'W – ' + l + 'L</span>';
      }

      function render() {
        GF.clear(facesEl);
        cast.forEach(function (p) {
          var isDown = !!down[p.id];
          var node = GF.el('div', {
            class: 'face' + (isDown ? ' down' : '') + (selected === p.id ? ' mine' : ''),
            onclick: function () {
              if (over) return;
              if (selected === p.id) { down[p.id] = !down[p.id]; selected = null; }
              else selected = p.id;
              render();
            }
          }, [
            GF.el('div', { style: 'height:6px;border-radius:3px;background:' + hairColor(p.hair) }),
            GF.el('div', { class: 'av', text: (p.long ? '🧑' : '👤') + (p.hat ? '🎩' : '') }),
            GF.el('div', { class: 'nm', text: p.name }),
            GF.el('div', { class: 'nm', text: (p.glasses ? '👓' : '') + (p.beard ? '🧔' : '') + (p.ear ? '💎' : '') || '·' }),
            GF.el('div', { class: 'nm', text: describe(p) })
          ]);
          facesEl.appendChild(node);
        });
        guessBtn.disabled = over || selected === null;
        guessBtn.textContent = selected === null ? 'Tap a face to guess' : 'Guess ' + cast[selected].name;
        if (!over) {
          msgEl.className = 'banner';
          var left = cast.filter(function (p) { return !down[p.id]; }).length;
          msgEl.innerHTML = 'Your secret: <b>' + mySecret.name + '</b> · ' + left +
            ' suspects still standing · computer has <b>' + aiPool.length + '</b> left.';
        }
      }

      msgEl = GF.el('div', { class: 'banner' });
      log = GF.makeLog();
      facesEl = GF.el('div', { class: 'faces' });
      qSel = GF.el('select', {});
      QUESTIONS.forEach(function (q, i) { qSel.appendChild(GF.el('option', { value: i, text: q.t })); });
      guessBtn = GF.btn('Guess', guess, 'warn');

      root.appendChild(msgEl);
      root.appendChild(GF.panel([
        GF.el('div', { class: 'h2', text: 'Your turn' }),
        GF.el('div', { class: 'row' }, [qSel, GF.btn('Ask', ask), guessBtn]),
        GF.el('div', { class: 'muted', text: 'Tap a face once to select it, twice to flip it down.' })
      ]));
      root.appendChild(GF.panel([facesEl]));
      root.appendChild(GF.panel([GF.el('div', { class: 'h2', text: 'Game log' }), log.node,
        GF.el('div', { class: 'row', style: 'margin-top:10px' }, [GF.btn('New game', newGame, 'alt')])]));

      newGame();
    }
  });
})();
