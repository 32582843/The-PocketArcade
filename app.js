/* Pocket Arcade — tiny app shell + shared helpers. No dependencies, works offline. */
(function () {
  'use strict';

  var games = [];
  var stage = null, menu = null, backBtn = null, titleEl = null;
  var current = null;

  var GF = {
    register: function (g) { games.push(g); },

    /* ---------- DOM helpers ---------- */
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

    /* ---------- utils ---------- */
    rnd: function (n) { return Math.floor(Math.random() * n); },
    pick: function (a) { return a[GF.rnd(a.length)]; },
    shuffle: function (a) {
      for (var i = a.length - 1; i > 0; i--) { var j = GF.rnd(i + 1); var t = a[i]; a[i] = a[j]; a[j] = t; }
      return a;
    },
    range: function (n) { var o = []; for (var i = 0; i < n; i++) o.push(i); return o; },

    /* ---------- persistence (scores / best times) ---------- */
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

    /* ---------- simple log widget ---------- */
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

    /* ---------- navigation ---------- */
    open: function (id) {
      var g = games.filter(function (x) { return x.id === id; })[0];
      if (!g) return;
      GF.closeGame();
      current = g;
      titleEl.textContent = g.name;
      menu.hidden = true; stage.hidden = false; backBtn.hidden = false;
      GF.clear(stage);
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
      titleEl.textContent = 'Pocket Arcade';
      if (location.hash) history.replaceState(null, '', location.pathname);
    },

    boot: function () {
      stage = document.getElementById('stage');
      menu = document.getElementById('menu');
      backBtn = document.getElementById('backBtn');
      titleEl = document.getElementById('title');

      var grid = document.getElementById('grid');
      games.forEach(function (g) {
        grid.appendChild(GF.el('button', { class: 'tile', onclick: function () { GF.open(g.id); } }, [
          GF.el('div', { class: 'emo', text: g.emoji || '🎮' }),
          GF.el('div', { class: 'name', text: g.name }),
          GF.el('div', { class: 'blurb', text: g.blurb || '' }),
          GF.el('div', { class: 'tag', text: g.tag || '' })
        ]));
      });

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
    }
  };

  window.GF = GF;
})();
