/* LANTERN TIDE — rules.js
   One job: the duel itself. Turn state, selection preview (combos +
   INTERRUPT), playing cards, Keeper intents, status ticks, win/loss.
   Rendering lives in render.js; this file never touches the DOM. */
(function () {
  'use strict';
  var LT = (window.LT = window.LT || {});

  function blankStatuses() { var o = {}; LT.STATUS_ORDER.forEach(function (s) { o[s] = 0; }); return o; }
  LT.blankStatuses = blankStatuses;

  function buildDeck(seed, cardIds) {
    var rng = LT.makeRng(seed + ':deck');
    var cards = cardIds.map(function (id) { return LT.cardById(id); });
    /* Pad thin decks with seeded collection cards so a duel never starves. */
    while (cards.length < 24) cards.push(LT.randomCard(rng));
    return LT.shuffle(cards, rng);
  }

  /* Create a duel. opts: {seed, keeperId, harbourIndex, difficulty, mode} */
  LT.newDuel = function (opts) {
    opts = opts || {};
    var seed = opts.seed || 'lantern-tide';
    var keeper = LT.keeperById(opts.keeperId || 'cinder');
    var diff = LT.DIFFICULTIES[opts.difficulty || LT.save.difficulty] || LT.DIFFICULTIES.tide;
    var harbour = typeof opts.harbourIndex === 'number' ? LT.HARBOURS[opts.harbourIndex] : null;
    var rng = LT.makeRng(seed + ':duel');
    var deck = buildDeck(seed, LT.save.deck);
    var state = {
      seed: seed, mode: opts.mode || 'campaign',
      harbourIndex: harbour ? harbour.index : null,
      harbourName: harbour ? harbour.name : 'Quick Duel',
      keeper: keeper, difficulty: diff,
      turn: 1, phase: 'player', /* player | keeper | won | lost */
      player: { life: diff.playerLife, maxLife: diff.playerLife, energy: 3, maxEnergy: 3,
                hand: [], deck: deck, discard: [], statuses: blankStatuses(), redrawUsed: false },
      foe: { life: keeper.life + diff.keeperLife + (harbour ? harbour.lifeBonus : 0),
             maxLife: keeper.life + diff.keeperLife + (harbour ? harbour.lifeBonus : 0),
             hand: [], statuses: blankStatuses(), intentIndex: 0, intent: null, charged: false },
      selected: [], log: [], lastEvent: '', interrupts: 0, combosPlayed: 0, damageDealt: 0
    };
    state.foe.intent = keeper.deck[0];
    for (var i = 0; i < 5; i++) { drawCard(state, 'player'); drawCard(state, 'foe'); }
    log(state, '🏮 ' + keeper.name + ' lights the harbour. Intent is face-up: counter its suit to INTERRUPT.');
    LT.duel = state;
    return state;
  };

  function log(state, msg) { state.log.unshift(msg); if (state.log.length > 6) state.log.pop(); state.lastEvent = msg; }
  LT.duelLog = log;

  function drawCard(state, who) {
    var p = state.player;
    if (who === 'foe') {
      var rng = LT.makeRng(state.seed + ':foe:' + state.turn + ':' + state.foe.hand.length + ':' + state.foe.life);
      var suit = rng() < 0.55 ? state.keeper.suit : LT.pick(LT.SUIT_ORDER, rng);
      state.foe.hand.push(LT.makeCard(suit, 2 + Math.floor(rng() * 10), LT.drawRarity(rng)));
      if (state.foe.hand.length > 5) state.foe.hand.shift();
      return;
    }
    if (!p.deck.length) { p.deck = LT.shuffle(p.discard, LT.makeRng(state.seed + ':reshuffle:' + state.turn)); p.discard = []; }
    if (p.deck.length && p.hand.length < 7) p.hand.push(p.deck.pop());
  }
  LT.drawCard = drawCard;

  /* ---- selection + preview: the decision surface of every hand ---- */
  LT.toggleSelect = function (index) {
    var s = LT.duel; if (!s || s.phase !== 'player') return;
    var at = s.selected.indexOf(index);
    if (at >= 0) s.selected.splice(at, 1); else if (index < s.player.hand.length) s.selected.push(index);
  };
  LT.selectedCards = function () {
    var s = LT.duel; if (!s) return [];
    return s.selected.map(function (i) { return s.player.hand[i]; }).filter(Boolean);
  };

  /* Preview exactly what committing the selection would do — damage, guard,
     statuses, combos, INTERRUPT — before a single card leaves the hand. */
  LT.preview = function (cards) {
    var s = LT.duel;
    cards = cards || LT.selectedCards();
    var out = { cards: cards, cost: 0, damage: 0, guard: 0, heal: 0, draw: 0,
                combos: LT.detectCombos(cards), interrupt: false, statuses: {}, affordable: true, notes: [] };
    cards.forEach(function (c) {
      out.cost += c.cost;
      if (c.suit === 'stone') out.guard += 2 + Math.floor(c.value / 3) + c.tier;
      else out.damage += c.power;
      var st = LT.SUITS[c.suit].status;
      out.statuses[st] = (out.statuses[st] || 0) + (c.value >= 7 ? 2 : 1);
      if (c.value >= 10 && c.suit !== 'stone') out.draw += 1;
    });
    if (s && s.player.statuses.chill > 0 && cards.length) { out.cost += 1; out.notes.push('❄️ Chill: +1 energy'); }
    out.combos.forEach(function (id) {
      var combo = LT.comboById(id);
      var bonus = combo.bonus;
      if (s && s.player.statuses.curse > 0) bonus = Math.floor(bonus / 2);
      if (s && s.keeper.id === 'golem') bonus = Math.floor(bonus / 2);
      out.damage += bonus;
      if (id === 'stonewall') { out.guard *= 2; out.notes.push('🧱 Stonewall: guard doubled'); }
      if (id === 'triple') out.draw += 1;
      if (id === 'harbour') out.heal += 3;
      if (id === 'mirror') out.notes.push('🌙 Mirror Moons: cleanse 1 status');
      if (id === 'rainbow') out.notes.push('🌈 Rainbow Reef: every suit status applies');
    });
    if (s && s.player.statuses.spark > 0 && out.damage > 0) { out.damage += 3; out.notes.push('⚡ Spark chains +3'); }
    if (s && s.foe.statuses.soak > 0 && cards.some(function (c) { return c.suit === 'ember'; })) {
      out.damage += 2; out.notes.push('💧 Soaked Keeper: Ember +2');
    }
    /* INTERRUPT: any selected suit that beats the intent suit cancels it. */
    if (s && s.foe.intent && s.foe.intent.suit) {
      out.interrupt = cards.some(function (c) { return LT.beats(c.suit, s.foe.intent.suit); });
      if (out.interrupt) out.notes.push('💥 INTERRUPT: ' + s.foe.intent.label + ' will be cancelled!');
    }
    out.affordable = !s || out.cost <= s.player.energy;
    return out;
  };

  function applyStatus(state, who, status, stacks) {
    var target = who === 'foe' ? state.foe : state.player;
    if (status === 'guard') { target.statuses.guard += stacks; return; }
    target.statuses[status] = Math.min(5, (target.statuses[status] || 0) + stacks);
  }
  function hurt(state, who, amount, source) {
    var target = who === 'foe' ? state.foe : state.player;
    var blocked = Math.min(target.statuses.guard, amount);
    target.statuses.guard -= blocked;
    var through = amount - blocked;
    target.life -= through;
    if (who === 'foe') state.damageDealt += through;
    log(state, (who === 'foe' ? '💥 ' + state.keeper.name : '🩸 You') + ' take ' + through +
      (blocked ? ' (' + blocked + ' blocked by 🛡️)' : '') + (source ? ' — ' + source : '') + '.');
    return through;
  }

  /* Commit the selected cards. Returns a summary for animation/audio. */
  LT.playSelected = function () {
    var s = LT.duel; if (!s || s.phase !== 'player') return null;
    var cards = LT.selectedCards();
    if (!cards.length) return null;
    var pv = LT.preview(cards);
    if (!pv.affordable) { log(s, '⚠️ Not enough energy: needs ' + pv.cost + ', you have ' + s.player.energy + '.'); return { error: 'energy' }; }
    s.player.energy -= pv.cost;
    if (s.player.statuses.chill > 0) s.player.statuses.chill -= 1;
    if (pv.damage > 0 && s.player.statuses.spark > 0) s.player.statuses.spark -= 1;
    /* Remove played cards (descending index keeps positions valid). */
    s.selected.slice().sort(function (a, b) { return b - a; }).forEach(function (i) {
      s.player.discard.push(s.player.hand.splice(i, 1)[0]);
    });
    s.selected = [];
    if (pv.damage > 0) hurt(s, 'foe', pv.damage, cards.map(function (c) { return LT.SUITS[c.suit].shape + c.value; }).join(' '));
    if (pv.guard > 0 && s.player.statuses.root === 0) { applyStatus(s, 'player', 'guard', pv.guard); log(s, '🛡️ You gain ' + pv.guard + ' guard.'); }
    if (pv.heal > 0) { s.player.life = Math.min(s.player.maxLife, s.player.life + pv.heal); log(s, '🌸 Full Harbour heals you ' + pv.heal + '.'); }
    Object.keys(pv.statuses).forEach(function (st) {
      if (st !== 'guard') { applyStatus(s, 'foe', st, pv.statuses[st]); }
    });
    if (pv.combos.length) {
      s.combosPlayed += pv.combos.length;
      log(s, '✨ Combo: ' + pv.combos.map(function (id) { return LT.comboById(id).icon + ' ' + LT.comboById(id).name; }).join(' + ') + '!');
    }
    if (pv.combos.indexOf('mirror') >= 0) {
      var bad = ['burn','soak','root','petrify','chill','curse'].filter(function (st) { return s.player.statuses[st] > 0; })[0];
      if (bad) { s.player.statuses[bad] = 0; log(s, '🌙 Mirror Moons cleanses your ' + LT.STATUSES[bad].name + '.'); }
    }
    for (var d = 0; d < pv.draw; d++) drawCard(s, 'player');
    if (pv.interrupt) {
      s.interrupts += 1;
      log(s, '💥 INTERRUPT! ' + s.foe.intent.label + ' is cancelled before it lands.');
      if (s.keeper.id === 'briar') hurt(s, 'player', 2, 'Briar Queen thorns');
      s.foe.intent = { kind: 'guard', suit: 'stone', amount: 0, label: 'Reeling (interrupted)' };
      s.foe.charged = false;
    }
    checkEnd(s);
    return pv;
  };

  /* Redraw once per turn: discard the selection (or whole hand) and refill. */
  LT.redraw = function () {
    var s = LT.duel; if (!s || s.phase !== 'player' || s.player.redrawUsed) return false;
    var idx = s.selected.length ? s.selected.slice() : s.player.hand.map(function (_, i) { return i; });
    var count = idx.length;
    idx.sort(function (a, b) { return b - a; }).forEach(function (i) { s.player.discard.push(s.player.hand.splice(i, 1)[0]); });
    s.selected = [];
    for (var i = 0; i < count; i++) drawCard(s, 'player');
    s.player.redrawUsed = true;
    log(s, '🔀 Redraw: swapped ' + count + ' card' + (count === 1 ? '' : 's') + ' (once per turn).');
    return true;
  };

  function tickStatuses(state, who) {
    var t = who === 'foe' ? state.foe : state.player;
    var label = who === 'foe' ? state.keeper.name : 'You';
    if (t.statuses.burn > 0) {
      var burnDmg = 2 * t.statuses.burn + (who === 'player' && state.keeper.id === 'mabel' ? 1 : 0);
      t.life -= burnDmg;
      log(state, '🔥 ' + label + ' burn' + (who === 'foe' ? 's' : '') + ' for ' + burnDmg + '.');
      t.statuses.burn -= 1;
    }
    if (t.statuses.bloom > 0) {
      t.life = Math.min(t.maxLife, t.life + 2 * t.statuses.bloom);
      log(state, '🌸 ' + label + ' bloom' + (who === 'foe' ? 's' : '') + ' back to ' + t.life + ' life.');
      t.statuses.bloom -= 1;
    }
    ['soak','chill','curse'].forEach(function (st) { if (t.statuses[st] > 0) t.statuses[st] -= 1; });
  }

  /* End turn: Keeper intent resolves (unless interrupted/petrified), then a
     fresh intent is telegraphed and your energy/hand refresh. */
  LT.endTurn = function () {
    var s = LT.duel; if (!s || s.phase !== 'player') return null;
    s.phase = 'keeper';
    s.selected = [];
    var intent = s.foe.intent;
    var summary = { intent: intent, skipped: false };
    if (s.foe.statuses.petrify >= 2) {
      summary.skipped = true;
      log(s, '🗿 ' + s.keeper.name + ' is petrified — ' + intent.label + ' never happens.');
      s.foe.statuses.petrify = 0;
    } else if (intent.kind === 'attack') {
      var dmg = intent.amount + s.difficulty.keeperHit + (s.foe.charged ? 4 : 0);
      if (s.keeper.id === 'cinder' && s.foe.life <= s.foe.maxLife / 2) dmg += 3;
      if (s.foe.statuses.root > 0) { dmg = Math.max(0, dmg - 3); log(s, '🌿 Roots weaken the attack by 3.'); }
      hurt(s, 'player', Math.max(0, dmg), LT.SUITS[intent.suit].shape + ' ' + intent.label + (s.foe.charged ? ' (charged!)' : ''));
      s.foe.charged = false;
    } else if (intent.kind === 'guard') {
      if (intent.amount > 0 && s.foe.statuses.root === 0) {
        applyStatus(s, 'foe', 'guard', intent.amount);
        log(s, '🛡️ ' + s.keeper.name + ' gains ' + intent.amount + ' guard (' + intent.label + ').');
      } else log(s, '💨 ' + s.keeper.name + ' reels and does nothing.');
    } else if (intent.kind === 'charge') {
      if (s.foe.statuses.soak > 0) log(s, '💧 Soaked! The charge fizzles out.');
      else {
        s.foe.charged = true; applyStatus(s, 'foe', 'charge', 1);
        if (s.keeper.id === 'admiral') applyStatus(s, 'foe', 'guard', 4);
        log(s, '🔋 ' + s.keeper.name + ' charges: next attack +4. Interrupt the suit!');
      }
    } else if (intent.kind === 'status') {
      var st = LT.SUITS[intent.suit].status;
      applyStatus(s, 'player', st, intent.amount);
      log(s, LT.STATUSES[st].icon + ' ' + intent.label + ': you gain ' + LT.STATUSES[st].name + ' ×' + intent.amount + '.');
    }
    if (s.foe.statuses.root > 0) s.foe.statuses.root -= 1;
    tickStatuses(s, 'foe');
    if (checkEnd(s)) return summary;
    /* New turn. */
    s.turn += 1;
    s.foe.intentIndex = (s.foe.intentIndex + 1) % s.keeper.deck.length;
    s.foe.intent = s.keeper.deck[s.foe.intentIndex];
    s.player.energy = s.player.maxEnergy;
    s.player.redrawUsed = false;
    tickStatuses(s, 'player');
    while (s.player.hand.length < 5) drawCard(s, 'player');
    drawCard(s, 'foe');
    s.phase = 'player';
    checkEnd(s);
    return summary;
  };

  function checkEnd(s) {
    if (s.foe.life <= 0 && s.phase !== 'won') {
      s.phase = 'won'; s.foe.life = 0;
      log(s, '🏮 The harbour lanterns flare gold. ' + s.keeper.name + ' yields!');
      return true;
    }
    if (s.player.life <= 0 && s.phase !== 'lost') {
      s.phase = 'lost'; s.player.life = 0;
      log(s, '🌑 Your lanterns gutter out over ' + s.harbourName + '.');
      return true;
    }
    return s.phase === 'won' || s.phase === 'lost';
  }
  LT.checkEnd = checkEnd;

  /* Rich mid-duel staging for the cover screenshot and first paint: turn 4,
     statuses live on both sides, a combo already selected and previewed,
     Captain Cinder charging an Ember attack your Ember pair can interrupt. */
  LT.stageShowcaseDuel = function (seed) {
    var s = LT.newDuel({ seed: seed || 'showcase', keeperId: 'cinder', harbourIndex: 15, mode: 'campaign' });
    s.turn = 4;
    s.player.life = 24; s.foe.life = 32;
    s.player.hand = [
      LT.makeCard('ember', 5, 4),  /* Lanternlit Ember 5 — interrupt + pair, cost 1 */
      LT.makeCard('ember', 5, 2),  /* Silverglass Ember 5 — Pair of Lanterns, cost 1 */
      LT.makeCard('tide', 9, 3),   /* Stormforged Tide 9 */
      LT.makeCard('stone', 6, 1),  /* Brassbound Stone 6 — guard */
      LT.makeCard('leaf', 5, 0)    /* Driftwood Leaf 5 — chain/combo fuel */
    ];
    s.foe.hand = [
      LT.makeCard('ember', 10, 3), LT.makeCard('ember', 4, 0), LT.makeCard('stone', 8, 1),
      LT.makeCard('leaf', 6, 2), LT.makeCard('ember', 12, 4)
    ];
    s.foe.intent = { kind: 'attack', suit: 'leaf', amount: 9, label: 'Canopy of Sparks' };
    s.foe.charged = true;
    s.foe.statuses.burn = 1; s.foe.statuses.soak = 1; s.foe.statuses.charge = 1;
    s.player.statuses.guard = 5; s.player.statuses.bloom = 1; s.player.statuses.spark = 1;
    s.selected = [0, 1];
    s.log = [
      '🔋 Captain Cinder charges: next attack +4. Interrupt the suit!',
      '✨ Combo: 🏮🏮 Pair of Lanterns is ready in your hand!',
      '🔥 Captain Cinder burns for 4.',
      '🛡️ You gain 5 guard.'
    ];
    s.lastEvent = s.log[0];
    return s;
  };
})();
