// Ashen Spire — shared constants and palette.
// One job: every number the rest of the game agrees on lives here.

export const VIEW = { width: 1280, height: 800 };

export const PLAYER = {
  maxHp: 68,
  startGold: 55,
  energyPerTurn: 3,
  drawPerTurn: 5,
  maxHand: 10,
};

export const RUN = {
  floors: 10, // map floors; the boss sits on floor 11
  restHealFraction: 0.3,
  cardRewardCount: 3,
  cardRewardRarity: { common: 0.55, uncommon: 0.32, rare: 0.13 },
  twoEnemyChanceFromFloor4: 0.55,
};

export const SHOP = {
  cardCount: 4,
  commonPrice: [45, 60],
  uncommonPrice: [68, 85],
  rarePrice: [135, 160],
  relicPrice: [150, 170],
  removePrice: 75,
};

export const GOLD = {
  enemy: [8, 20],
  elite: [25, 35],
  boss: [40, 50],
};

// Charcoal, amber and parchment.
export const PALETTE = {
  bg: '#171310',
  bgDeep: '#100d0b',
  panel: '#241c17',
  panelEdge: '#4a382a',
  parchment: '#e8d9b8',
  parchmentDim: '#c9b48c',
  ink: '#2a211a',
  amber: '#e8a33d',
  amberBright: '#ffc65c',
  ember: '#d95f2e',
  red: '#c9503c',
  blue: '#4f7fa8',
  purple: '#8a6fc0',
  green: '#7ba05b',
  gold: '#e8c15a',
  hpRed: '#b03a2e',
  hpGreen: '#7ba05b',
  blockBlue: '#5b8fb0',
  muted: '#8a7a68',
};

export const CARD_COLORS = {
  attack: '#c9503c',
  skill: '#4f7fa8',
  power: '#8a6fc0',
};

export const CARD_GLYPHS = {
  attack: '⚔',
  skill: '🛡',
  power: '✦',
};

export const FLOOR_BANDS = [
  { from: 1, to: 3, tier: 'weak' },
  { from: 4, to: 6, tier: 'mid' },
  { from: 7, to: 9, tier: 'strong' },
];
