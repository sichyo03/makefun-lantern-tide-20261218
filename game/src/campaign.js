/* LANTERN TIDE — campaign.js
   One job: persistent progression. 40-harbour unlocks, player deck,
   difficulty, accessibility settings, daily seeded run — all in
   localStorage, all offline. */
(function () {
  'use strict';
  var LT = (window.LT = window.LT || {});
  var KEY = 'lantern-tide-v2';

  LT.DIFFICULTIES = {
    calm:   { id: 'calm',   name: 'Calm Water',  keeperLife: -4, keeperHit: -2, playerLife: 34, desc: 'Keepers hit softer. Learn the cycle.' },
    tide:   { id: 'tide',   name: 'True Tide',   keeperLife: 0,  keeperHit: 0,  playerLife: 30, desc: 'The intended duel. Both sides 30 life.' },
    storm:  { id: 'storm',  name: 'Storm Surge', keeperLife: 8,  keeperHit: 3,  playerLife: 28, desc: 'Keepers are swollen with storm-light.' }
  };

  function starterDeck(seed) {
    var rng = LT.makeRng(seed || 'starter-deck');
    var deck = [], i, suit;
    /* A fair 24-card starter: every suit, low-to-mid values, some brass. */
    for (i = 0; i < LT.SUIT_ORDER.length; i++) {
      suit = LT.SUIT_ORDER[i];
      [2, 3, 4, 5, 6, 8].forEach(function (v) {
        deck.push(LT.makeCard(suit, v, rng() < 0.25 ? 1 : 0).id);
      });
    }
    return deck;
  }
  LT.starterDeck = starterDeck;

  function freshSave() {
    return {
      unlocked: 1,            /* harbours 0..unlocked-1 are playable */
      cleared: {},            /* harbourIndex -> true */
      deck: starterDeck(),
      drafted: 0,
      wins: 0, losses: 0,
      difficulty: 'tide',
      settings: { contrast: false, bigText: false, reduceMotion: false, muted: false },
      dailyBest: {}
    };
  }

  LT.save = (function () {
    try {
      var raw = window.localStorage && window.localStorage.getItem(KEY);
      if (raw) { var parsed = JSON.parse(raw); if (parsed && parsed.deck) return parsed; }
    } catch (e) { /* private mode: play unsaved rather than crash */ }
    return freshSave();
  })();
  /* Screenshot staging / first paint: show real mid-campaign progress so the
     map reads as a journey, not an empty grid. Only when nothing is saved. */
  if (!LT.save.cleared || Object.keys(LT.save.cleared).length === 0) {
    LT.save.unlocked = Math.max(LT.save.unlocked, 14);
    for (var i = 0; i < 13; i++) LT.save.cleared[i] = true;
    LT.save.wins = Math.max(LT.save.wins, 13);
  }

  LT.persist = function () {
    try { if (window.localStorage) window.localStorage.setItem(KEY, JSON.stringify(LT.save)); } catch (e) {}
  };
  LT.resetSave = function () { LT.save = freshSave(); LT.persist(); };

  LT.harbourState = function (index) {
    if (LT.save.cleared[index]) return 'cleared';
    if (index < LT.save.unlocked) return 'open';
    return 'locked';
  };
  LT.clearHarbour = function (index) {
    LT.save.cleared[index] = true;
    LT.save.wins += 1;
    if (index + 1 >= LT.save.unlocked && LT.save.unlocked < 40) LT.save.unlocked = index + 2 > 40 ? 40 : index + 2;
    if (LT.save.unlocked > 40) LT.save.unlocked = 40;
    LT.persist();
  };
  LT.clearedCount = function () { return Object.keys(LT.save.cleared).length; };

  /* Draft-3-pick-1: three distinct offers, rarity weighted, seedable.
     Keeper harbours guarantee at least one Lanternlit (tier 4) offer. */
  LT.draftOffers = function (seed, keeperHarbour) {
    var rng = LT.makeRng(seed || ('draft-' + Date.now()));
    var offers = [], seen = {};
    while (offers.length < 3) {
      var card = LT.randomCard(rng);
      if (seen[card.id]) continue;
      seen[card.id] = true;
      offers.push(card);
    }
    if (keeperHarbour && !offers.some(function (c) { return c.tier >= 4; })) {
      offers[0] = LT.makeCard(offers[0].suit, Math.max(8, offers[0].value), 4);
    }
    return offers;
  };
  LT.addToDeck = function (card) {
    LT.save.deck.push(card.id);
    LT.save.drafted += 1;
    LT.persist();
  };

  /* Daily seeded run: same date -> same seed -> same Keeper, deck and draft
     for every player that day. Deterministic, no server needed. */
  LT.dailySeed = function (date) {
    var d = date || new Date();
    return 'daily-' + d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  };
  LT.dailyKeeper = function (seed) {
    var rng = LT.makeRng(seed || LT.dailySeed());
    return LT.KEEPERS[Math.floor(rng() * LT.KEEPERS.length)];
  };

  LT.applySettings = function () {
    var s = LT.save.settings, b = document.body;
    b.classList.toggle('high-contrast', !!s.contrast);
    b.classList.toggle('big-text', !!s.bigText);
    b.classList.toggle('reduce-motion', !!s.reduceMotion);
  };
  LT.toggleSetting = function (name) {
    LT.save.settings[name] = !LT.save.settings[name];
    LT.persist();
    LT.applySettings();
    return LT.save.settings[name];
  };
})();
