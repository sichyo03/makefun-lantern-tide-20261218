/* LANTERN TIDE — keepers.js
   One job: the opposition and the world. 12 named Keepers, each with a
   distinct face-up intent deck and a passive rule, plus the 40-harbour
   campaign map (5 seas × 8 harbours). */
(function () {
  'use strict';
  var LT = (window.LT = window.LT || {});

  /* Intent kinds the Keeper telegraphs face-up every turn:
     attack (suit + damage) · guard (gain guard) · charge (next attack +4)
     status (apply a status to you). Counter the suit to INTERRUPT. */
  function intent(kind, suit, amount, label) { return { kind: kind, suit: suit, amount: amount, label: label }; }
  LT.INTENT_ICONS = { attack: '⚔️', guard: '🛡️', charge: '🔋', status: '✨' };

  LT.KEEPERS = [
    { id: 'mabel',   name: 'Mabel of the Low Pier', emblem: '🪔', suit: 'ember', life: 30, sea: 0,
      passive: 'Kindling: her Burn stacks tick for +1.',
      taunt: 'Mind the sparks, love. The pier is dry this year.',
      deck: [intent('attack','ember',6,'Cinder Toss'), intent('status','ember',1,'Scatter Embers'),
             intent('attack','ember',8,'Lantern Swing'), intent('guard','stone',6,'Coal Sacks')] },
    { id: 'brine',   name: 'Old Brine', emblem: '🌊', suit: 'tide', life: 32, sea: 0,
      passive: 'Undertow: Soak on you also drains 1 energy every other turn.',
      taunt: 'The tide takes what the tide is owed.',
      deck: [intent('attack','tide',6,'Wave Slap'), intent('status','tide',2,'Drench'),
             intent('charge','tide',0,'Gather the Swell'), intent('attack','tide',10,'Breaker')] },
    { id: 'petra',   name: 'Petra the Breakwater', emblem: '🧱', suit: 'stone', life: 36, sea: 0,
      passive: 'Breakwater: gains 2 guard whenever you play Stone.',
      taunt: 'Waves have argued with me for forty years. I remain.',
      deck: [intent('guard','stone',9,'Raise the Wall'), intent('attack','stone',7,'Quarry Drop'),
             intent('status','stone',1,'Stone Stare'), intent('attack','stone',9,'Avalanche Shoulder')] },
    { id: 'fern',    name: 'Fernwick the Gardener', emblem: '🌿', suit: 'leaf', life: 31, sea: 1,
      passive: 'Overgrowth: heals 2 whenever a Root stack expires.',
      taunt: 'Everything here grows. Even your mistakes.',
      deck: [intent('status','leaf',2,'Creeping Vines'), intent('attack','leaf',7,'Thorn Lash'),
             intent('guard','leaf',7,'Hedge Wall'), intent('attack','leaf',9,'Canopy Fall')] },
    { id: 'cinder',  name: 'Captain Cinder', emblem: '🔥', suit: 'ember', life: 34, sea: 1,
      passive: 'Powder Keg: at half life, attacks gain +3.',
      taunt: 'I sank my own ship once. For the light it made.',
      deck: [intent('charge','ember',0,'Light the Fuse'), intent('attack','ember',11,'Broadside'),
             intent('attack','ember',7,'Cutlass of Coals'), intent('status','ember',2,'Oil the Deck')] },
    { id: 'sister',  name: 'Sister Silt', emblem: '🐚', suit: 'tide', life: 33, sea: 1,
      passive: 'Silt Veil: the first status you apply each duel is cleansed.',
      taunt: 'The river remembers every name. Yours is smudged.',
      deck: [intent('status','tide',2,'Silt Curse'), intent('attack','tide',8,'Drowning Bell'),
             intent('guard','tide',8,'Foam Shroud'), intent('charge','tide',0,'Deep Breath')] },
    { id: 'golem',   name: 'The Harbour Golem', emblem: '🗿', suit: 'stone', life: 40, sea: 2,
      passive: 'Granite Skin: combo bonus damage against it is halved.',
      taunt: '… (it points at the harbour rules, carved in stone)',
      deck: [intent('attack','stone',9,'Fist of the Pier'), intent('guard','stone',12,'Become the Wall'),
             intent('status','stone',2,'Petrifying Gaze'), intent('attack','stone',12,'Crane Drop')] },
    { id: 'wisp',    name: 'Wispmother', emblem: '👻', suit: 'leaf', life: 32, sea: 2,
      passive: 'False Lights: her intent suit is hidden every third turn.',
      taunt: 'Follow my little lights, sailor. They know a shortcut.',
      deck: [intent('status','leaf',2,'Will-o’-Wisp'), intent('attack','leaf',8,'Cold Hands'),
             intent('charge','leaf',0,'Gather the Drowned'), intent('attack','leaf',11,'Marsh Ambush')] },
    { id: 'admiral', name: 'Admiral Ash', emblem: '⚓', suit: 'ember', life: 38, sea: 3,
      passive: 'Fleet Orders: charge intents also grant 4 guard.',
      taunt: 'I have burned better harbours than this for less.',
      deck: [intent('attack','ember',9,'Signal Flare'), intent('charge','ember',0,'Full Sail'),
             intent('attack','ember',13,'Incendiary Salvo'), intent('guard','stone',8,'Iron Hull')] },
    { id: 'levi',    name: 'Levi, the Ninth Tide', emblem: '🐙', suit: 'tide', life: 42, sea: 3,
      passive: 'Ninth Tide: every 3rd turn his attack splashes 3 through guard.',
      taunt: 'Eight tides came before me. Count what is left of them.',
      deck: [intent('attack','tide',9,'Tentacle Sweep'), intent('status','tide',2,'Ink the Water'),
             intent('charge','tide',0,'Rise'), intent('attack','tide',14,'The Ninth Tide')] },
    { id: 'briar',   name: 'Briar Queen', emblem: '👑', suit: 'leaf', life: 40, sea: 4,
      passive: 'Thorn Crown: when you Interrupt her, take 2 thorn damage.',
      taunt: 'Kneel, or be planted. The garden accepts both.',
      deck: [intent('status','leaf',3,'Crown of Thorns'), intent('attack','leaf',10,'Rose Guillotine'),
             intent('guard','leaf',10,'Briar Maze'), intent('attack','leaf',12,'Harvest')] },
    { id: 'great',   name: 'The Great Light Itself', emblem: '🌟', suit: 'stone', life: 48, sea: 4,
      passive: 'All Suits: cycles Ember → Tide → Leaf → Stone intents in order.',
      taunt: 'Every lantern you lit was a letter. I have come to read them.',
      deck: [intent('attack','ember',10,'First Ray'), intent('attack','tide',10,'Second Ray'),
             intent('attack','leaf',10,'Third Ray'), intent('attack','stone',12,'The Beam')] }
  ];
  LT.keeperById = function (id) {
    for (var i = 0; i < LT.KEEPERS.length; i++) if (LT.KEEPERS[i].id === id) return LT.KEEPERS[i];
    return LT.KEEPERS[0];
  };

  /* ---------- 5 seas × 8 harbours = 40-node campaign ---------- */
  LT.SEAS = [
    { name: 'Sea I · The Kindling Shallows', colour: '#ff7a1a' },
    { name: 'Sea II · The Green Reach',      colour: '#25c05e' },
    { name: 'Sea III · The Drowned Roads',   colour: '#1e9bff' },
    { name: 'Sea IV · The Ashen Fleet',      colour: '#ffb52e' },
    { name: 'Sea V · The Last Light',        colour: '#a55eea' }
  ];
  var HARBOUR_NAMES = [
    'Low Pier', 'Gullmarket', 'Saltstairs', 'First Bell', 'Coalwharf', 'Minnow Dock', 'Tidegate', 'Mabel’s End',
    'Fern Landing', 'Moss Chapel', 'Vinebridge', 'Thornmarket', 'Sister’s Ford', 'Pollen Port', 'Rootcellar', 'Cinder’s Rest',
    'Siltmouth', 'Drowned Bell', 'Foamsteps', 'Wispmarsh', 'Golem’s Foot', 'Sunken Arcade', 'Cold Lanterns', 'Silt Throne',
    'Ash Anchorage', 'Signal Rock', 'Powder Bay', 'Iron Hull Yard', 'Ninth Buoy', 'Tentacle Reef', 'Admiral’s Fall', 'Levi’s Door',
    'Briar Steps', 'Rose Harbour', 'Thorn Crown', 'Petal Docks', 'Mirror Water', 'Moon Market', 'Final Stair', 'The Great Light'
  ];
  /* Keeper harbours: the 12 bosses sit at rising nodes; the rest are duels
     against harbour wardens who borrow the nearest Keeper’s deck. */
  var KEEPER_NODES = [7, 15, 19, 11, 23, 13, 20, 27, 31, 35, 37, 39];
  LT.HARBOURS = HARBOUR_NAMES.map(function (name, i) {
    var keeperIdx = KEEPER_NODES.indexOf(i);
    var sea = Math.floor(i / 8);
    var warden = LT.KEEPERS[Math.min(11, Math.floor(i / 3.4))];
    return {
      index: i, name: name, sea: sea, node: (i % 8) + 1,
      isKeeper: keeperIdx >= 0,
      keeperId: keeperIdx >= 0 ? LT.KEEPERS[keeperIdx].id : warden.id,
      wardenName: keeperIdx >= 0 ? LT.KEEPERS[keeperIdx].name : name + ' Warden',
      lifeBonus: Math.floor(i / 6),
      reward: keeperIdx >= 0 ? 'Draft a Lanternlit+ card' : 'Draft 3, pick 1'
    };
  });
})();
