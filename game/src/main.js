// Lantern Tide main: duel state, turn flow, playing cards, combos,
// interrupts, the Keeper's intent execution, and screenshot staging.

import { buildDeck, shuffleDeck, makeCard } from "./cards.js";
import {
  STARTING_LIFE, HAND_SIZE, ENERGY_PER_TURN, KINDLED_BONUS_DAMAGE,
  INTERRUPT_DAMAGE, combosSatisfiedBy, halvedEffect, damageThroughGuard,
  cardInterruptsIntent,
} from "./rules.js";
import { chooseKeeperIntent, intentHeadline } from "./keeper.js";
import { renderGame } from "./render.js";
import { bindAllInput } from "./input.js";
import {
  playCardSnap, playHitSound, playGuardSound, playComboSound,
  playInterruptSound, playWinSound, playLoseSound,
} from "./audio.js";

const root = typeof document !== "undefined" ? document.getElementById("app") : null;

export function freshDuelState() {
  return {
    phase: "title",
    deck: [], discard: [], hand: [], keeperHandCount: HAND_SIZE,
    playerLife: STARTING_LIFE, keeperLife: STARTING_LIFE,
    playerGuard: 0, keeperGuard: 0, keeperCharge: 0,
    energy: ENERGY_PER_TURN, turn: 1, intent: null,
    playedThisTurn: [], combosThisTurn: new Set(), combosTotal: 0,
    redrawUsed: false, redrawMode: false, selectedIndex: 0,
    message: "", floaters: [], playerHurt: false, keeperHurt: false,
  };
}

let state = freshDuelState();
let floaterTimer = null;

function render() {
  if (root) renderGame(root, state);
}

function addFloater(target, kind, text) {
  state.floaters = [...state.floaters.slice(-3), { target, kind, text }];
  if (floaterTimer) clearTimeout(floaterTimer);
  floaterTimer = setTimeout(() => {
    state.floaters = [];
    state.playerHurt = false;
    state.keeperHurt = false;
    render();
  }, 1300);
}

function drawCards(count) {
  for (let i = 0; i < count; i += 1) {
    if (state.deck.length === 0) {
      if (state.discard.length === 0) return;
      state.deck = shuffleDeck(state.discard);
      state.discard = [];
    }
    state.hand.push(state.deck.pop());
  }
}

// Damage the Keeper through its guard; returns life actually lost.
function hitKeeper(amount, label) {
  const result = damageThroughGuard(amount, state.keeperGuard);
  state.keeperGuard = result.guardLeft;
  state.keeperLife = Math.max(0, state.keeperLife - result.landed);
  if (result.landed > 0) {
    state.keeperHurt = true;
    addFloater("keeper", "damage", `-${result.landed}`);
  } else if (result.blocked > 0) {
    addFloater("keeper", "guard", `🛡 blocked ${result.blocked}`);
  }
  return result.landed;
}

function hitPlayer(amount) {
  const result = damageThroughGuard(amount, state.playerGuard);
  state.playerGuard = result.guardLeft;
  state.playerLife = Math.max(0, state.playerLife - result.landed);
  if (result.landed > 0) {
    state.playerHurt = true;
    addFloater("player", "damage", `-${result.landed}`);
  } else if (result.blocked > 0) {
    addFloater("player", "guard", `🛡 blocked ${result.blocked}`);
  }
  return result.landed;
}

function applyPlayerEffect(effect) {
  if (effect.hit > 0) hitKeeper(effect.hit);
  if (effect.guard > 0) {
    state.playerGuard += effect.guard;
    addFloater("player", "guard", `🛡 +${effect.guard}`);
  }
  if (effect.draw > 0) drawCards(effect.draw);
}

function checkDuelEnd() {
  if (state.keeperLife <= 0 && state.phase === "playing") {
    state.phase = "won";
    playWinSound();
    return true;
  }
  if (state.playerLife <= 0 && state.phase === "playing") {
    state.phase = "lost";
    playLoseSound();
    return true;
  }
  return false;
}

function declareKeeperIntent() {
  state.intent = chooseKeeperIntent(state);
  if (state.intent.kind === "attack") state.keeperCharge = 0;
}

function startPlayerTurn() {
  state.energy = ENERGY_PER_TURN;
  state.playedThisTurn = [];
  state.combosThisTurn = new Set();
  state.redrawUsed = false;
  state.redrawMode = false;
  state.playerGuard = 0;
  drawCards(Math.max(0, HAND_SIZE - state.hand.length));
  state.selectedIndex = 0;
  declareKeeperIntent();
  state.message = `Turn ${state.turn}: Keeper declares ${intentHeadline(state.intent)}. Counter it, guard it, or race it.`;
}

export function startDuel() {
  state = freshDuelState();
  state.phase = "playing";
  state.deck = shuffleDeck(buildDeck());
  drawCards(HAND_SIZE);
  startPlayerTurn();
  state.message = "The duel begins. Read the Keeper's face-up intent, then play your hand.";
  render();
}

export function selectCard(index) {
  if (state.phase !== "playing") return;
  if (index !== state.selectedIndex && state.hand[index]) {
    state.selectedIndex = index;
    render();
  }
}

export function toggleRedraw() {
  if (state.phase !== "playing" || state.redrawUsed) return;
  state.redrawMode = !state.redrawMode;
  render();
}

function fireNewCombos(card) {
  const satisfied = combosSatisfiedBy(state.playedThisTurn);
  const fired = [];
  for (const comboId of satisfied) {
    if (!state.combosThisTurn.has(comboId)) {
      state.combosThisTurn.add(comboId);
      state.combosTotal += 1;
      fired.push(comboId);
    }
  }
  for (const comboId of fired) {
    if (comboId === "kindled") {
      addFloater("combo", "combo-text", `KINDLED +${KINDLED_BONUS_DAMAGE}!`);
      hitKeeper(KINDLED_BONUS_DAMAGE, "kindled");
    } else if (comboId === "current") {
      addFloater("combo", "combo-text", "CURRENT: draw 2, +1 energy!");
      state.energy += 1;
      drawCards(2);
    } else if (comboId === "twins") {
      addFloater("combo", "combo-text", "TWINS echo!");
      applyPlayerEffect(halvedEffect(card.effect));
    }
  }
  if (fired.length) playComboSound();
  return fired;
}

export function playCard(index) {
  if (state.phase !== "playing") return;
  const card = state.hand[index];
  if (!card) return;

  if (state.redrawMode) {
    state.hand.splice(index, 1);
    state.discard.push(card);
    state.redrawUsed = true;
    state.redrawMode = false;
    drawCards(1);
    state.selectedIndex = Math.min(index, state.hand.length - 1);
    state.message = `Redrew ${card.name} for a fresh card.`;
    playCardSnap();
    render();
    return;
  }

  if (card.cost > state.energy) {
    state.message = `${card.name} costs ${card.cost} lantern energy — you have ${state.energy}. End the turn or redraw.`;
    render();
    return;
  }

  state.energy -= card.cost;
  state.hand.splice(index, 1);
  state.playedThisTurn.push(card);
  state.selectedIndex = Math.max(0, Math.min(index, state.hand.length - 1));
  playCardSnap();
  if (card.effect.hit > 0) playHitSound();
  if (card.effect.guard > 0) playGuardSound();
  applyPlayerEffect(card.effect);
  state.message = `You play ${card.shape} ${card.name} ${card.value} — ${card.effectText}.`;

  if (cardInterruptsIntent(card, state.intent)) {
    state.intent.interrupted = true;
    state.keeperLife = Math.max(0, state.keeperLife - INTERRUPT_DAMAGE);
    state.keeperHurt = true;
    addFloater("keeper", "damage", `INTERRUPT -${INTERRUPT_DAMAGE}`);
    state.message = `${card.shape} beats the intent suit — INTERRUPT! Keeper loses ${INTERRUPT_DAMAGE} life and its move fizzles.`;
    playInterruptSound();
  }

  const fired = fireNewCombos(card);
  if (fired.length) {
    state.message += ` Combo fired: ${fired.map((id) => id.toUpperCase()).join(" + ")}!`;
  }
  checkDuelEnd();
  render();
}

function executeKeeperIntent() {
  const intent = state.intent;
  if (!intent || intent.interrupted) return "The Keeper's interrupted move fizzles out.";
  if (intent.kind === "attack") {
    const landed = hitPlayer(intent.amount);
    playHitSound();
    return landed > 0
      ? `Keeper attacks for ${intent.amount} — ${landed} gets through your guard.`
      : `Keeper attacks for ${intent.amount} — your guard holds it all.`;
  }
  if (intent.kind === "guard") {
    state.keeperGuard = Math.min(14, state.keeperGuard + intent.amount);
    playGuardSound();
    return `Keeper guards for ${intent.amount}. Hit through ${state.keeperGuard} guard or interrupt next time.`;
  }
  state.keeperCharge += intent.amount;
  return `Keeper charges +${intent.amount} — the next attack will hurt. Interrupt it or guard up.`;
}

export function endTurn() {
  if (state.phase !== "playing") return;
  state.discard.push(...state.playedThisTurn);
  const keeperReport = executeKeeperIntent();
  if (checkDuelEnd()) {
    render();
    return;
  }
  state.turn += 1;
  startPlayerTurn();
  state.message = `${keeperReport} Turn ${state.turn}: Keeper declares ${intentHeadline(state.intent)}.`;
  render();
}

function confirmKey() {
  if (state.phase !== "playing") startDuel();
}

// Deterministic staging for screenshots: real game state, arranged so each
// screen shows the duel at its most readable. ?shot=table|title|win|lose
export function stageScreenshot(name) {
  state = freshDuelState();
  if (name === "title") {
    state.phase = "title";
  } else if (name === "win") {
    state.phase = "won";
    state.playerLife = 14;
    state.keeperLife = 0;
    state.turn = 9;
    state.combosTotal = 6;
  } else if (name === "lose") {
    state.phase = "lost";
    state.playerLife = 0;
    state.keeperLife = 9;
    state.turn = 11;
    state.combosTotal = 4;
  } else {
    state.phase = "playing";
    state.turn = 3;
    state.playerLife = 24;
    state.keeperLife = 18;
    state.playerGuard = 4;
    state.energy = 2;
    state.combosTotal = 2;
    state.hand = [
      makeCard("ember", 5), makeCard("tide", 6), makeCard("leaf", 2),
      makeCard("stone", 4), makeCard("ember", 3),
    ];
    state.playedThisTurn = [makeCard("ember", 2)];
    state.intent = { kind: "attack", suit: "tide", amount: 7, interrupted: false };
    state.deck = buildDeck().slice(0, 17);
    state.discard = buildDeck().slice(17, 23);
    state.selectedIndex = 0;
    state.message = "Your move: Ember pair = KINDLED +3 · Leaf ◆2 interrupts Tide.";
  }
  render();
}

if (root) {
  bindAllInput(root, {
    playCard, endTurn, toggleRedraw, selectCard, startDuel, confirm: confirmKey,
  });
  const shot = new URLSearchParams(window.location.search).get("shot");
  if (shot) stageScreenshot(shot);
  else render();
}
