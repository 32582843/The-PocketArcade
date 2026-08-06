/* Life Path — an original spin-and-move life journey board game for 1 player vs. 2 computer rivals.
   Pick a start, spin the wheel, ride out the ups and downs, retire with the biggest fortune. */
(function () {
  'use strict';

  var CAREERS = [
    { n: 'Engineer', pay: 70 }, { n: 'Teacher', pay: 50 }, { n: 'Chef', pay: 45 },
    { n: 'Doctor', pay: 110 }, { n: 'Artist', pay: 40 }, { n: 'Pilot', pay: 85 },
    { n: 'Vet', pay: 65 }, { n: 'Coder', pay: 90 }, { n: 'Farmer', pay: 55 }
  ];
  var HOUSES = [
    { n: 'Tiny Cabin', cost: 60, sell: 90 }, { n: 'City Loft', cost: 120, sell: 170 },
    { n: 'Suburban Home', cost: 180, sell: 230 }, { n: 'Lakeside House', cost: 250, sell: 340 },
    { n: 'Country Estate', cost: 400, sell: 520 }
  ];
  var LIFE_EVENTS = [
    { t: 'Found a wallet and returned it — reward!', m: 15 },
    { t: 'Won the neighbourhood chili cook-off.', m: 20 },
    { t: 'Car repair. Ouch.', m: -25 },
    { t: 'Adopted a rescue dog. Vet bills.', m: -15 },
    { t: 'Tax refund arrived.', m: 30 },
    { t: 'Phone screen shattered.', m: -10 },
    { t: 'Sold old comics online.', m: 25 },
    { t: 'Surprise dentist visit.', m: -20 },
    { t: 'Side hustle paid off.', m: 40 },
    { t: 'Helped a neighbour move — free pizza only.', m: 0 },
    { t: 'Storm damage to the roof.', m: -45 },
    { t: 'Bonus at work!', m: 50 }
  ];

  function buildTrack() {
    var t = [];
    function add(kind, label) { t.push({ kind: kind, label: label }); }
    add('start', 'Start');
    for (var i = 0; i < 54; i++) {
      var r = i % 9;
      if (r === 0) add('payday', 'Pay Day');
      else if (r === 1) add('life', 'Life Event');
      else if (r === 2) add('bill', 'Bills');
      else if (r === 3) add('life', 'Life Event');
      else if (r === 4) add('house', 'House For Sale');
      else if (r === 5) add('payday', 'Pay Day');
      else if (r === 6) add('family', 'Family');
      else if (r === 7) add('life', 'Life Event');
      else add('career', 'Career Change');
    }
    add('retire', 'Retirement');
    return t;
  }

  var TRACK = buildTrack();

  GF.register({
    id: 'lifepath',
    name: 'Life Path',
    emoji: '🎡',
    tag: 'Board · 1 player',
    blurb: 'Spin the wheel, chase a career, buy a house, raise a family and retire richest.',

    start: function (root) {
      var players, cur, over, started;
      var elMsg, elBoard, elPlayers, log, elActions;

      function newGame() {
        players = [
          { name: 'You', human: true, pos: 0, cash: 100, career: null, house: null, kids: 0, done: false, color: 'var(--accent)' },
          { name: 'Bosch', human: false, pos: 0, cash: 100, career: null, house: null, kids: 0, done: false, color: 'var(--blue)' },
          { name: 'Corvin', human: false, pos: 0, cash: 100, career: null, house: null, kids: 0, done: false, color: 'var(--pink)' }
        ];
        cur = 0; over = false; started = false;
        log.clear();
        log.add('Choose how to begin: <b>College</b> costs $40k and starts you 3 spaces back, but doubles your first career pay. <b>Career now</b> starts you working straight away.');
        render();
      }

      function beginWith(choice) {
        started = true;
        var p = players[0];
        if (choice === 'college') { p.cash -= 40; p.pos = 0; p.collegeBonus = true; log.add('You went to college — smart money later.'); }
        else { log.add('You headed straight into work.'); }
        players.slice(1).forEach(function (a) {
          if (Math.random() < 0.5) { a.cash -= 40; a.collegeBonus = true; }
        });
        drawCareer(players[0], true);
        players.slice(1).forEach(function (a) { drawCareer(a, true); });
        render();
      }

      function money(n) { return (n < 0 ? '-$' : '$') + Math.abs(n) + 'k'; }

      function drawCareer(p, quiet) {
        var c = GF.pick(CAREERS);
        var pay = c.pay * (p.collegeBonus && !p.career ? 2 : 1);
        p.career = { n: c.n, pay: pay };
        if (!quiet) log.add('<b>' + p.name + '</b> switched careers → ' + c.n + ' (' + money(pay) + ' a payday)');
        else log.add('<b>' + p.name + '</b> starts as a ' + c.n + ' (' + money(pay) + ' a payday)');
      }

      function spinValue() { return 1 + GF.rnd(10); }

      function takeTurn() {
        if (over) return;
        var p = players[cur];
        if (p.done) return next();
        var n = spinValue();
        p.pos = Math.min(p.pos + n, TRACK.length - 1);
        var tile = TRACK[p.pos];
        log.add('<b>' + p.name + '</b> spun a <b>' + n + '</b> → ' + tile.label);
        resolve(p, tile);
        render();
        next();
      }

      function resolve(p, tile) {
        switch (tile.kind) {
          case 'payday':
            var pay = p.career ? p.career.pay : 30;
            p.cash += pay;
            log.add('&nbsp;&nbsp;Pay day: +' + money(pay));
            break;
          case 'bill':
            var bill = 20 + GF.rnd(5) * 10 + p.kids * 10 + (p.house ? 15 : 0);
            p.cash -= bill;
            log.add('&nbsp;&nbsp;Bills: -' + money(bill));
            break;
          case 'life':
            var e = GF.pick(LIFE_EVENTS);
            p.cash += e.m;
            log.add('&nbsp;&nbsp;' + e.t + ' ' + (e.m ? money(e.m) : ''));
            break;
          case 'house':
            var h = GF.pick(HOUSES);
            if (!p.house && p.cash >= h.cost) {
              p.house = h; p.cash -= h.cost;
              log.add('&nbsp;&nbsp;Bought the <b>' + h.n + '</b> for ' + money(h.cost) + ' (worth ' + money(h.sell) + ' at retirement)');
            } else if (p.house) {
              log.add('&nbsp;&nbsp;Already a homeowner — walked on by.');
            } else {
              log.add('&nbsp;&nbsp;Could not afford the ' + h.n + ' (' + money(h.cost) + ').');
            }
            break;
          case 'family':
            var k = 1 + (Math.random() < 0.2 ? 1 : 0);
            p.kids += k;
            log.add('&nbsp;&nbsp;Family grows by ' + k + '! (' + p.kids + ' total)');
            break;
          case 'career':
            drawCareer(p, false);
            break;
          case 'retire':
            p.done = true;
            var bonus = 50 + GF.rnd(5) * 25;
            p.cash += bonus;
            log.add('&nbsp;&nbsp;<b>' + p.name + ' retires!</b> Retirement bonus ' + money(bonus));
            break;
        }
        if (p.cash < 0) { log.add('&nbsp;&nbsp;<span class="small">' + p.name + ' is in the red — a loan covers it, with interest.</span>'); }
      }

      function worth(p) {
        return p.cash + (p.house ? p.house.sell : 0) + p.kids * 25;
      }

      function next() {
        if (players.every(function (p) { return p.done; })) return finish();
        do { cur = (cur + 1) % players.length; } while (players[cur].done);
        render();
        if (!players[cur].human) setTimeout(takeTurn, 700);
      }

      function finish() {
        over = true;
        var sorted = players.slice().sort(function (a, b) { return worth(b) - worth(a); });
        var you = players[0];
        var win = sorted[0] === you;
        if (win) GF.save('life_w', GF.load('life_w', 0) + 1);
        GF.best('life_worth', worth(you), false);
        elMsg.className = 'banner ' + (win ? 'win' : 'lose');
        elMsg.innerHTML = (win ? '🏆 You retire richest!' : '🏁 ' + sorted[0].name + ' retires richest.') +
          '<br>' + sorted.map(function (p) { return p.name + ': ' + money(worth(p)); }).join(' · ') +
          '<br><span class="small">Your best ever: ' + money(GF.load('best_life_worth', 0)) + '</span>';
        render();
      }

      function render() {
        GF.clear(elPlayers);
        players.forEach(function (p, i) {
          elPlayers.appendChild(GF.el('div', { class: 'panel', style: 'margin:0;border-left:4px solid ' + p.color }, [
            GF.el('div', { class: 'name', html: '<b>' + p.name + '</b>' + (i === cur && !over ? ' ⬅' : '') + (p.done ? ' 🏁' : '') }),
            GF.el('div', { class: 'muted', html: money(p.cash) + ' · ' + (p.career ? p.career.n : 'no job') +
              ' · ' + (p.house ? p.house.n : 'renting') + ' · 👶 ' + p.kids }),
            GF.el('div', { class: 'muted small', text: 'Space ' + p.pos + ' of ' + (TRACK.length - 1) })
          ]));
        });

        GF.clear(elBoard);
        var startIdx = Math.max(0, Math.min.apply(null, players.map(function (p) { return p.pos; })) - 1);
        for (var i = startIdx; i < Math.min(TRACK.length, startIdx + 14); i++) {
          var here = players.filter(function (p) { return p.pos === i; });
          elBoard.appendChild(GF.el('div', {
            class: 'cell', style: 'min-width:78px;height:56px;flex-direction:column;font-size:10px;font-weight:600' +
              (here.length ? ';border-color:var(--accent2)' : '')
          }, [
            GF.el('div', { text: TRACK[i].label }),
            GF.el('div', { text: here.map(function (p) { return p.human ? '🔵' : '⚪'; }).join('') || '' })
          ]));
        }

        GF.clear(elActions);
        if (!started) {
          elActions.appendChild(GF.el('div', { class: 'row' }, [
            GF.btn('🎓 College', function () { beginWith('college'); }),
            GF.btn('💼 Career now', function () { beginWith('career'); }, 'alt')
          ]));
        } else if (!over) {
          elActions.appendChild(GF.el('div', { class: 'row' }, [
            GF.el('button', {
              class: 'btn', text: cur === 0 ? '🎡 Spin!' : players[cur].name + ' is spinning…',
              disabled: cur === 0 ? null : 'disabled', onclick: takeTurn
            })
          ]));
        } else {
          elActions.appendChild(GF.btn('Play again', newGame, 'alt'));
        }

        if (!over && started) {
          elMsg.className = 'banner';
          elMsg.innerHTML = 'Retirement is space <b>' + (TRACK.length - 1) + '</b>. Net worth = cash + house value + 25k per child.';
        } else if (!started) {
          elMsg.className = 'banner';
          elMsg.innerHTML = 'Pick your start to begin.';
        }
      }

      elMsg = GF.el('div', { class: 'banner' });
      elPlayers = GF.el('div', { class: 'grid' });
      elBoard = GF.el('div', { class: 'row scroll-x', style: 'flex-wrap:nowrap' });
      elActions = GF.el('div', {});
      log = GF.makeLog();

      root.appendChild(elMsg);
      root.appendChild(GF.panel([elActions]));
      root.appendChild(GF.panel([GF.el('div', { class: 'h2', text: 'Players' }), elPlayers]));
      root.appendChild(GF.panel([GF.el('div', { class: 'h2', text: 'The road ahead' }), elBoard]));
      root.appendChild(GF.panel([GF.el('div', { class: 'h2', text: 'Life log' }), log.node,
        GF.el('div', { class: 'row', style: 'margin-top:10px' }, [GF.btn('New game', newGame, 'alt')])]));

      newGame();
    }
  });
})();
