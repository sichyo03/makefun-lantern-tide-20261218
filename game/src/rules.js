// Lantern Tide rules: the suit cycle that interrupts the Keeper, the three
// combos a hand can chase, and damage soaked by guard.

import { SUITS } from "./cards.js";

export const STARTING_LIFE = 24;
export const HAND_SIZE = 5;
export const ENERGY_PER_TURN = 3;
export const KINDLED_BONUS_DAMAGE = 3;
export const INTERRUPT_DAMAGE = 2;

export const COMBOS = [
  { id: "kindled", name: "KINDLED", recipe: "2 cards, same suit", reward: "+3 damage" },
  { id: "current", name: "CURRENT", recipe: "3 values in a row (4-5-6)", reward: "draw 2, +1 energy" },
  { id: "twins", name: "TWINS", recipe: "2 cards, same value", reward: "2nd effect echoes at half" },
];

// Ember triangle beats Leaf diamond, Leaf beats Tide circle,
// Tide beats Ember. Stone square is neutral: it beats nothing,
// but its guard cards are worth +2 (see cards.js).
export function suitBeats(attackerSuit, defenderSuit) {
  if (!attackerSuit || !defenderSuit) return false;
  return SUITS[attackerSuit].beats === defenderSuit;
}

export function counterSuitFor(suitId) {
  for (const suit of Object.values(SUITS)) {
    if (suit.beats === suitId) return suit.id;
  }
  return null;
}

// Which combos does this set of cards played in one turn already satisfy?
export function combosSatisfiedBy(playedCards) {
  const satisfied = new Set();
  const suitCounts = new Map();
  const valueCounts = new Map();
  for (const card of playedCards) {
    suitCounts.set(card.suit, (suitCounts.get(card.suit) || 0) + 1);
    valueCounts.set(card.value, (valueCounts.get(card.value) || 0) + 1);
  }
  for (const count of suitCounts.values()) {
    if (count >= 2) satisfied.add("kindled");
  }
  for (const count of valueCounts.values()) {
    if (count >= 2) satisfied.add("twins");
  }
  const values = new Set(playedCards.map((card) => card.value));
  for (const value of values) {
    if (values.has(value + 1) && values.has(value + 2)) satisfied.add("current");
  }
  return satisfied;
}

// Combos that playing `candidate` next would newly complete this turn.
// This powers the glowing preview on the combo panel before you commit.
export function combosPreviewedBy(playedCards, candidate, alreadyTriggered) {
  if (!candidate) return new Set();
  const before = combosSatisfiedBy(playedCards);
  const after = combosSatisfiedBy([...playedCards, candidate]);
  const fresh = new Set();
  for (const comboId of after) {
    if (!before.has(comboId) && !alreadyTriggered.has(comboId)) fresh.add(comboId);
  }
  return fresh;
}

// Half of an effect, rounded up: the TWINS echo.
export function halvedEffect(effect) {
  return {
    hit: Math.ceil(effect.hit / 2),
    guard: Math.ceil(effect.guard / 2),
    draw: Math.ceil(effect.draw / 2),
  };
}

// Damage passes through guard first. Returns what actually landed.
export function damageThroughGuard(amount, guard) {
  const blocked = Math.min(amount, Math.max(0, guard));
  return { blocked, landed: amount - blocked, guardLeft: Math.max(0, guard - amount) };
}

// Does playing this card interrupt the Keeper's face-up intent?
// Only a suit that beats the intent's suit interrupts, and only once.
export function cardInterruptsIntent(card, intent) {
  if (!card || !intent || intent.interrupted) return false;
  return suitBeats(card.suit, intent.suit);
}
