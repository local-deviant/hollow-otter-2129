// Ashen Spire — the 14 enemies.
// One job: enemy definitions with their HP ranges and their move sets.
// A move: { name, kind, ... } where kind is attack | block | buff | debuff.
//   attack: dmg per hit, hits
//   block: amount of Block the enemy gains
//   buff: str gained
//   debuff: vuln / weak / burn / thorns applied to the player
// weight picks the move; combat.js never repeats the same move twice in a row
// while another move is available.

export const ENEMIES = [
  { id: 'cinder-rat', name: 'Cinder Rat', glyph: 'R', color: '#8a5a3c', hp: [20, 25], tier: 'weak', gold: [8, 20],
    moves: [
      { name: 'Bite', kind: 'attack', dmg: 5, hits: 1, weight: 3 },
      { name: 'Gnaw', kind: 'attack', dmg: 3, hits: 2, weight: 2 },
    ] },
  { id: 'rust-hound', name: 'Rust Hound', glyph: 'H', color: '#7a6a55', hp: [28, 33], tier: 'weak', gold: [8, 20],
    moves: [
      { name: 'Rust Bite', kind: 'attack', dmg: 6, hits: 1, weight: 3 },
      { name: 'Howl', kind: 'buff', str: 3, weight: 1 },
      { name: 'Snap', kind: 'attack', dmg: 4, hits: 2, weight: 2 },
    ] },
  { id: 'gloom-wisp', name: 'Gloom Wisp', glyph: 'W', color: '#6a7a9a', hp: [16, 20], tier: 'weak', gold: [8, 20],
    moves: [
      { name: 'Hex Touch', kind: 'attack', dmg: 4, hits: 1, weak: 1, weight: 2 },
      { name: 'Gloom Hex', kind: 'debuff', vuln: 1, weight: 2 },
      { name: 'Wisp Lash', kind: 'attack', dmg: 6, hits: 1, weight: 2 },
    ] },
  { id: 'ash-imp', name: 'Ash Imp', glyph: 'I', color: '#c9503c', hp: [24, 29], tier: 'weak', gold: [8, 20],
    moves: [
      { name: 'Ember Toss', kind: 'attack', dmg: 3, hits: 2, weight: 3 },
      { name: 'Cackle', kind: 'debuff', vuln: 1, weight: 1 },
      { name: 'Imp Stab', kind: 'attack', dmg: 7, hits: 1, weight: 2 },
    ] },
  { id: 'soot-golem', name: 'Soot Golem', glyph: 'G', color: '#5a5a5a', hp: [40, 46], tier: 'mid', gold: [8, 20],
    moves: [
      { name: 'Slam', kind: 'attack', dmg: 9, hits: 1, weight: 3 },
      { name: 'Harden', kind: 'block', amount: 10, weight: 2 },
      { name: 'Shove', kind: 'attack', dmg: 6, hits: 1, weight: 2 },
    ] },
  { id: 'cinder-bat', name: 'Cinder Bat', glyph: 'B', color: '#9a6a4a', hp: [18, 23], tier: 'mid', gold: [8, 20],
    moves: [
      { name: 'Swarm Bites', kind: 'attack', dmg: 2, hits: 3, weight: 3 },
      { name: 'Fire Screech', kind: 'attack', dmg: 5, hits: 1, burn: 2, weight: 2 },
    ] },
  { id: 'hollow-squire', name: 'Hollow Squire', glyph: 'S', color: '#7a7a8a', hp: [34, 40], tier: 'mid', gold: [8, 20],
    moves: [
      { name: 'Hollow Cut', kind: 'attack', dmg: 8, hits: 1, weight: 3 },
      { name: 'Raise Shield', kind: 'block', amount: 8, weight: 2 },
      { name: 'Oath', kind: 'buff', str: 2, weight: 1 },
    ] },
  { id: 'ember-snake', name: 'Ember Snake', glyph: 'E', color: '#b06030', hp: [26, 31], tier: 'mid', gold: [8, 20],
    moves: [
      { name: 'Burning Bite', kind: 'attack', dmg: 5, hits: 1, burn: 3, weight: 3 },
      { name: 'Coil Strike', kind: 'attack', dmg: 4, hits: 2, weight: 2 },
    ] },
  { id: 'dust-cultist', name: 'Dust Cultist', glyph: 'C', color: '#8a7a5a', hp: [30, 36], tier: 'strong', gold: [8, 20],
    moves: [
      { name: 'Dust Curse', kind: 'debuff', weak: 1, weight: 2 },
      { name: 'Ritual Dagger', kind: 'attack', dmg: 7, hits: 1, weight: 3 },
      { name: 'Ashen Ward', kind: 'buff', thorns: 3, weight: 1 },
    ] },
  { id: 'grave-moth', name: 'Grave Moth', glyph: 'M', color: '#6a5a7a', hp: [22, 27], tier: 'strong', gold: [8, 20],
    moves: [
      { name: 'Dust Wings', kind: 'attack', dmg: 4, hits: 1, vuln: 1, weight: 2 },
      { name: 'Moth Swarm', kind: 'attack', dmg: 3, hits: 3, weight: 3 },
    ] },
  { id: 'hollow-knight', name: 'Hollow Knight', glyph: 'K', color: '#9a9aaa', hp: [56, 62], tier: 'elite', gold: [25, 35],
    moves: [
      { name: 'Knight Slash', kind: 'attack', dmg: 11, hits: 1, weight: 3 },
      { name: 'Tower Shield', kind: 'block', amount: 12, weight: 2 },
      { name: 'Twin Cuts', kind: 'attack', dmg: 5, hits: 2, weight: 2 },
      { name: 'Battle Cry', kind: 'buff', str: 3, weight: 1 },
    ] },
  { id: 'cinder-matriarch', name: 'Cinder Matriarch', glyph: 'Q', color: '#d95f2e', hp: [60, 66], tier: 'elite', gold: [25, 35],
    moves: [
      { name: 'Mother Flame', kind: 'attack', dmg: 8, hits: 1, burn: 4, weight: 3 },
      { name: 'Ember Rain', kind: 'attack', dmg: 6, hits: 2, weight: 2 },
      { name: 'Smother', kind: 'debuff', weak: 1, weight: 1 },
    ] },
  { id: 'ashen-king', name: 'The Ashen King', glyph: '♛', color: '#e8a33d', hp: [82, 88], tier: 'boss', gold: [40, 50],
    moves: [
      { name: 'Royal Slam', kind: 'attack', dmg: 13, hits: 1, weight: 3 },
      { name: 'Crown Fire', kind: 'attack', dmg: 7, hits: 1, burn: 4, weight: 2 },
      { name: 'Kindle Crown', kind: 'buff', str: 4, weight: 1 },
      { name: 'Triple Decree', kind: 'attack', dmg: 5, hits: 3, weight: 2 },
    ] },
  { id: 'drowned-queen', name: 'The Drowned Queen', glyph: '♛', color: '#4f7fa8', hp: [78, 84], tier: 'boss', gold: [40, 50],
    moves: [
      { name: 'Tidal Crush', kind: 'attack', dmg: 12, hits: 1, weight: 3 },
      { name: 'Drown Gaze', kind: 'debuff', vuln: 2, weight: 2 },
      { name: 'Twin Tides', kind: 'attack', dmg: 6, hits: 2, weight: 2 },
      { name: 'Watery Veil', kind: 'block', amount: 16, weight: 2 },
    ] },
];

export const ENEMY_BY_ID = Object.fromEntries(ENEMIES.map((e) => [e.id, e]));

export const WEAK_ENEMIES = ENEMIES.filter((e) => e.tier === 'weak');
export const MID_ENEMIES = ENEMIES.filter((e) => e.tier === 'mid');
export const STRONG_ENEMIES = ENEMIES.filter((e) => e.tier === 'strong');
export const ELITE_ENEMIES = ENEMIES.filter((e) => e.tier === 'elite');
export const BOSS_ENEMIES = ENEMIES.filter((e) => e.tier === 'boss');

// The tier a floor draws its enemies from.
export function tierForFloor(floor) {
  if (floor <= 3) return 'weak';
  if (floor <= 6) return 'mid';
  return 'strong';
}

export function enemiesForTier(tier) {
  if (tier === 'weak') return WEAK_ENEMIES;
  if (tier === 'mid') return MID_ENEMIES;
  return STRONG_ENEMIES;
}
