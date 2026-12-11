// Ashen Spire — the 4 map events.
// One job: event definitions as plain data. A choice lists its effects;
// run.js performs them. `need` disables a choice when the run cannot pay it.
//
// Effect kinds: loseHp, heal, maxHp, gold (negative spends), relicRandom,
// cardRandom (rarity), upgradeRandom, removeRandom, none.

export const EVENTS = [
  {
    id: 'shrine-of-embers', name: 'Shrine of Embers', glyph: '🔥',
    text: 'A small shrine smoulders in the dark. Its ember heart pulses, hungry for an offering.',
    choices: [
      { label: 'Offer blood', desc: 'Lose 8 HP, gain a random relic.',
        need: { hpAbove: 8 },
        effects: [{ kind: 'loseHp', amount: 8 }, { kind: 'relicRandom' }] },
      { label: 'Warm your hands', desc: 'Heal 10 HP.',
        effects: [{ kind: 'heal', amount: 10 }] },
      { label: 'Walk on', desc: 'Leave the shrine alone.',
        effects: [{ kind: 'none' }] },
    ],
  },
  {
    id: 'wandering-merchant', name: 'Wandering Merchant', glyph: '🪙',
    text: 'A peddler with a soot-stained cart blocks the stair. "Cards, friend? Cheap today."',
    choices: [
      { label: 'Buy a card — 40 gold', desc: 'Add a random card to your deck.',
        need: { goldAtLeast: 40 },
        effects: [{ kind: 'gold', amount: -40 }, { kind: 'cardRandom', rarity: 'any' }] },
      { label: 'Sell a card', desc: 'Remove a random card from your deck. Gain 30 gold.',
        need: { deckAbove: 1 },
        effects: [{ kind: 'removeRandom' }, { kind: 'gold', amount: 30 }] },
      { label: 'Walk on', desc: 'Leave the merchant to his cart.',
        effects: [{ kind: 'none' }] },
    ],
  },
  {
    id: 'cursed-well', name: 'Cursed Well', glyph: '🕳',
    text: 'A stone well breathes cold air. Something glints at the bottom, and the water whispers.',
    choices: [
      { label: 'Drink deep', desc: 'Gain 5 Max HP. Lose 5 HP.',
        effects: [{ kind: 'maxHp', amount: 5 }, { kind: 'loseHp', amount: 5 }] },
      { label: 'Drop in 20 gold', desc: 'The well spits back a card.',
        need: { goldAtLeast: 20 },
        effects: [{ kind: 'gold', amount: -20 }, { kind: 'cardRandom', rarity: 'uncommon' }] },
      { label: 'Walk on', desc: 'Some water is better left alone.',
        effects: [{ kind: 'none' }] },
    ],
  },
  {
    id: 'old-librarian', name: 'The Old Librarian', glyph: '📖',
    text: 'An old woman tends a shelf of burnt books. "One page," she says, "for the climb."',
    choices: [
      { label: 'Study a page', desc: 'Upgrade a random card in your deck.',
        effects: [{ kind: 'upgradeRandom' }] },
      { label: 'Borrow a tome', desc: 'Add a random rare card to your deck.',
        effects: [{ kind: 'cardRandom', rarity: 'rare' }] },
      { label: 'Walk on', desc: 'Thank her and climb on.',
        effects: [{ kind: 'none' }] },
    ],
  },
];

export const EVENT_BY_ID = Object.fromEntries(EVENTS.map((e) => [e.id, e]));
