# LANTERN TIDE: 40 Harbours

[![Best Card Game](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/c/best-card-game-20261218-0000?ref=p3gwn12d)
[![Rank](https://make.fun/badge/best-card-game-20261218-0000/sichyo03/makefun-lantern-tide-20261218/rank.svg)](https://make.fun/c/best-card-game-20261218-0000?ref=p3gwn12d)
[![Reward](https://make.fun/badge/best-card-game-20261218-0000/sichyo03/makefun-lantern-tide-20261218/reward.svg)](https://make.fun/c/best-card-game-20261218-0000?ref=p3gwn12d)

A complete, static, offline card game: duel the 12 Keepers of the light across a
40-harbour campaign, reading their face-up intents and interrupting them with the
suit cycle. No build step, no external assets, no network — open `game/index.html`
or serve the `game/` folder.

## The scale, exactly as implemented

- **288-card collection** — 4 shape-suits × values 1–12 × 6 rarity tiers
  (Driftwood, Brassbound, Silverglass, Stormforged, Lanternlit, Mythic), every
  combination a named variant (e.g. *Lanternlit Cinder 7*, *Mythic Bastion 12*).
  Suits read by **colour and shape**: ▲ Ember (orange), ● Tide (blue),
  ◆ Leaf (green), ■ Stone (purple). Cards show a big value, suit shape + colour,
  energy-cost pips, effect text and rarity frame.
- **12 named Keepers** (bosses) — Mabel of the Low Pier, Old Brine, Petra the
  Breakwater, Fernwick the Gardener, Captain Cinder, Sister Silt, the Harbour
  Golem, Wispmother, Admiral Ash, Levi the Ninth Tide, the Briar Queen and the
  Great Light Itself — each with a **distinct intent deck** (attack / guard /
  charge / status) and a **passive rule**.
- **40-harbour campaign map** — 5 seas × 8 harbours, unlock progression and deck
  growth persisted in `localStorage`.
- **8 named combos** — Pair of Lanterns, Triple Tide, Full Harbour, Rainbow
  Reef, Stonewall, Ember Chain, Lantern Flush, Mirror Moons — all previewed
  live before you commit a play.
- **10 statuses** with icons and counters — Burn 🔥, Soak 💧, Root 🌿,
  Petrify 🗿, Chill ❄️, Spark ⚡, Bloom 🌸, Guard 🛡️, Charge 🔋, Curse 🌑.
- **Draft-3-pick-1** between harbours (Keeper harbours guarantee a Lanternlit+
  offer), **3 difficulties** (Calm Water / True Tide / Storm Surge), and a
  **daily seeded run** — same date, same Keeper and deck for everyone.
- **Accessibility toggles** — high contrast, big text, reduce motion, mute.
- **Deterministic seeded RNG** (`?seed=` supported), WebAudio synth sound
  effects (no audio files), CSS deal-flip / play-slide / damage-shake /
  lantern-confetti animations.

## How to play

Both sides start at **30 life** with a hand of **5**; you get **3 energy** per
turn. The Keeper's intent is **face-up**: attack, guard, charge or status, with
its suit showing. Play a suit that beats it — **▲ Ember > ◆ Leaf > ● Tide >
▲ Ember**, while ■ Stone is neutral and grants bonus guard — to **INTERRUPT**
and cancel the intent entirely.

1. Select cards (click, or keys **1–5**) and read the **combo preview**: damage,
   guard, statuses, combo names and INTERRUPT are all shown before committing.
2. **Space** plays the selection; **R** redraws once per turn; **Enter** ends
   the turn and the Keeper's intent resolves.
3. Win a harbour to unlock the next node and **draft 3, pick 1** into your deck.
   Clear all 40 harbours to face the Great Light Itself.

Screens are hash-routed for direct staging: `#title`, `#map`, `#duel`,
`#draft`, `#win`, `#loss`. The duel opens pre-staged mid-fight (turn 4, statuses
live, a Pair of Lanterns selected against a charged intent) so the first paint
is a real decision.

## Structure

One job per file: `game/src/cards.js` (288-card collection, combos, statuses,
seeded RNG), `keepers.js` (12 Keepers + 40 harbours), `campaign.js`
(progression, draft, daily, settings), `rules.js` (duel engine + preview),
`render.js` (title / map / duel / draft / win / loss screens), `audio.js`
(WebAudio synth), `input.js` (mouse, keyboard, hash routes), `main.js` (boot),
plus `game/index.html` and `game/style.css`.

## Hand-in note

`main.ts` copies `game/` and `screenshots/` into `MAKEFUN_OUTPUT_DIR` (or
`/output`) and writes `dossier.json` via `buildDossier` from
`vendor/makefun-game.ts`, with the dossier text bundle capped at 163840 bytes.
Screenshots are real captures of the running game at 1152×720:
`01-duel-table.jpg` (cover, mid-duel), `02-title.jpg`, `03-campaign-map.jpg`,
`04-draft.jpg`, `05-win.jpg`, `06-loss.jpg`.
