// Ashen Spire — the 8 relics.
// One job: relic definitions. Each relic is plain data; run.js and combat.js
// read the `hook` field to know when it fires and the `amount` to know how much.

export const RELICS = [
  { id: 'ember-heart', name: 'Ember Heart', hook: 'onPickup', amount: 8,
    text: '+8 Max HP. Heal 8 HP when picked up.' },
  { id: 'cinder-charm', name: 'Cinder Charm', hook: 'combatStart', amount: 4,
    text: 'At the start of combat, gain 4 Block.' },
  { id: 'whetstone', name: 'Whetstone', hook: 'firstAttack', amount: 3,
    text: 'Your first Attack each turn deals +3 damage.' },
  { id: 'lantern-of-wren', name: 'Lantern of Wren', hook: 'turnOne', amount: 1,
    text: 'On turn 1 of each combat, gain 1 Energy.' },
  { id: 'ashen-coin', name: 'Ashen Coin', hook: 'gold', amount: 25,
    text: 'Gain 25% more gold.' },
  { id: 'thorn-crown', name: 'Thorn Crown', hook: 'combatStart', amount: 2,
    text: 'At the start of combat, gain 2 Thorns.', thorns: 2 },
  { id: 'old-bandage', name: 'Old Bandage', hook: 'combatEnd', amount: 4,
    text: 'After combat, heal 4 HP.' },
  { id: 'burning-lens', name: 'Burning Lens', hook: 'burnDealt', amount: 1,
    text: 'Burn you apply is +1.' },
];

export const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));

export function hasRelic(run, id) {
  return run.relics.some((r) => r === id);
}

// Gold after the Ashen Coin's +25% (rounded down).
export function goldWithRelics(run, amount) {
  if (hasRelic(run, 'ashen-coin')) return Math.floor(amount * 1.25);
  return amount;
}
