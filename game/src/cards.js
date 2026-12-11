// Ashen Spire — the 34 cards.
// One job: the card catalogue. Every card is plain data; combat.js reads the
// fields and performs them, so a card never carries code of its own.
//
// Field guide: dmg (per hit), hits, all (hits every enemy), block, draw,
// energy (gain), heal, vuln, weak, burn, str, thorns, power (grants a power),
// exhaust, selfHp (lose this much HP when played), drain (heal = damage dealt),
// special (a rule combat.js handles by name). `up` overrides fields when upgraded.

export const CARDS = [
  // ---- Starter (the opening deck of 10) ----
  { id: 'spark-slash', name: 'Spark Slash', type: 'attack', cost: 1, rarity: 'starter',
    dmg: 6, text: 'Deal 6 damage.', up: { dmg: 9 }, upText: 'Deal 9 damage.' },
  { id: 'ash-guard', name: 'Ash Guard', type: 'skill', cost: 1, rarity: 'starter',
    block: 5, text: 'Gain 5 Block.', up: { block: 8 }, upText: 'Gain 8 Block.' },
  { id: 'kindling', name: 'Kindling', type: 'skill', cost: 0, rarity: 'starter',
    draw: 2, text: 'Draw 2 cards.', up: { draw: 3 }, upText: 'Draw 3 cards.' },
  { id: 'ember-burst', name: 'Ember Burst', type: 'attack', cost: 2, rarity: 'starter',
    dmg: 9, text: 'Deal 9 damage.', up: { dmg: 13 }, upText: 'Deal 13 damage.' },

  // ---- Common ----
  { id: 'cinder-jab', name: 'Cinder Jab', type: 'attack', cost: 1, rarity: 'common',
    dmg: 4, hits: 2, text: 'Deal 4 damage twice.', up: { dmg: 5 }, upText: 'Deal 5 damage twice.' },
  { id: 'sear', name: 'Sear', type: 'attack', cost: 1, rarity: 'common',
    dmg: 7, vuln: 1, text: 'Deal 7 damage. Apply 1 Vulnerable.', up: { dmg: 10 }, upText: 'Deal 10 damage. Apply 1 Vulnerable.' },
  { id: 'flare-lash', name: 'Flare Lash', type: 'attack', cost: 1, rarity: 'common',
    dmg: 8, burn: 3, text: 'Deal 8 damage. Apply 3 Burn.', up: { dmg: 11, burn: 4 }, upText: 'Deal 11 damage. Apply 4 Burn.' },
  { id: 'ashen-edge', name: 'Ashen Edge', type: 'attack', cost: 1, rarity: 'common',
    dmg: 5, draw: 1, text: 'Deal 5 damage. Draw 1 card.', up: { dmg: 8 }, upText: 'Deal 8 damage. Draw 1 card.' },
  { id: 'stonewall', name: 'Stonewall', type: 'skill', cost: 2, rarity: 'common',
    block: 12, text: 'Gain 12 Block.', up: { block: 16 }, upText: 'Gain 16 Block.' },
  { id: 'smoke-veil', name: 'Smoke Veil', type: 'skill', cost: 1, rarity: 'common',
    block: 4, weak: 1, text: 'Gain 4 Block. Apply 1 Weak.', up: { block: 7 }, upText: 'Gain 7 Block. Apply 1 Weak.' },
  { id: 'focus', name: 'Focus', type: 'skill', cost: 0, rarity: 'common',
    energy: 1, draw: 1, text: 'Gain 1 Energy. Draw 1 card.', up: { draw: 2 }, upText: 'Gain 1 Energy. Draw 2 cards.' },
  { id: 'ember-spark', name: 'Ember Spark', type: 'attack', cost: 0, rarity: 'common',
    dmg: 3, text: 'Deal 3 damage.', up: { dmg: 5 }, upText: 'Deal 5 damage.' },
  { id: 'hot-coals', name: 'Hot Coals', type: 'attack', cost: 1, rarity: 'common',
    dmg: 4, burn: 2, all: true, text: 'Deal 4 damage and apply 2 Burn to ALL enemies.', up: { dmg: 6, burn: 3 }, upText: 'Deal 6 damage and apply 3 Burn to ALL enemies.' },
  { id: 'quench', name: 'Quench', type: 'skill', cost: 1, rarity: 'common',
    block: 7, draw: 1, text: 'Gain 7 Block. Draw 1 card.', up: { block: 10 }, upText: 'Gain 10 Block. Draw 1 card.' },

  // ---- Uncommon ----
  { id: 'double-cut', name: 'Double Cut', type: 'attack', cost: 1, rarity: 'uncommon',
    dmg: 3, hits: 3, text: 'Deal 3 damage three times.', up: { dmg: 4 }, upText: 'Deal 4 damage three times.' },
  { id: 'wildfire', name: 'Wildfire', type: 'attack', cost: 2, rarity: 'uncommon',
    dmg: 14, exhaust: true, text: 'Deal 14 damage. Exhaust.', up: { dmg: 18 }, upText: 'Deal 18 damage. Exhaust.' },
  { id: 'rally', name: 'Rally', type: 'skill', cost: 1, rarity: 'uncommon',
    draw: 3, text: 'Draw 3 cards.', up: { draw: 4 }, upText: 'Draw 4 cards.' },
  { id: 'brace', name: 'Brace', type: 'skill', cost: 1, rarity: 'uncommon',
    block: 6, str: 1, text: 'Gain 6 Block and 1 Strength.', up: { block: 9 }, upText: 'Gain 9 Block and 1 Strength.' },
  { id: 'cinder-storm', name: 'Cinder Storm', type: 'attack', cost: 2, rarity: 'uncommon',
    dmg: 5, burn: 2, all: true, text: 'Deal 5 damage and apply 2 Burn to ALL enemies.', up: { dmg: 8, burn: 3 }, upText: 'Deal 8 damage and apply 3 Burn to ALL enemies.' },
  { id: 'drain-ember', name: 'Drain Ember', type: 'attack', cost: 1, rarity: 'uncommon',
    dmg: 6, drain: true, text: 'Deal 6 damage. Heal for the damage dealt.', up: { dmg: 9 }, upText: 'Deal 9 damage. Heal for the damage dealt.' },
  { id: 'shatter', name: 'Shatter', type: 'attack', cost: 1, rarity: 'uncommon',
    dmg: 10, special: 'shatter', text: 'Deal 10 damage. +6 if the target is Vulnerable.', up: { dmg: 13, specialBonus: 9 }, upText: 'Deal 13 damage. +9 if the target is Vulnerable.' },
  { id: 'soul-brand', name: 'Soul Brand', type: 'attack', cost: 1, rarity: 'uncommon',
    dmg: 5, vuln: 2, weak: 1, text: 'Deal 5 damage. Apply 2 Vulnerable and 1 Weak.', up: { dmg: 8 }, upText: 'Deal 8 damage. Apply 2 Vulnerable and 1 Weak.' },

  // ---- Rare ----
  { id: 'phoenix-rise', name: 'Phoenix Rise', type: 'power', cost: 2, rarity: 'rare',
    power: 'phoenix', text: 'Each Attack applies 2 Burn to its target.', up: { powerAmount: 3 }, upText: 'Each Attack applies 3 Burn to its target.' },
  { id: 'thornmail', name: 'Thornmail', type: 'power', cost: 1, rarity: 'rare',
    power: 'thornmail', text: 'Gain 4 Thorns.', up: { powerAmount: 6 }, upText: 'Gain 6 Thorns.' },
  { id: 'burning-heart', name: 'Burning Heart', type: 'power', cost: 1, rarity: 'rare',
    power: 'burning-heart', text: 'At the start of your turn, apply 3 Burn to ALL enemies.', up: { powerAmount: 5 }, upText: 'At the start of your turn, apply 5 Burn to ALL enemies.' },
  { id: 'iron-resolve', name: 'Iron Resolve', type: 'power', cost: 1, rarity: 'rare',
    power: 'iron-resolve', text: 'At the start of your turn, gain 5 Block.', up: { powerAmount: 8 }, upText: 'At the start of your turn, gain 8 Block.' },
  { id: 'ember-soul', name: 'Ember Soul', type: 'power', cost: 2, rarity: 'rare',
    power: 'ember-soul', text: 'Every 3rd card you play each turn, gain 1 Strength.', up: { powerAmount: 2 }, upText: 'Every 3rd card you play each turn, gain 2 Strength.' },
  { id: 'execution', name: 'Execution', type: 'attack', cost: 3, rarity: 'rare',
    dmg: 24, exhaust: true, text: 'Deal 24 damage. Exhaust.', up: { dmg: 30 }, upText: 'Deal 30 damage. Exhaust.' },
  { id: 'meteor', name: 'Meteor', type: 'attack', cost: 2, rarity: 'rare',
    dmg: 16, all: true, exhaust: true, text: 'Deal 16 damage to ALL enemies. Exhaust.', up: { dmg: 20 }, upText: 'Deal 20 damage to ALL enemies. Exhaust.' },
  { id: 'time-ember', name: 'Time Ember', type: 'skill', cost: 1, rarity: 'rare',
    energy: 2, draw: 2, exhaust: true, text: 'Gain 2 Energy and draw 2 cards. Exhaust.', up: { energy: 3 }, upText: 'Gain 3 Energy and draw 2 cards. Exhaust.' },
  { id: 'guard-wall', name: 'Guard Wall', type: 'skill', cost: 2, rarity: 'rare',
    block: 18, text: 'Gain 18 Block.', up: { block: 24 }, upText: 'Gain 24 Block.' },
  { id: 'blood-ember', name: 'Blood Ember', type: 'attack', cost: 0, rarity: 'rare',
    dmg: 4, selfHp: 2, text: 'Deal 4 damage. Lose 2 HP.', up: { dmg: 7 }, upText: 'Deal 7 damage. Lose 2 HP.' },
  { id: 'last-stand', name: 'Last Stand', type: 'attack', cost: 1, rarity: 'rare',
    dmg: 6, special: 'last-stand', text: 'Deal 12 damage if your HP is at most half, else 6.', up: { dmg: 8, specialDmg: 16 }, upText: 'Deal 16 damage if your HP is at most half, else 8.' },
  { id: 'guardian-oath', name: 'Guardian Oath', type: 'power', cost: 1, rarity: 'rare',
    power: 'guardian-oath', text: 'At the start of your turn, gain 1 Strength.', up: { powerAmount: 2 }, upText: 'At the start of your turn, gain 2 Strength.' },
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

export const STARTER_DECK = [
  'spark-slash', 'spark-slash', 'spark-slash', 'spark-slash',
  'ash-guard', 'ash-guard', 'ash-guard',
  'kindling', 'kindling',
  'ember-burst',
];

// A deck entry: { id, upgraded }. The same shape the save, the shop and
// rewards all share.
export function makeCard(id, upgraded = false) {
  return { id, upgraded };
}

// The card's stats with its upgrade applied (only when upgraded).
export function cardStats(entry) {
  const def = CARD_BY_ID[entry.id];
  const stats = entry.upgraded ? { ...def, ...def.up } : { ...def };
  // Keep the base text fields intact: `up` only overrides numbers.
  stats.text = entry.upgraded && def.upText ? def.upText : def.text;
  stats.upgraded = entry.upgraded;
  return stats;
}

export function cardsByRarity(rarity) {
  return CARDS.filter((c) => c.rarity === rarity);
}

// Roll a reward rarity: common 55% / uncommon 32% / rare 13%.
export function rollRewardRarity(rng) {
  const roll = rng.next();
  if (roll < 0.55) return 'common';
  if (roll < 0.87) return 'uncommon';
  return 'rare';
}
