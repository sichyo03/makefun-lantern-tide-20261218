/* LANTERN TIDE — render.js
   One job: painting screens. Title, 40-harbour campaign map, duel table,
   draft-3-pick-1, win and loss. Pure string templates from LT state;
   input.js wires the buttons. */
(function () {
  'use strict';
  var LT = (window.LT = window.LT || {});

  function esc(x) { return String(x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  LT.esc = esc;

  /* ---------- shared pieces ---------- */
  LT.cardHTML = function (card, opts) {
    opts = opts || {};
    var suit = LT.SUITS[card.suit], rarity = LT.RARITIES[card.tier];
    var pips = '';
    for (var i = 0; i < 3; i++) pips += '<span class="pip' + (i < card.cost ? ' on' : '') + '"></span>';
    var cls = 'card suit-' + card.suit + ' tier-' + card.tier +
      (opts.selected ? ' selected' : '') + (opts.small ? ' small' : '') +
      (opts.deal ? ' deal' : '') + (opts.unaffordable ? ' unaffordable' : '');
    var style = '--suit:' + suit.colour + ';--deep:' + suit.deep + ';--frame:' + rarity.frame +
      (opts.dealDelay != null ? ';animation-delay:' + opts.dealDelay + 'ms' : '');
    var inner =
      '<span class="card-top"><span class="card-shape" aria-hidden="true">' + suit.shape + '</span>' +
      '<span class="card-value">' + card.value + '</span>' +
      '<span class="card-cost" title="Energy cost ' + card.cost + '">' + pips + '<em>' + card.cost + '⚡</em></span></span>' +
      '<span class="card-art" aria-hidden="true"><span class="card-bigshape">' + suit.shape + '</span>' +
      '<span class="card-lantern">🏮</span></span>' +
      '<span class="card-name">' + esc(card.name) + '</span>' +
      '<span class="card-title">“' + esc(card.title) + '” · ' + suit.name + ' ' + suit.shape + '</span>' +
      '<span class="card-effect">' + esc(card.effect) + '</span>' +
      '<span class="card-rarity">' + rarity.short + ' · power ' + card.power + '</span>';
    if (opts.button) {
      return '<button type="button" class="' + cls + '" style="' + style + '" data-action="card" data-index="' + opts.index +
        '" aria-pressed="' + !!opts.selected + '" aria-label="' + esc(card.name + ', ' + suit.name + ' ' + card.value + ', cost ' + card.cost + '. ' + card.effect) + '">' +
        (opts.keyHint ? '<span class="key-hint">' + opts.keyHint + '</span>' : '') + inner + '</button>';
    }
    return '<div class="' + cls + '" style="' + style + '">' + inner + '</div>';
  };

  function statusChips(statuses) {
    var chips = LT.STATUS_ORDER.filter(function (id) { return statuses[id] > 0; }).map(function (id) {
      var st = LT.STATUSES[id];
      return '<span class="status-chip" style="--st:' + st.colour + '" title="' + esc(st.name + ': ' + st.desc) + '">' +
        st.icon + ' ' + st.name + ' <b>×' + statuses[id] + '</b></span>';
    });
    return chips.length ? chips.join('') : '<span class="status-none">no statuses</span>';
  }
  LT.statusChips = statusChips;

  function lifeBar(life, max, cls) {
    var pct = Math.max(0, Math.min(100, Math.round((life / max) * 100)));
    return '<span class="life-bar ' + cls + '"><span class="life-fill" style="width:' + pct + '%"></span>' +
      '<span class="life-text">❤️ ' + life + ' / ' + max + '</span></span>';
  }

  LT.renderChrome = function () {
    var stats = document.getElementById('topstats');
    if (stats) stats.innerHTML =
      '<span title="Collection">🃏 <b>288</b> cards</span><span title="Keepers">👑 <b>12</b> Keepers</span>' +
      '<span title="Campaign">⚓ <b>' + LT.clearedCount() + '/40</b> harbours</span>' +
      '<span title="Deck">🎴 deck <b>' + LT.save.deck.length + '</b></span>';
    var tog = document.getElementById('toggles');
    if (tog) {
      var s = LT.save.settings;
      tog.innerHTML =
        '<button data-action="toggle" data-setting="contrast" aria-pressed="' + s.contrast + '" title="High contrast toggle">◐</button>' +
        '<button data-action="toggle" data-setting="bigText" aria-pressed="' + s.bigText + '" title="Big text toggle">A+</button>' +
        '<button data-action="toggle" data-setting="reduceMotion" aria-pressed="' + s.reduceMotion + '" title="Reduce motion toggle">✋</button>' +
        '<button data-action="toggle" data-setting="muted" aria-pressed="' + s.muted + '" title="Sound on/off">' + (s.muted ? '🔇' : '🔊') + '</button>';
    }
  };

  /* ---------- TITLE ---------- */
  LT.viewTitle = function () {
    var daily = LT.dailyKeeper();
    var diffButtons = Object.keys(LT.DIFFICULTIES).map(function (id) {
      var d = LT.DIFFICULTIES[id];
      return '<button class="diff-btn' + (LT.save.difficulty === id ? ' active' : '') + '" data-action="difficulty" data-diff="' + id +
        '" title="' + esc(d.desc) + '">' + d.name + '</button>';
    }).join('');
    var keeperStrip = LT.KEEPERS.map(function (k) {
      return '<span class="keeper-token suit-' + k.suit + '" title="' + esc(k.name + ' — ' + k.passive) + '">' +
        k.emblem + '<small>' + esc(k.name.split(' ')[0]) + '</small></span>';
    }).join('');
    var comboList = LT.COMBOS.map(function (c) {
      return '<li><b>' + c.icon + ' ' + c.name + '</b> — ' + esc(c.desc) + '</li>';
    }).join('');
    var statusList = LT.STATUS_ORDER.map(function (id) {
      var st = LT.STATUSES[id];
      return '<span class="status-chip" style="--st:' + st.colour + '" title="' + esc(st.desc) + '">' + st.icon + ' ' + st.name + '</span>';
    }).join('');
    return '<section class="screen title-screen">' +
      '<div class="title-lanterns" aria-hidden="true"><span>🏮</span><span>🏮</span><span>🏮</span><span>🏮</span><span>🏮</span></div>' +
      '<h1 class="game-title">LANTERN TIDE</h1>' +
      '<p class="game-subtitle">40 HARBOURS · a card duel against the Keepers of the light</p>' +
      '<p class="title-scale"><b>288-card</b> collection (4 shape-suits × values 1–12 × 6 rarities) · ' +
      '<b>12 Keepers</b> with face-up intents · <b>40-harbour</b> campaign · <b>8 combos</b> · <b>10 statuses</b> · draft-3-pick-1</p>' +
      '<div class="title-suits" aria-label="Suits">' +
        LT.SUIT_ORDER.map(function (id) { var s = LT.SUITS[id];
          return '<span class="suit-badge suit-' + id + '">' + s.shape + ' ' + s.name + '</span>'; }).join('') +
        '<span class="cycle-note">▲ Ember &gt; ◆ Leaf &gt; ● Tide &gt; ▲ Ember · ■ Stone neutral +guard</span></div>' +
      '<div class="title-actions">' +
        '<button class="big-btn primary" data-action="goto" data-route="map">⚓ Campaign — 40 Harbours (' + LT.clearedCount() + ' lit)</button>' +
        '<button class="big-btn" data-action="daily">📅 Daily Seeded Run — today: ' + daily.emblem + ' ' + esc(daily.name) + '</button>' +
        '<button class="big-btn" data-action="quick">⚔️ Quick Duel vs Captain Cinder</button>' +
      '</div>' +
      '<div class="difficulty-row"><span>Difficulty:</span>' + diffButtons +
        '<em>' + esc(LT.DIFFICULTIES[LT.save.difficulty].desc) + '</em></div>' +
      '<div class="keeper-strip" aria-label="The 12 Keepers">' + keeperStrip + '</div>' +
      '<div class="title-columns">' +
        '<div class="panel"><h2>✨ 8 Named Combos</h2><ul class="combo-list">' + comboList + '</ul></div>' +
        '<div class="panel"><h2>🎴 How a duel works</h2>' +
          '<p>Both sides <b>30 life</b>, hand of <b>5</b>, <b>3 energy</b> a turn. The Keeper’s intent is <b>face-up</b> — ' +
          'play a suit that beats it to <b>💥 INTERRUPT</b> and cancel it. Select cards to preview combos before you commit; ' +
          'redraw once per turn. Win a harbour, then <b>draft 3, pick 1</b> to grow your deck.</p>' +
          '<h3>10 statuses</h3><p class="status-row">' + statusList + '</p>' +
          '<p class="muted">Keyboard: 1–5 select · Space play · Enter end turn · R redraw. Works offline, no assets, seeded RNG.</p></div>' +
      '</div></section>';
  };

  /* ---------- CAMPAIGN MAP: 5 seas × 8 harbours = 40 nodes ---------- */
  LT.viewMap = function () {
    var seas = LT.SEAS.map(function (sea, seaIdx) {
      var nodes = LT.HARBOURS.filter(function (h) { return h.sea === seaIdx; }).map(function (h) {
        var state = LT.harbourState(h.index);
        var keeper = LT.keeperById(h.keeperId);
        var icon = state === 'cleared' ? '🏮' : state === 'locked' ? '🔒' : (h.isKeeper ? keeper.emblem : '⚓');
        return '<button class="harbour-node ' + state + (h.isKeeper ? ' keeper-node' : '') + '" ' +
          (state === 'locked' ? 'disabled ' : '') +
          'data-action="harbour" data-index="' + h.index + '" style="--sea:' + sea.colour + '" ' +
          'title="' + esc(h.name + ' — ' + h.wardenName + '. ' + h.reward) + '">' +
          '<span class="node-icon">' + icon + '</span>' +
          '<span class="node-num">' + (h.index + 1) + '</span>' +
          '<span class="node-name">' + esc(h.name) + '</span>' +
          '<span class="node-warden">' + (h.isKeeper ? '👑 ' + esc(keeper.name) : esc(h.wardenName)) + '</span>' +
        '</button>';
      }).join('<span class="node-link" aria-hidden="true">┄</span>');
      return '<div class="sea-row"><h2 style="color:' + sea.colour + '">' + sea.name + '</h2><div class="sea-nodes">' + nodes + '</div></div>';
    }).join('');
    return '<section class="screen map-screen">' +
      '<h1 class="screen-title">⚓ Campaign Map — 40 Harbours</h1>' +
      '<p class="screen-sub">5 seas × 8 harbours · ' + LT.clearedCount() + '/40 lanterns lit · 👑 = one of the 12 Keepers · ' +
      'win a harbour to unlock the next and draft 3, pick 1 · difficulty: <b>' + LT.DIFFICULTIES[LT.save.difficulty].name + '</b></p>' +
      seas +
      '<p class="map-legend">🏮 cleared · ⚓ open duel · 👑 Keeper boss (distinct intent deck + passive) · 🔒 locked — light the previous harbour first.</p>' +
      '</section>';
  };

  /* ---------- DUEL TABLE (cover screen) ---------- */
  LT.viewDuel = function () {
    var s = LT.duel || LT.stageShowcaseDuel();
    var keeper = s.keeper, intent = s.foe.intent;
    var intentSuit = intent.suit ? LT.SUITS[intent.suit] : null;
    var pv = LT.preview();
    var counterSuit = intentSuit ? LT.SUIT_ORDER.filter(function (id) { return LT.beats(id, intent.suit); })[0] : null;

    var foeHand = s.foe.hand.map(function (c, i) {
      return LT.cardHTML(c, { small: true, deal: true, dealDelay: i * 70 });
    }).join('');
    var playerHand = s.player.hand.map(function (c, i) {
      return LT.cardHTML(c, { button: true, index: i, keyHint: i + 1, deal: true, dealDelay: 150 + i * 80,
        selected: s.selected.indexOf(i) >= 0,
        unaffordable: c.cost > s.player.energy && s.selected.indexOf(i) < 0 });
    }).join('');
    var energyPips = '';
    for (var e = 0; e < s.player.maxEnergy; e++) energyPips += '<span class="energy-pip' + (e < s.player.energy ? ' on' : '') + '">⚡</span>';

    var comboPanel;
    if (!pv.cards.length) {
      comboPanel = '<p class="combo-empty">Select cards (click or keys 1–5) to preview damage, guard, combos and INTERRUPT before committing.</p>' +
        '<ul class="combo-mini">' + LT.COMBOS.map(function (c) { return '<li>' + c.icon + ' ' + c.name + '</li>'; }).join('') + '</ul>';
    } else {
      comboPanel =
        '<div class="preview-nums">' +
          '<span class="pv-dmg">💥 ' + pv.damage + ' damage</span>' +
          (pv.guard ? '<span class="pv-guard">🛡️ +' + pv.guard + ' guard</span>' : '') +
          (pv.heal ? '<span>🌸 +' + pv.heal + ' heal</span>' : '') +
          (pv.draw ? '<span>🎴 draw ' + pv.draw + '</span>' : '') +
          '<span class="pv-cost' + (pv.affordable ? '' : ' over') + '">cost ' + pv.cost + '⚡ / ' + s.player.energy + '⚡</span>' +
        '</div>' +
        (pv.combos.length
          ? '<p class="preview-combos">' + pv.combos.map(function (id) { var c = LT.comboById(id);
              return '<b>' + c.icon + ' ' + c.name + '</b> <small>' + esc(c.desc) + '</small>'; }).join('<br>') + '</p>'
          : '<p class="preview-combos muted">No combo yet — pair equal values, run 3 in sequence, or mix 3 suits.</p>') +
        (Object.keys(pv.statuses).length
          ? '<p class="preview-status">Applies: ' + Object.keys(pv.statuses).map(function (id) {
              return LT.STATUSES[id].icon + ' ' + LT.STATUSES[id].name + ' ×' + pv.statuses[id]; }).join(' · ') + '</p>' : '') +
        pv.notes.map(function (n) { return '<p class="preview-note">' + esc(n) + '</p>'; }).join('');
    }

    var phaseBanner = s.phase === 'won' ? '<div class="phase-banner won">🏮 VICTORY — <button data-action="goto" data-route="win">claim the harbour →</button></div>'
      : s.phase === 'lost' ? '<div class="phase-banner lost">🌑 DEFEAT — <button data-action="goto" data-route="loss">see the reckoning →</button></div>' : '';

    return '<section class="screen duel-screen">' + phaseBanner +
      '<div class="duel-head">' +
        '<h1 class="duel-title">⚓ Harbour ' + (s.harbourIndex != null ? (s.harbourIndex + 1) + ' · ' : '') + esc(s.harbourName) +
        ' <small>Turn ' + s.turn + ' · ' + s.difficulty.name + ' · seed ' + esc(s.seed) + '</small></h1>' +
        '<span class="duel-scale">288 cards · 12 Keepers · 8 combos · 10 statuses</span></div>' +

      '<div class="foe-row panel">' +
        '<div class="fighter foe-fighter">' +
          '<span class="fighter-emblem suit-' + keeper.suit + '">' + keeper.emblem + '</span>' +
          '<span class="fighter-name">' + esc(keeper.name) + ' <small>' + LT.SUITS[keeper.suit].shape + ' ' + LT.SUITS[keeper.suit].name + ' Keeper</small></span>' +
          lifeBar(s.foe.life, s.foe.maxLife, 'foe') +
          '<span class="fighter-status">' + statusChips(s.foe.statuses) + '</span>' +
          '<span class="passive" title="' + esc(keeper.taunt) + '">Passive: ' + esc(keeper.passive) + '</span>' +
        '</div>' +
        '<div class="intent-box' + (pv.interrupt ? ' interrupted' : '') + '" aria-label="Keeper intent">' +
          '<span class="intent-label">' + (pv.interrupt ? '💥 INTERRUPTED!' : '👁️ KEEPER INTENT — face-up') + '</span>' +
          '<span class="intent-main">' + LT.INTENT_ICONS[intent.kind] + ' ' + esc(intent.label) + '</span>' +
          '<span class="intent-detail">' + (intentSuit
            ? '<b class="c-' + intent.suit + '">' + intentSuit.shape + ' ' + intentSuit.name + '</b> ' +
              (intent.kind === 'attack' ? 'attack for <b>' + (intent.amount + s.difficulty.keeperHit + (s.foe.charged ? 4 : 0)) + '</b>' + (s.foe.charged ? ' (charged +4!)' : '')
                : intent.kind === 'guard' ? 'gains <b>' + intent.amount + ' guard</b>'
                : intent.kind === 'charge' ? 'charges: next attack <b>+4</b>'
                : 'applies <b>' + LT.STATUSES[intentSuit.status].icon + ' ' + LT.STATUSES[intentSuit.status].name + ' ×' + intent.amount + '</b>')
            : '') + '</span>' +
          (counterSuit ? '<span class="intent-counter">Counter with <b class="c-' + counterSuit + '">' + LT.SUITS[counterSuit].shape + ' ' +
            LT.SUITS[counterSuit].name + '</b> to INTERRUPT</span>' : '<span class="intent-counter">■ Stone intents cannot be suit-countered — guard up.</span>') +
        '</div>' +
        '<div class="foe-hand" aria-label="Keeper hand (face-up)"><span class="hand-label">Keeper hand</span><div class="hand-row small-row">' + foeHand + '</div></div>' +
      '</div>' +

      '<div class="table-row">' +
        '<div class="combo-panel panel"><h2>✨ Combo Preview</h2>' + comboPanel +
          '<div class="duel-actions">' +
            '<button class="big-btn primary" data-action="play" ' + (pv.cards.length && pv.affordable && s.phase === 'player' ? '' : 'disabled') + '>▶ Play selected (Space)</button>' +
            '<button class="big-btn" data-action="redraw" ' + (s.player.redrawUsed || s.phase !== 'player' ? 'disabled' : '') + '>🔀 Redraw ' + (s.player.redrawUsed ? '(used)' : 'once (R)') + '</button>' +
            '<button class="big-btn warn" data-action="endturn" ' + (s.phase !== 'player' ? 'disabled' : '') + '>⏭ End turn (Enter)</button>' +
          '</div></div>' +
        '<div class="log-panel panel"><h2>📜 Harbour Log</h2><ul class="duel-log">' +
          s.log.slice(0, 4).map(function (line, i) { return '<li' + (i === 0 ? ' class="latest"' : '') + '>' + esc(line) + '</li>'; }).join('') +
          '</ul><p class="muted">Interrupts: ' + s.interrupts + ' · Combos played: ' + s.combosPlayed + ' · Damage dealt: ' + s.damageDealt + '</p></div>' +
      '</div>' +

      '<div class="player-row panel">' +
        '<div class="fighter player-fighter">' +
          '<span class="fighter-emblem suit-ember">🏮</span>' +
          '<span class="fighter-name">You — Lantern Keeper <small>deck ' + s.player.deck.length + ' · discard ' + s.player.discard.length + '</small></span>' +
          lifeBar(s.player.life, s.player.maxLife, 'player') +
          '<span class="energy" aria-label="Energy">' + energyPips + ' <b>' + s.player.energy + '/' + s.player.maxEnergy + ' energy</b></span>' +
          '<span class="fighter-status">' + statusChips(s.player.statuses) + '</span>' +
        '</div>' +
        '<div class="player-hand" aria-label="Your hand"><span class="hand-label">Your hand — click or press 1–5</span>' +
        '<div class="hand-row">' + playerHand + '</div></div>' +
      '</div></section>';
  };

  /* ---------- DRAFT: 3 offers, pick 1 ---------- */
  LT.viewDraft = function () {
    var offers = LT.draftState ? LT.draftState.offers : LT.draftOffers('showcase-draft', true);
    var harbourName = LT.draftState && LT.draftState.harbourName ? LT.draftState.harbourName : 'Cinder’s Rest';
    return '<section class="screen draft-screen">' +
      '<h1 class="screen-title">🎴 Draft — Pick 1 of 3</h1>' +
      '<p class="screen-sub">' + esc(harbourName) + ' is lit 🏮. Choose one card for your deck (' + LT.save.deck.length +
      ' cards, ' + LT.save.drafted + ' drafted so far). Rarities run Driftwood → Brassbound → Silverglass → Stormforged → Lanternlit → Mythic across the 288-card collection.</p>' +
      '<div class="draft-row">' + offers.map(function (card, i) {
        return '<div class="draft-choice">' + LT.cardHTML(card, { deal: true, dealDelay: i * 140 }) +
          '<button class="big-btn primary" data-action="draft-pick" data-index="' + i + '">Take ' + esc(card.name) + '</button></div>';
      }).join('') + '</div>' +
      '<p class="muted">Tip: a cheap pair-maker often beats a lone 12 — combos and INTERRUPTs win harbours, not raw value.</p>' +
      '</section>';
  };

  /* ---------- WIN / LOSS ---------- */
  function endStats(s) {
    return '<div class="end-stats">' +
      '<span>⚓ ' + esc(s.harbourName) + '</span><span>🔁 ' + s.turn + ' turns</span>' +
      '<span>💥 ' + s.damageDealt + ' damage dealt</span><span>✨ ' + s.combosPlayed + ' combos</span>' +
      '<span>💥 ' + s.interrupts + ' interrupts</span><span>❤️ ' + s.player.life + ' life left</span></div>';
  }
  LT.viewWin = function () {
    var s = LT.duel && LT.duel.phase === 'won' ? LT.duel : LT.stageEndDuel(true);
    var lanterns = '';
    for (var i = 0; i < 18; i++) lanterns += '<span class="confetti-lantern" style="left:' + (i * 5.4) + '%;animation-delay:' + (i * 0.22) + 's">🏮</span>';
    return '<section class="screen end-screen win-screen"><div class="confetti" aria-hidden="true">' + lanterns + '</div>' +
      '<h1 class="end-title">🏮 VICTORY</h1>' +
      '<p class="end-sub">' + esc(s.keeper.name) + ' yields ' + esc(s.harbourName) + '. The harbour lanterns flare gold — ' +
      LT.clearedCount() + '/40 lit on the road to the Great Light.</p>' + endStats(s) +
      '<blockquote class="keeper-quote">' + s.keeper.emblem + ' “' + esc(s.keeper.taunt) + '”</blockquote>' +
      '<div class="title-actions">' +
        '<button class="big-btn primary" data-action="goto" data-route="draft">🎴 Draft 3, Pick 1 →</button>' +
        '<button class="big-btn" data-action="goto" data-route="map">⚓ Campaign Map</button>' +
        '<button class="big-btn" data-action="quick">⚔️ Quick Duel Again</button></div></section>';
  };
  LT.viewLoss = function () {
    var s = LT.duel && LT.duel.phase === 'lost' ? LT.duel : LT.stageEndDuel(false);
    return '<section class="screen end-screen loss-screen">' +
      '<h1 class="end-title">🌑 THE LIGHT GOES OUT</h1>' +
      '<p class="end-sub">' + esc(s.keeper.name) + ' keeps ' + esc(s.harbourName) + ' — this time. ' +
      'Read the face-up intent, counter its suit to INTERRUPT, and guard before the charged hit lands.</p>' + endStats(s) +
      '<blockquote class="keeper-quote">' + s.keeper.emblem + ' “' + esc(s.keeper.taunt) + '”</blockquote>' +
      '<div class="title-actions">' +
        '<button class="big-btn primary" data-action="retry">🔁 Retry this harbour</button>' +
        '<button class="big-btn" data-action="goto" data-route="map">⚓ Campaign Map</button>' +
        '<button class="big-btn" data-action="goto" data-route="title">🏮 Title</button></div></section>';
  };

  /* Staged end states so #win / #loss always render a complete screen. */
  LT.stageEndDuel = function (won) {
    var s = LT.stageShowcaseDuel(won ? 'showcase-win' : 'showcase-loss');
    s.turn = 7; s.damageDealt = 34; s.combosPlayed = 3; s.interrupts = 2;
    if (won) { s.phase = 'won'; s.foe.life = 0; s.player.life = 14; }
    else { s.phase = 'lost'; s.player.life = 0; s.foe.life = 11; }
    return s;
  };

  LT.VIEWS = { title: LT.viewTitle, map: LT.viewMap, duel: LT.viewDuel, draft: LT.viewDraft, win: LT.viewWin, loss: LT.viewLoss };
  LT.render = function (route) {
    LT.route = LT.VIEWS[route] ? route : 'title';
    document.getElementById('app').innerHTML = LT.VIEWS[LT.route]();
    LT.renderChrome();
    document.querySelectorAll('#topnav button').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-route') === LT.route);
    });
  };
})();
