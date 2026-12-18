/* LANTERN TIDE — main.js
   One job: boot. Read ?seed=, apply accessibility settings, stage the
   showcase duel, open the hash route, expose a small test API. */
(function () {
  'use strict';
  var LT = (window.LT = window.LT || {});

  var params = new URLSearchParams(window.location.search);
  LT.seedParam = params.get('seed') || null;

  LT.applySettings();
  /* Pre-stage a rich mid-duel so #duel (and the cover screenshot) opens on
     a real decision: combo selected, statuses live, intent to interrupt. */
  LT.stageShowcaseDuel(LT.seedParam || 'showcase');

  var route = (window.location.hash || '#title').replace('#', '');
  if (!LT.VIEWS[route]) route = 'title';
  LT.render(route);

  /* Deterministic surface for automated play-testing: same seed, same duel. */
  window.__LT = {
    version: 'lantern-tide-40-harbours-1.0',
    collection: LT.collectionSize,
    keepers: LT.KEEPERS.length,
    harbours: LT.HARBOURS.length,
    combos: LT.COMBOS.length,
    statuses: LT.STATUS_ORDER.length,
    state: function () { return LT.duel; },
    preview: function () { return LT.preview(); },
    select: function (i) { LT.toggleSelect(i); LT.render('duel'); },
    play: function () { var r = LT.playSelected(); LT.render('duel'); return r; },
    endTurn: function () { var r = LT.endTurn(); LT.render('duel'); return r; },
    redraw: function () { var r = LT.redraw(); LT.render('duel'); return r; },
    newDuel: function (opts) { var s = LT.newDuel(opts || {}); LT.render('duel'); return s; },
    go: function (r) { LT.go(r); }
  };
})();
