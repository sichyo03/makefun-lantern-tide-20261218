// The Keeper: a lighthouse keeper who duels across the harbour table.
// Its next move is always face-up as an intent card, so every turn you can
// read it, guard against it, or interrupt it with the counter suit.

import { SUITS, SUIT_ORDER } from "./cards.js";

// Intent kinds the Keeper can declare at the start of your turn.
export const INTENT_KINDS = {
  attack: { label: "ATTACK", verb: "hits you for" },
  guard: { label: "GUARD", verb: "guards for" },
  charge: { label: "CHARGE", verb: "charges the next attack by" },
};

function pickSuit(random) {
  return SUIT_ORDER[Math.floor(random() * SUIT_ORDER.length)];
}

// Choose the Keeper's next intent. It presses harder as the duel goes on,
// guards when hurt, and sometimes charges a bigger blow for next turn.
export function chooseKeeperIntent(state, random = Math.random) {
  const turn = state.turn;
  const keeperHurt = state.keeperLife <= 9;
  const roll = random();
  let kind = "attack";
  if (keeperHurt && roll < 0.4) kind = "guard";
  else if (roll < 0.22) kind = "charge";
  else if (roll < 0.38) kind = "guard";

  const suit = pickSuit(random);
  let amount;
  if (kind === "attack") amount = 5 + Math.floor(random() * 4) + Math.min(3, Math.floor(turn / 3)) + (state.keeperCharge || 0);
  else if (kind === "guard") amount = 5 + Math.floor(random() * 4);
  else amount = 3 + Math.floor(random() * 3);

  return { kind, suit, amount, interrupted: false };
}

// One readable line for the intent card, e.g. "ATTACK 7" with its suit.
export function intentHeadline(intent) {
  return `${INTENT_KINDS[intent.kind].label} ${intent.amount}`;
}

export function intentSuitLabel(intent) {
  const suit = SUITS[intent.suit];
  return `${suit.shape} ${suit.name}`;
}

// What happens if the intent is left alone until you end your turn.
export function describeIntent(intent) {
  if (intent.interrupted) return "Interrupted! The Keeper reels and loses 2 life.";
  const suit = SUITS[intent.suit];
  return `Keeper ${INTENT_KINDS[intent.kind].verb} ${intent.amount} (${suit.shape} ${suit.name}).`;
}
