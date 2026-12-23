/* Pocket Arcade // Night City Edition — offline app shell + shared game helpers. */
(function () {
  'use strict';
  var games = [];
  var stage = null, menu = null, backBtn = null, titleEl = null;
  var current = null;
  var favorites = [];
  var activeCategory = 'all';
  var favoritesOnly = false;

  var GF = {
    register: function (g) { games.push(g); },
    el: function (tag, props, kids) {
      var n = document.createElement(tag);
      props = props || {};
      Object.keys(props).forEach(function (k) {
        if (k === 'class') n.className = props[k];
        else if (k === 'html') n.innerHTML = props[k];
        else if (k === 'text') n.textContent = props[k];
        else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), props[k]);
        else if (props[k] !== null && props[k] !== undefined) n.setAttribute(k, props[k]);
      });
      (kids || []).forEach(function (c) { if (c) n.appendChild(c); });
      return n;
    },
    clear: function (n) { while (n.firstChild) n.removeChild(n.firstChild); return n; },
    btn: function (label, fn, cls) {
      return GF.el('button', { class: 'btn ' + (cls || ''), onclick: fn, text: label });
    },
    panel: function (kids, cls) { return GF.el('div', { class: 'panel ' + (cls || '') }, kids); },
    rnd: function (n) { return Math.floor(Math.random() * n); },
    pick: function (a) { return a[GF.rnd(a.length)]; },
    shuffle: function (a) {
      for (var i = a.length - 1; i > 0; i--) { var j = GF.rnd(i + 1); var t = a[i]; a[i] = a[j]; a[j] = t; }
      return a;
    },
    range: function (n) { var o = []; for (var i = 0; i < n; i++) o.push(i); return o; },
    save: function (k, v) { try { localStorage.setItem('pa_' + k, JSON.stringify(v)); } catch (e) {} },
    load: function (k, d) {
      try { var v = localStorage.getItem('pa_' + k); return v === null ? d : JSON.parse(v); }
      catch (e) { return d; }
    },
    best: function (key, value, lowerIsBetter) {
      var cur = GF.load('best_' + key, null);
      if (cur === null || (lowerIsBetter ? value < cur : value > cur)) { GF.save('best_' + key, value); return true; }
      return false;
    },
    makeLog: function () {
      var box = GF.el('div', { class: 'log' });
      return {
        node: box,
        add: function (html) {
          var line = GF.el('div', { html: html });
          box.insertBefore(line, box.firstChild);
        },
        clear: function () { GF.clear(box); }
      };
    },
    open: function (id) {
      var g = games.filter(function (x) { return x.id === id; })[0];
      if (!g) return;
      GF.closeGame();
      current = g;
      titleEl.textContent = g.name;
      menu.hidden = true; stage.hidden = false; backBtn.hidden = false;
      GF.clear(stage);
      var recent = GF.load('recent', []);
      recent = [id].concat(recent.filter(function (x) { return x !== id; })).slice(0, 6);
      GF.save('recent', recent);
      try { current.cleanup = g.start(stage) || null; }
      catch (e) {
        stage.appendChild(GF.el('div', { class: 'banner lose', text: 'That game hit a snag: ' + e.message }));
      }
      location.hash = '#' + id;
      window.scrollTo(0, 0);
    },
    closeGame: function () {
      if (current && typeof current.cleanup === 'function') { try { current.cleanup(); } catch (e) {} }
      current = null;
    },
    home: function () {
      GF.closeGame();
      GF.clear(stage);
      stage.hidden = true; menu.hidden = false; backBtn.hidden = true;
      titleEl.innerHTML = '<span class="brand-mark">PA</span> POCKET ARCADE <span class="edition">// NIGHT CITY</span>';
      if (location.hash) history.replaceState(null, '', location.pathname);
      renderGames();
    }
  };

  function categoryOf(game) {
    var t = (game.tag || '').toLowerCase();
    if (t.indexOf('arcade') >= 0) return 'arcade';
    if (t.indexOf('board') >= 0) return 'board';
    if (t.indexOf('brain') >= 0) return 'brain';
    if (t.indexOf('card') >= 0) return 'cards';
    if (t.indexOf('deduction') >= 0) return 'deduction';
    if (t.indexOf('strategy') >= 0) return 'strategy';
    return 'other';
  }

  function renderGames() {
    var grid = document.getElementById('grid');
    if (!grid) return;
    GF.clear(grid);
    var query = (document.getElementById('searchInput').value || '').trim().toLowerCase();
    var shown = games.filter(function (g) {
      var matchesText = !query || [g.name, g.blurb, g.tag].join(' ').toLowerCase().indexOf(query) >= 0;
      var matchesCategory = activeCategory === 'all' || categoryOf(g) === activeCategory;
      var matchesFavorite = !favoritesOnly || favorites.indexOf(g.id) >= 0;
      return matchesText && matchesCategory && matchesFavorite;
    });
    shown.forEach(function (g, i) {
      var tile = GF.el('article', { class: 'tile', style: '--tile-index:' + i });
      var main = GF.el('button', { class: 'tile-main', type: 'button', onclick: function () { GF.open(g.id); }, 'aria-label': 'Play ' + g.name }, [
        GF.el('span', { class: 'tile-emoji', text: g.emoji || '🎮' }),
        GF.el('span', { class: 'tile-name', text: g.name }),
        GF.el('span', { class: 'tile-blurb', text: g.blurb || '' }),
        GF.el('span', { class: 'tile-tag', text: g.tag || 'GAME' }),
        GF.el('span', { class: 'tile-play', text: 'LAUNCH GAME ↗' })
      ]);
      var isFav = favorites.indexOf(g.id) >= 0;
      var fav = GF.el('button', {
        class: 'favorite-btn' + (isFav ? ' is-favorite' : ''),
        type: 'button',
        title: isFav ? 'Remove from favorites' : 'Add to favorites',
        'aria-label': isFav ? 'Remove ' + g.name + ' from favorites' : 'Add ' + g.name + ' to favorites',
        'aria-pressed': String(isFav),
        onclick: function () {
          if (favorites.indexOf(g.id) >= 0) favorites = favorites.filter(function (x) { return x !== g.id; });
          else favorites.push(g.id);
          GF.save('favorites', favorites);
          renderGames();
        },
        text: isFav ? '★' : '☆'
      });
      tile.appendChild(main);
      tile.appendChild(fav);
      grid.appendChild(tile);
    });
    document.getElementById('resultCount').textContent = shown.length + (shown.length === 1 ? ' TITLE' : ' TITLES');
    document.getElementById('emptyState').hidden = shown.length !== 0;
  }

  GF.boot = function () {
    stage = document.getElementById('stage');
    menu = document.getElementById('menu');
    backBtn = document.getElementById('backBtn');
    titleEl = document.getElementById('title');
    favorites = GF.load('favorites', []);
    document.getElementById('searchInput').addEventListener('input', renderGames);
    document.getElementById('categoryFilter').addEventListener('change', function (e) {
      activeCategory = e.target.value; renderGames();
    });
    document.getElementById('favoritesOnly').addEventListener('click', function () {
      favoritesOnly = !favoritesOnly;
      this.classList.toggle('active', favoritesOnly);
      this.setAttribute('aria-pressed', String(favoritesOnly));
      this.textContent = favoritesOnly ? '★ Favorites ON' : '☆ Favorites';
      renderGames();
    });
    renderGames();
    backBtn.addEventListener('click', GF.home);
    document.getElementById('fsBtn').addEventListener('click', function () {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(function () {});
      } else if (document.exitFullscreen) { document.exitFullscreen().catch(function () {}); }
    });
    window.addEventListener('hashchange', function () {
      var id = location.hash.replace('#', '');
      if (!id) GF.home(); else if (!current || current.id !== id) GF.open(id);
    });
    var start = location.hash.replace('#', '');
    if (start) GF.open(start);
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('sw.js').catch(function () {});
      });
    }
  };
  window.GF = GF;
})();