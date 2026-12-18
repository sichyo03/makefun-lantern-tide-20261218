// Lantern Tide rendering: the night-harbour table, both hands, the face-up
// Keeper intent, life totals, the combo panel and title / win / loss screens.
// Pure HTML strings from state; input.js wires the clicks and keys.

import { SUITS, SUIT_ORDER, makeCard } from "./cards.js";
import { COMBOS, STARTING_LIFE, counterSuitFor, combosPreviewedBy } from "./rules.js";
import { intentHeadline, describeIntent } from "./keeper.js";

export function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[ch]));
}

function lanternPips(count, filled) {
  let pips = "";
  for (let i = 0; i < count; i += 1) {
    pips += `<span class="pip ${i < filled ? "pip-on" : "pip-off"}">●</span>`;
  }
  return pips;
}

// One face-up card: huge value, huge suit shape in its colour, lantern cost.
export function cardHtml(card, options = {}) {
  const suit = SUITS[card.suit];
  const classes = ["card", `suit-${card.suit}`];
  if (options.selected) classes.push("card-selected");
  if (options.unaffordable) classes.push("card-dim");
  if (options.small) classes.push("card-small");
  if (options.justPlayed) classes.push("card-played-pop");
  const keyHint = options.keyHint ? `<span class="card-key">${options.keyHint}</span>` : "";
  const action = options.action ? ` data-action="${options.action}" data-index="${options.index}"` : "";
  return `
  <button type="button" class="${classes.join(" ")}" style="--suit:${suit.color};--suit-dark:${suit.dark}"${action}
    aria-label="${escapeHtml(card.name)}, ${suit.name} ${card.value}, cost ${card.cost}, ${escapeHtml(card.effectText)}">
    <span class="card-top"><span class="card-value">${card.value}</span>
      <span class="card-cost" title="lantern energy cost">${lanternPips(3, card.cost)}</span></span>
    <span class="card-shape">${suit.shape}</span>
    <span class="card-name">${escapeHtml(card.name)}</span>
    <span class="card-suit">${suit.shape} ${suit.name.toUpperCase()}</span>
    <span class="card-effect">${escapeHtml(card.effectText)}</span>
    ${keyHint}
  </button>`;
}

export function faceDownHandHtml(count) {
  let cards = "";
  for (let i = 0; i < count; i += 1) {
    cards += `<div class="card-back" style="--tilt:${(i - (count - 1) / 2) * 4}deg"><span>🏮</span></div>`;
  }
  return `<div class="keeper-hand" aria-label="Keeper hand, ${count} cards face down">${cards}</div>`;
}

// The Keeper's next move, face-up and big, with the counter suit spelled out.
export function intentCardHtml(state) {
  const intent = state.intent;
  if (!intent) return `<div class="intent-card intent-none">Keeper is thinking…</div>`;
  const suit = SUITS[intent.suit];
  const counterId = counterSuitFor(intent.suit);
  const counter = counterId ? SUITS[counterId] : null;
  const counterLine = intent.interrupted
    ? `<div class="intent-counter intent-done">✕ INTERRUPTED — Keeper takes 2</div>`
    : counter
      ? `<div class="intent-counter">Counter: play <b style="color:${counter.color}">${counter.shape} ${counter.name}</b> to INTERRUPT</div>`
      : "";
  return `
  <div class="intent-card ${intent.interrupted ? "intent-broken" : ""}" style="--suit:${suit.color}">
    <div class="intent-label">KEEPER INTENT — face-up</div>
    <div class="intent-headline"><span class="intent-shape">${suit.shape}</span> ${intentHeadline(intent)}</div>
    <div class="intent-suit">${suit.shape} ${suit.name} suit</div>
    <div class="intent-desc">${escapeHtml(describeIntent(intent))}</div>
    ${counterLine}
  </div>`;
}

// Big life total with a bar; pulses when it just changed.
export function lifePanelHtml({ label, life, guard, hurt, charge }) {
  const percent = Math.max(0, Math.min(100, (life / STARTING_LIFE) * 100));
  const guardChip = guard > 0 ? `<span class="guard-chip">🛡 GUARD ${guard}</span>` : "";
  const chargeChip = charge > 0 ? `<span class="charge-chip">⚡ CHARGE +${charge}</span>` : "";
  return `
  <div class="life-panel ${hurt ? "life-hurt" : ""}">
    <div class="life-label">${label}</div>
    <div class="life-row"><span class="life-number">${life}</span><span class="life-max">/ ${STARTING_LIFE} LIFE</span>${guardChip}${chargeChip}</div>
    <div class="life-bar"><div class="life-fill" style="width:${percent}%"></div></div>
  </div>`;
}

// The three combos, lighting up when triggered or previewed by the
// currently selected card.
export function comboPanelHtml(state) {
  const selected = state.hand[state.selectedIndex] || null;
  const previewed = state.phase === "playing"
    ? combosPreviewedBy(state.playedThisTurn, selected, state.combosThisTurn)
    : new Set();
  const chips = COMBOS.map((combo) => {
    const done = state.combosThisTurn.has(combo.id);
    const preview = previewed.has(combo.id);
    const stateClass = done ? "combo-done" : preview ? "combo-preview" : "";
    const badge = done ? "✓ FIRED" : preview ? "★ FIRES!" : "";
    return `
    <div class="combo-chip ${stateClass}">
      <div class="combo-name">${combo.name} <span class="combo-badge">${badge}</span></div>
      <div class="combo-recipe">${combo.recipe}</div>
      <div class="combo-reward">${combo.reward}</div>
    </div>`;
  }).join("");
  return `<div class="combo-panel"><div class="combo-title">COMBOS — combine cards 3 ways</div><div class="combo-row">${chips}</div></div>`;
}

export function suitCycleHtml() {
  const parts = ["ember", "leaf", "tide", "ember"].map((suitId) => {
    const suit = SUITS[suitId];
    return `<span style="color:${suit.color}">${suit.shape} ${suit.name}</span>`;
  });
  const stone = SUITS.stone;
  return `<div class="suit-cycle">${parts.join(" beats ")} · <span style="color:${stone.color}">${stone.shape} Stone</span> neutral, guard +2</div>`;
}

function playedStripHtml(state) {
  if (state.playedThisTurn.length === 0) {
    return `<div class="played-strip played-empty">Cards you play this turn land here — chain suits, values and twins.</div>`;
  }
  const cards = state.playedThisTurn.map((card, index) => cardHtml(card, {
    small: true,
    justPlayed: index === state.playedThisTurn.length - 1,
  })).join("");
  return `<div class="played-strip"><span class="played-label">PLAYED</span>${cards}</div>`;
}

function floatersHtml(state) {
  return state.floaters.map((floater) => (
    `<div class="floater floater-${floater.target} floater-${floater.kind}">${escapeHtml(floater.text)}</div>`
  )).join("");
}

function previewLineHtml(state) {
  const card = state.hand[state.selectedIndex];
  if (state.redrawMode) return `<div class="preview-line preview-redraw">REDRAW: pick a card to discard and draw a fresh one (R to cancel).</div>`;
  if (!card) return `<div class="preview-line">Hover or tap a card. Keys 1-5 play, Space ends turn, R redraws.</div>`;
  const suit = SUITS[card.suit];
  const previewed = combosPreviewedBy(state.playedThisTurn, card, state.combosThisTurn);
  const comboNames = COMBOS.filter((combo) => previewed.has(combo.id)).map((combo) => combo.name);
  const interrupts = state.intent && !state.intent.interrupted && suit.beats === state.intent.suit;
  const extras = [];
  if (comboNames.length) extras.push(`fires ${comboNames.join(" + ")}`);
  if (interrupts) extras.push("INTERRUPTS the Keeper intent!");
  if (card.cost > state.energy) extras.push(`needs ${card.cost} energy, you have ${state.energy}`);
  const extraText = extras.length ? ` — <b>${extras.join(" · ")}</b>` : "";
  return `<div class="preview-line"><b style="color:${suit.color}">${suit.shape} ${escapeHtml(card.name)} ${card.value}</b>
    · cost ${card.cost} · ${escapeHtml(card.effectText)}${extraText}</div>`;
}

export function tableScreenHtml(state) {
  const hand = state.hand.map((card, index) => cardHtml(card, {
    action: "card",
    index,
    keyHint: index + 1,
    selected: index === state.selectedIndex,
    unaffordable: card.cost > state.energy && !state.redrawMode,
  })).join("");
  return `
  <div class="stage">
    <header class="top-bar">
      <div class="game-title-small">🏮 LANTERN TIDE</div>
      <div class="top-stats">TURN ${state.turn} · DECK ${state.deck.length} · DISCARD ${state.discard.length} · COMBOS FIRED ${state.combosTotal}</div>
      <div class="top-hint">1-5 play · Space end turn · R redraw</div>
    </header>
    <section class="keeper-row">
      ${lifePanelHtml({ label: "🧙 THE KEEPER", life: state.keeperLife, guard: state.keeperGuard, hurt: state.keeperHurt, charge: state.keeperCharge })}
      ${faceDownHandHtml(state.keeperHandCount)}
      ${intentCardHtml(state)}
    </section>
    <section class="middle-row">
      <div class="middle-left">
        ${playedStripHtml(state)}
        <div class="message-line">${escapeHtml(state.message)}</div>
        ${suitCycleHtml()}
      </div>
      ${comboPanelHtml(state)}
    </section>
    <section class="player-row">
      <div class="player-side">
        ${lifePanelHtml({ label: "YOU — harbour duelist", life: state.playerLife, guard: state.playerGuard, hurt: state.playerHurt, charge: 0 })}
        <div class="energy-row"><span class="energy-label">ENERGY</span>
          <span class="energy-pips">${lanternPips(Math.max(3, state.energy), state.energy)}</span>
          <span class="energy-number">${state.energy}</span></div>
        <div class="button-row">
          <button type="button" class="big-button end-button" data-action="end-turn">END TURN ⏭</button>
          <button type="button" class="big-button redraw-button" data-action="redraw" ${state.redrawUsed ? "disabled" : ""}>
            REDRAW ${state.redrawUsed ? "(used)" : "(1×)"}</button>
        </div>
      </div>
      <div class="hand-zone">
        ${previewLineHtml(state)}
        <div class="player-hand">${hand || `<div class="empty-hand">Hand empty — end your turn to draw back to 5.</div>`}</div>
      </div>
    </section>
    ${floatersHtml(state)}
  </div>`;
}

export function titleScreenHtml() {
  const examples = SUIT_ORDER.map((suitId) => cardHtml(makeCard(suitId, suitId === "stone" ? 8 : 7), { small: true })).join("");
  return `
  <div class="stage title-stage">
    <div class="title-lanterns">🏮 🏮 🏮</div>
    <h1 class="title-name">LANTERN TIDE</h1>
    <p class="title-sub">A 1-vs-1 card duel on the night-harbour table. You and the Keeper: <b>24 LIFE</b> each.</p>
    <div class="title-examples">${examples}</div>
    <div class="title-rules">
      <p>🃏 <b>5 cards, 3 lantern energy a turn.</b> Play hits and guards, then end your turn.</p>
      <p>👁 The Keeper's next move is <b>face-up</b> — guard it, or play the counter suit to <b>INTERRUPT</b> it.</p>
      <p>✨ Chain <b>KINDLED</b> (same suit), <b>CURRENT</b> (3 in a row) and <b>TWINS</b> (same value) combos to win.</p>
    </div>
    ${suitCycleHtml()}
    <button type="button" class="start-button" data-action="start">▶ START DUEL</button>
    <p class="title-keys">Mouse or keys: 1-5 play a card · Space end turn · R redraw · Enter start</p>
  </div>`;
}

export function endScreenHtml(state) {
  const won = state.phase === "won";
  const confetti = won
    ? Array.from({ length: 28 }, (_, i) => `<span class="confetti" style="left:${(i * 37) % 100}%;animation-delay:${(i % 9) * 0.22}s">🏮</span>`).join("")
    : "";
  const score = Math.max(0, state.playerLife * 10 + state.combosTotal * 25 - state.turn * 2 + (won ? 200 : 0));
  return `
  <div class="stage end-stage ${won ? "end-won" : "end-lost"}">
    ${confetti}
    <div class="end-emoji">${won ? "🏆🏮" : "🌊🏮"}</div>
    <h1 class="end-title">${won ? "YOU WIN" : "YOU LOSE"}</h1>
    <p class="end-line">${won ? "The Keeper's lanterns go dark." : "The tide takes your lanterns."}</p>
    <div class="end-stats">
      <div><span>${state.playerLife}</span><label>YOUR LIFE LEFT</label></div>
      <div><span>${state.keeperLife}</span><label>KEEPER LIFE</label></div>
      <div><span>${state.turn}</span><label>TURNS</label></div>
      <div><span>${state.combosTotal}</span><label>COMBOS FIRED</label></div>
      <div><span>${score}</span><label>SCORE</label></div>
    </div>
    <button type="button" class="start-button" data-action="start">${won ? "▶ PLAY AGAIN" : "▶ TRY AGAIN"}</button>
    <p class="title-keys">Press Enter to duel again</p>
  </div>`;
}

export function renderGame(root, state) {
  if (state.phase === "title") root.innerHTML = titleScreenHtml();
  else if (state.phase === "won" || state.phase === "lost") root.innerHTML = endScreenHtml(state);
  else root.innerHTML = tableScreenHtml(state);
}
