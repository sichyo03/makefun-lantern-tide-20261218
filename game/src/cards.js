/* LANTERN TIDE — cards.js
   One job: the card data. Seeded RNG, 4 shape-suits, 6 rarity tiers,
   the full 288-card collection, 8 named combos, 10 statuses. */
(function () {
  'use strict';
  var LT = (window.LT = window.LT || {});

  /* ---------- deterministic seeded RNG (mulberry32 over a string hash) ---------- */
  function hashSeed(str) {
    var h = 2166136261 >>> 0;
    str = String(str == null ? 'lantern-tide' : str);
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function makeRng(seed) {
    var a = hashSeed(seed);
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  LT.hashSeed = hashSeed;
  LT.makeRng = makeRng;
  LT.shuffle = function (arr, rng) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rng() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  };
  LT.pick = function (arr, rng) { return arr[Math.floor(rng() * arr.length)]; };

  /* ---------- 4 shape-suits: colour AND shape, never colour alone ---------- */
  /* Cycle: Ember > Leaf > Tide > Ember. Stone is neutral and grants guard. */
  LT.SUITS = {
    ember: { id: 'ember', name: 'Ember', shape: '▲', colour: '#ff7a1a', deep: '#8a3400', beats: 'leaf',  verb: 'burns',  noun: 'Cinder',  status: 'burn' },
    tide:  { id: 'tide',  name: 'Tide',  shape: '●', colour: '#1e9bff', deep: '#063f73', beats: 'ember', verb: 'douses', noun: 'Wave',    status: 'soak' },
    leaf:  { id: 'leaf',  name: 'Leaf',  shape: '◆', colour: '#25c05e', deep: '#0a4d26', beats: 'tide',  verb: 'roots',  noun: 'Thorn',   status: 'root' },
    stone: { id: 'stone', name: 'Stone', shape: '■', colour: '#a55eea', deep: '#3d1470', beats: null,    verb: 'petrifies', noun: 'Bastion', status: 'petrify' }
  };
  LT.SUIT_ORDER = ['ember', 'tide', 'leaf', 'stone'];
  LT.beats = function (a, b) { return !!(LT.SUITS[a] && LT.SUITS[a].beats === b); };

  /* ---------- 6 rarity tiers, each a named variant family ---------- */
  LT.RARITIES = [
    { tier: 0, name: 'Driftwood',   short: 'DRIFT',  frame: '#9c7a52', bonus: 0, weight: 40 },
    { tier: 1, name: 'Brassbound',  short: 'BRASS',  frame: '#c9973f', bonus: 1, weight: 27 },
    { tier: 2, name: 'Silverglass', short: 'SILVER', frame: '#b9c9d6', bonus: 2, weight: 16 },
    { tier: 3, name: 'Stormforged', short: 'STORM',  frame: '#4fc3d9', bonus: 3, weight: 9 },
    { tier: 4, name: 'Lanternlit',  short: 'LANTERN',frame: '#ffb52e', bonus: 4, weight: 5 },
    { tier: 5, name: 'Mythic',      short: 'MYTHIC', frame: '#ff4fd8', bonus: 6, weight: 3 }
  ];

  /* Value names 1..12 give every card a readable identity beyond its number. */
  LT.VALUE_NAMES = ['', 'Spark', 'Pair of Gulls', 'Triad Bell', 'Four Winds', 'High Lantern',
    'Sixth Bell', 'Seven Sisters', 'Harbour Gate', 'Nine Lanterns', 'Ten Tides', 'Keeper’s Key', 'The Great Light'];

  function costFor(value, tier) { return value <= 3 ? 0 : value <= 6 ? 1 : value <= 9 ? 2 : 3; }
  function effectFor(suit, value, tier) {
    var s = LT.SUITS[suit];
    if (suit === 'stone') return 'Guard +' + (2 + Math.floor(value / 3) + tier) + ' · Petrify 1';
    if (value >= 10) return 'Hit ' + value + ' · ' + cap(s.status) + ' 2 · draw 1';
    if (value >= 7) return 'Hit ' + value + ' · ' + cap(s.status) + ' 2';
    if (value >= 4) return 'Hit ' + value + ' · ' + cap(s.status) + ' 1';
    return 'Hit ' + value + ' · cheap combo fuel';
  }
  function cap(x) { return x.charAt(0).toUpperCase() + x.slice(1); }
  LT.cap = cap;

  /* ---------- THE 288-CARD COLLECTION: 4 suits × 12 values × 6 rarities ---------- */
  LT.COLLECTION = [];
  LT.SUIT_ORDER.forEach(function (suitId) {
    for (var v = 1; v <= 12; v++) {
      LT.RARITIES.forEach(function (r) {
        LT.COLLECTION.push({
          id: suitId + '-' + v + '-t' + r.tier,
          suit: suitId, value: v, tier: r.tier, rarity: r.name,
          name: r.name + ' ' + LT.SUITS[suitId].noun + ' ' + v,
          title: LT.VALUE_NAMES[v],
          cost: costFor(v, r.tier),
          power: v + r.bonus,
          effect: effectFor(suitId, v, r.tier)
        });
      });
    }
  });
  LT.collectionSize = LT.COLLECTION.length; /* 288 */
  LT.cardById = function (id) {
    for (var i = 0; i < LT.COLLECTION.length; i++) if (LT.COLLECTION[i].id === id) return LT.COLLECTION[i];
    return LT.COLLECTION[0];
  };
  LT.makeCard = function (suit, value, tier) { return LT.cardById(suit + '-' + value + '-t' + (tier || 0)); };

  /* Weighted rarity draw so Mythics feel mythic in decks and drafts. */
  LT.drawRarity = function (rng) {
    var total = 0, i;
    for (i = 0; i < LT.RARITIES.length; i++) total += LT.RARITIES[i].weight;
    var roll = rng() * total;
    for (i = 0; i < LT.RARITIES.length; i++) { roll -= LT.RARITIES[i].weight; if (roll <= 0) return i; }
    return 0;
  };
  LT.randomCard = function (rng) {
    return LT.makeCard(LT.pick(LT.SUIT_ORDER, rng), 1 + Math.floor(rng() * 12), LT.drawRarity(rng));
  };

  /* ---------- 10 statuses: icon + counter + plain-language rule ---------- */
  LT.STATUSES = {
    burn:    { id: 'burn',    name: 'Burn',    icon: '🔥', colour: '#ff7a1a', desc: 'Takes 2 damage at turn start per stack, then loses 1 stack.' },
    soak:    { id: 'soak',    name: 'Soak',    icon: '💧', colour: '#1e9bff', desc: 'Ember hits deal +2; charge intents fizzle.' },
    root:    { id: 'root',    name: 'Root',    icon: '🌿', colour: '#25c05e', desc: 'Cannot gain guard; attack intent weakened by 3.' },
    petrify: { id: 'petrify', name: 'Petrify', icon: '🗿', colour: '#a55eea', desc: 'Next intent is skipped entirely at 2+ stacks.' },
    chill:   { id: 'chill',   name: 'Chill',   icon: '❄️', colour: '#7fe3ff', desc: 'Costs 1 extra energy on the next card played.' },
    spark:   { id: 'spark',   name: 'Spark',   icon: '⚡', colour: '#ffd92e', desc: 'Next hit chains +3 damage to the Keeper.' },
    bloom:   { id: 'bloom',   name: 'Bloom',   icon: '🌸', colour: '#ff8fc7', desc: 'Heals 2 life at turn start per stack.' },
    guard:   { id: 'guard',   name: 'Guard',   icon: '🛡️', colour: '#b9c9d6', desc: 'Blocks damage point-for-point until spent.' },
    charge:  { id: 'charge',  name: 'Charge',  icon: '🔋', colour: '#ffb52e', desc: 'Next attack intent hits +4 harder. Interrupt it!' },
    curse:   { id: 'curse',   name: 'Curse',   icon: '🌑', colour: '#8e6cc8', desc: 'Combos score half bonus while cursed.' }
  };
  LT.STATUS_ORDER = Object.keys(LT.STATUSES);

  /* ---------- 8 named combos: cards combine more than one way ---------- */
  LT.COMBOS = [
    { id: 'pair',      name: 'Pair of Lanterns', icon: '🏮🏮', bonus: 3,  desc: 'Two cards of equal value: +3 damage.' },
    { id: 'triple',    name: 'Triple Tide',      icon: '🌊🌊🌊', bonus: 7,  desc: 'Three cards of equal value: +7 damage, draw 1.' },
    { id: 'harbour',   name: 'Full Harbour',     icon: '⚓', bonus: 10, desc: 'A triple plus a pair (5 cards): +10 damage, heal 3.' },
    { id: 'rainbow',   name: 'Rainbow Reef',     icon: '🌈', bonus: 5,  desc: 'Three different suits: +5 damage, apply each suit status.' },
    { id: 'stonewall', name: 'Stonewall',        icon: '🧱', bonus: 0,  desc: 'Two or more Stone ■: guard doubled.' },
    { id: 'chain',     name: 'Ember Chain',      icon: '⛓️', bonus: 4,  desc: 'Three consecutive values (e.g. 4-5-6): +4 damage.' },
    { id: 'flush',     name: 'Lantern Flush',    icon: '🪔', bonus: 6,  desc: 'Four cards of one suit: +6 damage, that status ×2.' },
    { id: 'mirror',    name: 'Mirror Moons',     icon: '🌙🌙', bonus: 4,  desc: 'Equal values in suits that beat each other’s prey: +4, cleanse 1 status.' }
  ];
  LT.comboById = function (id) {
    for (var i = 0; i < LT.COMBOS.length; i++) if (LT.COMBOS[i].id === id) return LT.COMBOS[i];
    return null;
  };

  /* Detect every combo present in a selection. Pure function: used for the
     live preview panel AND for resolving the play, so preview never lies. */
  LT.detectCombos = function (cards) {
    var found = [];
    if (!cards || cards.length < 2) return found;
    var byValue = {}, bySuit = {}, i, c;
    for (i = 0; i < cards.length; i++) {
      c = cards[i];
      (byValue[c.value] = byValue[c.value] || []).push(c);
      (bySuit[c.suit] = bySuit[c.suit] || []).push(c);
    }
    var values = Object.keys(byValue).map(Number);
    var suits = Object.keys(bySuit);
    var hasTriple = values.some(function (v) { return byValue[v].length >= 3; });
    var pairCount = values.filter(function (v) { return byValue[v].length >= 2; }).length;
    if (hasTriple && pairCount >= 2 && cards.length >= 5) found.push('harbour');
    else if (hasTriple) found.push('triple');
    else if (pairCount >= 1) found.push('pair');
    if (suits.length >= 3) found.push('rainbow');
    if ((bySuit.stone || []).length >= 2) found.push('stonewall');
    var uniq = values.slice().sort(function (a, b) { return a - b; });
    for (i = 0; i + 2 < uniq.length; i++) {
      if (uniq[i + 1] === uniq[i] + 1 && uniq[i + 2] === uniq[i] + 2) { found.push('chain'); break; }
    }
    if (suits.some(function (s) { return bySuit[s].length >= 4; })) found.push('flush');
    var mirror = values.some(function (v) {
      var g = byValue[v];
      return g.length >= 2 && g.some(function (a) { return g.some(function (b) { return LT.beats(a.suit, b.suit); }); });
    });
    if (mirror) found.push('mirror');
    return found;
  };
})();
