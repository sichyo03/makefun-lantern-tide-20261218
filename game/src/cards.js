// Lantern Tide card definitions: 4 suits told apart by shape AND colour,
// a 36-card deck (values 1-9 in every suit), costs and readable effects.

export const SUITS = {
  ember: { id: "ember", name: "Ember", shape: "▲", shapeName: "triangle", color: "#ff7a2f", dark: "#8a3405", beats: "leaf" },
  tide: { id: "tide", name: "Tide", shape: "●", shapeName: "circle", color: "#2fb9ff", dark: "#07557e", beats: "ember" },
  leaf: { id: "leaf", name: "Leaf", shape: "◆", shapeName: "diamond", color: "#43d96b", dark: "#14632c", beats: "tide" },
  stone: { id: "stone", name: "Stone", shape: "■", shapeName: "square", color: "#b78cff", dark: "#4b2a86", beats: null },
};

export const SUIT_ORDER = ["ember", "tide", "leaf", "stone"];

// One short harbour-flavoured name per suit and value (index 0 = value 1).
const CARD_NAMES = {
  ember: ["Spark", "Kindling", "Flare", "Hearth", "Blaze", "Bonfire", "Wildfire", "Furnace", "Sunrise"],
  tide: ["Ripple", "Puddle", "Wave", "Current", "Surge", "Breaker", "Whirlpool", "Maelstrom", "Deluge"],
  leaf: ["Sprout", "Fern", "Vine", "Canopy", "Thicket", "Orchard", "Jungle", "Redwood", "Worldtree"],
  stone: ["Pebble", "Brick", "Slab", "Bastion", "Rampart", "Keep", "Mountain", "Monolith", "Bedrock"],
};

// Lantern-energy cost by value: 1-3 cost 1, 4-6 cost 2, 7-9 cost 3.
export function costForValue(value) {
  if (value <= 3) return 1;
  if (value <= 6) return 2;
  return 3;
}

// The effect printed on a card. Odd values strike, even values guard,
// 7 and 8 mix both worlds, 9 is the finisher. Stone guards for +2 extra.
export function effectForCard(suitId, value) {
  const stoneBonus = suitId === "stone" ? 2 : 0;
  switch (value) {
    case 1: return { hit: 3, guard: 0, draw: 0 };
    case 2: return { hit: 0, guard: 4 + stoneBonus, draw: 0 };
    case 3: return { hit: 4, guard: 0, draw: 0 };
    case 4: return { hit: 0, guard: 6 + stoneBonus, draw: 0 };
    case 5: return { hit: 6, guard: 0, draw: 0 };
    case 6: return { hit: 0, guard: 8 + stoneBonus, draw: 0 };
    case 7: return { hit: 7, guard: 0, draw: 1 };
    case 8: return { hit: 3, guard: 7 + stoneBonus, draw: 0 };
    case 9: return { hit: 10, guard: 0, draw: 0 };
    default: return { hit: 0, guard: 0, draw: 0 };
  }
}

// Short readable effect line, e.g. "HIT 7 · DRAW 1" or "GUARD 8".
export function effectTextForCard(card) {
  const parts = [];
  if (card.effect.hit > 0) parts.push(`HIT ${card.effect.hit}`);
  if (card.effect.guard > 0) parts.push(`GUARD ${card.effect.guard}`);
  if (card.effect.draw > 0) parts.push(`DRAW ${card.effect.draw}`);
  return parts.join(" · ");
}

// Build one card object with everything the table needs to show.
export function makeCard(suitId, value) {
  const suit = SUITS[suitId];
  const card = {
    id: `${suitId}-${value}`,
    suit: suitId,
    suitName: suit.name,
    shape: suit.shape,
    color: suit.color,
    value,
    cost: costForValue(value),
    name: CARD_NAMES[suitId][value - 1],
    effect: effectForCard(suitId, value),
  };
  card.effectText = effectTextForCard(card);
  return card;
}

// The full 36-card deck: every suit, values 1 through 9.
export function buildDeck() {
  const deck = [];
  for (const suitId of SUIT_ORDER) {
    for (let value = 1; value <= 9; value += 1) {
      deck.push(makeCard(suitId, value));
    }
  }
  return deck;
}

// Fisher-Yates shuffle with an injectable random source (tests stay seeded).
export function shuffleDeck(deck, random = Math.random) {
  const cards = deck.slice();
  for (let i = cards.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}
