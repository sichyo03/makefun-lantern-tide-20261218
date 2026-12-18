# Lantern Tide 🏮

[![make.fun competition](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/c/best-card-game-20261218-0000?ref=p3gwn12d)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/sichyo03/makefun-lantern-tide-20261218/rank.svg)](https://make.fun/c/best-card-game-20261218-0000?ref=p3gwn12d)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/sichyo03/makefun-lantern-tide-20261218/reward.svg)](https://make.fun/c/best-card-game-20261218-0000?ref=p3gwn12d)

A 1-vs-1 card duel on a night-harbour table against the Keeper. Both duelists start at
**24 LIFE**. You hold **5 cards** and get **3 lantern energy** per turn; the Keeper's next
move is always **face-up** as an intent card (ATTACK 7, GUARD 6, CHARGE +4), so every hand
is a decision: race it, guard it, or play the counter suit to **INTERRUPT** it (intent
cancelled, Keeper loses 2 life).

## The deck and the suits

- **36 cards**: 4 suits × values 1–9, costs 1–3 lantern pips, every effect printed on the card.
- Suits are told apart by **colour and shape**: Ember ▲ orange triangle, Tide ● blue circle,
  Leaf ◆ green diamond, Stone ■ purple square.
- Suit cycle shown on the table: Ember ▲ beats Leaf ◆, Leaf ◆ beats Tide ●, Tide ● beats
  Ember ▲; Stone ■ is neutral but its guard cards are worth **+2**.
- Odd values strike (HIT 3–10), even values guard (GUARD 4–8), 7 hits 7 and draws 1,
  8 guards 7 and hits 3, 9 is the HIT 10 finisher.

## Three ways to combine a hand

- **KINDLED** — 2 cards of the same suit in one turn: **+3 damage**.
- **CURRENT** — 3 values in a row (4-5-6, any suits): **draw 2, +1 energy**.
- **TWINS** — 2 cards of the same value: the second effect **echoes at half**, rounded up.

The combo panel previews what the selected card would fire before you commit, and you may
**REDRAW** (discard 1, draw 1) once per turn. Win by taking the Keeper to 0 life; the win
and loss screens score life left, turns and combos fired.

## Play it

Static files, no build step, no network: serve `game/` with any static HTTP server and open
`game/index.html` in desktop Chrome. Mouse: click cards and buttons. Keyboard: **1–5** play
a card, **Space/E** end turn, **R** redraw, **Enter** start/restart. Sound is synthesized
with WebAudio; there are no external assets or libraries.

## Hand-in

`node main.ts` (Node 22) copies `game/` and `screenshots/` to `MAKEFUN_OUTPUT_DIR`
(or `/output`) and writes `dossier.json` via `buildDossier` from `vendor/makefun-game.ts`.

Built for the [make.fun best card game competition](https://make.fun/c/best-card-game-20261218-0000?ref=p3gwn12d).
