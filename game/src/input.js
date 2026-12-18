/* LANTERN TIDE — input.js
   One job: player intent. Mouse clicks, keyboard 1–5/Space/R/Enter/M,
   hash routes (#title #map #duel #draft #win #loss) and ?seed=. */
(function () {
  'use strict';
  var LT = (window.LT = window.LT || {});
  LT.route = 'title';

  LT.go = function (route) {
    if (window.location.hash !== '#' + route) window.location.hash = route;
    else LT.render(route);
  };

  function startDuel(opts) {
    LT.newDuel(opts);
    LT.sound('deal');
    LT.go('duel');
    LT.render('duel');
  }
  LT.startDuel = startDuel;

  function afterDuelAction() {
    var s = LT.duel;
    LT.render('duel');
    if (s && (s.phase === 'won' || s.phase === 'lost')) {
      LT.sound(s.phase === 'won' ? 'win' : 'loss');
      if (s.phase === 'won') {
        if (s.harbourIndex != null) LT.clearHarbour(s.harbourIndex);
        LT.draftState = {
          offers: LT.draftOffers(s.seed + ':draft:' + s.turn, s.harbourIndex != null && LT.HARBOURS[s.harbourIndex].isKeeper),
          harbourName: s.harbourName
        };
      } else { LT.save.losses += 1; LT.persist(); }
      window.setTimeout(function () { LT.go(s.phase === 'won' ? 'win' : 'loss'); }, LT.save.settings.reduceMotion ? 60 : 900);
    }
  }

  var ACTIONS = {
    'goto': function (el) { LT.sound('click'); LT.go(el.getAttribute('data-route')); },
    'toggle': function (el) { LT.toggleSetting(el.getAttribute('data-setting')); LT.sound('click'); LT.render(LT.route); },
    'difficulty': function (el) {
      LT.save.difficulty = el.getAttribute('data-diff'); LT.persist(); LT.sound('click'); LT.render(LT.route);
    },
    'quick': function () {
      startDuel({ seed: LT.seedParam || ('quick-' + Date.now()), keeperId: 'cinder', harbourIndex: 15, mode: 'quick' });
    },
    'daily': function () {
      var seed = LT.dailySeed();
      var keeper = LT.dailyKeeper(seed);
      startDuel({ seed: seed, keeperId: keeper.id, mode: 'daily' });
    },
    'harbour': function (el) {
      var idx = Number(el.getAttribute('data-index'));
      var h = LT.HARBOURS[idx];
      if (!h || LT.harbourState(idx) === 'locked') { LT.sound('error'); return; }
      startDuel({ seed: (LT.seedParam || 'campaign') + ':harbour-' + idx, keeperId: h.keeperId, harbourIndex: idx, mode: 'campaign' });
    },
    'card': function (el) {
      var idx = Number(el.getAttribute('data-index'));
      var was = LT.duel && LT.duel.selected.indexOf(idx) >= 0;
      LT.toggleSelect(idx);
      LT.sound(was ? 'deselect' : 'select');
      LT.render('duel');
    },
    'play': function () {
      var pv = LT.playSelected();
      if (!pv) { LT.sound('error'); return; }
      if (pv.error) { LT.sound('error'); LT.render('duel'); return; }
      LT.sound(pv.interrupt ? 'interrupt' : pv.combos.length ? 'combo' : pv.guard && !pv.damage ? 'guard' : 'play');
      shakeFoe();
      afterDuelAction();
    },
    'redraw': function () {
      if (LT.redraw()) { LT.sound('redraw'); LT.render('duel'); } else LT.sound('error');
    },
    'endturn': function () {
      var before = LT.duel ? LT.duel.player.life : 0;
      LT.endTurn();
      LT.sound(LT.duel && LT.duel.player.life < before ? 'hurt' : 'deal');
      shakePlayer();
      afterDuelAction();
    },
    'draft-pick': function (el) {
      var offers = LT.draftState ? LT.draftState.offers : LT.draftOffers('showcase-draft', true);
      var card = offers[Number(el.getAttribute('data-index'))];
      if (card) { LT.addToDeck(card); LT.sound('draft'); }
      LT.draftState = null;
      LT.go('map');
    },
    'retry': function () {
      var s = LT.duel;
      startDuel({ seed: (s ? s.seed : 'retry') + ':retry-' + Date.now(),
                  keeperId: s ? s.keeper.id : 'cinder',
                  harbourIndex: s ? s.harbourIndex : 15, mode: s ? s.mode : 'campaign' });
    }
  };

  function shake(selector) {
    if (LT.save.settings.reduceMotion) return;
    window.setTimeout(function () {
      var el = document.querySelector(selector);
      if (el) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }
    }, 30);
  }
  function shakeFoe() { shake('.foe-fighter'); }
  function shakePlayer() { shake('.player-fighter'); }

  document.addEventListener('click', function (ev) {
    var el = ev.target.closest ? ev.target.closest('[data-action]') : null;
    if (!el || el.disabled) return;
    var fn = ACTIONS[el.getAttribute('data-action')];
    if (fn) fn(el, ev);
  });

  document.addEventListener('keydown', function (ev) {
    if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
    var key = ev.key;
    if (key === 'm' || key === 'M') { LT.go('map'); return; }
    if (LT.route !== 'duel') return;
    if (key >= '1' && key <= '7') {
      var idx = Number(key) - 1;
      if (LT.duel && idx < LT.duel.player.hand.length) {
        LT.toggleSelect(idx); LT.sound('select'); LT.render('duel');
      }
    } else if (key === ' ' || key === 'Spacebar') {
      ev.preventDefault(); ACTIONS.play();
    } else if (key === 'Enter') {
      ev.preventDefault(); ACTIONS.endturn();
    } else if (key === 'r' || key === 'R') {
      ACTIONS.redraw();
    }
  });

  window.addEventListener('hashchange', function () {
    var route = (window.location.hash || '#title').replace('#', '');
    if (route === 'duel' && !LT.duel) LT.stageShowcaseDuel(LT.seedParam || 'showcase');
    if (route === 'draft' && !LT.draftState) {
      LT.draftState = { offers: LT.draftOffers((LT.seedParam || 'showcase') + '-draft', true), harbourName: 'Cinder’s Rest' };
    }
    LT.render(route);
  });
})();
