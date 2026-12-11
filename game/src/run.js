// Ashen Spire — the run: map, rewards, shop, events.
// One job: everything between fights. It builds the 10-floor branching map
// plus the boss floor, rolls card rewards, stocks the shop and performs
// rest and event choices. The fight itself lives in combat.js.

import { PLAYER, RUN, SHOP, GOLD } from './config.js';
import { makeRng } from './rng.js';
import { CARDS, STARTER_DECK, makeCard, rollRewardRarity, cardsByRarity } from './cards.js';
import { ENEMY_BY_ID, ELITE_ENEMIES, BOSS_ENEMIES, tierForFloor, enemiesForTier } from './enemies.js';
import { RELICS, RELIC_BY_ID, hasRelic, goldWithRelics } from './relics.js';
import { EVENTS } from './events.js';
import { createCombat } from './combat.js';

export const NODE_TYPES = ['battle', 'elite', 'rest', 'event', 'shop', 'treasure', 'boss'];

// ---- Run creation -------------------------------------------------------

export function newRun(seed) {
  const rng = makeRng(seed);
  const run = {
    seed,
    floor: 1, // the floor the player is about to choose a node on
    hp: PLAYER.maxHp,
    maxHp: PLAYER.maxHp,
    gold: PLAYER.startGold,
    deck: STARTER_DECK.map((id) => makeCard(id)),
    relics: [],
    map: generateMap(rng),
    lastNodeId: null,
    stats: { kills: 0, combats: 0, cardsPlayed: 0, goldEarned: 0, floorsCleared: 0 },
    // Transient screens, filled as the player moves:
    combat: null,
    reward: null,
    shop: null,
    event: null,
    restNode: null,
    result: null, // { kind: 'victory' | 'defeat', ... } when the run ends
  };
  return run;
}

// ---- Map generation -----------------------------------------------------

const ROW_X = {
  2: [430, 850],
  3: [310, 640, 970],
  4: [230, 510, 790, 1070],
};

function nodeTypeForFloor(rng, floor) {
  if (floor === 1) return 'battle';
  if (floor === 10) return rng.chance(0.5) ? 'rest' : 'treasure';
  if (floor <= 3) return rng.chance(0.7) ? 'battle' : 'event';
  if (floor <= 6) {
    const r = rng.next();
    if (r < 0.50) return 'battle';
    if (r < 0.65) return 'event';
    if (r < 0.73) return 'elite';
    if (r < 0.90) return 'shop';
    return 'rest';
  }
  const r = rng.next();
  if (r < 0.40) return 'battle';
  if (r < 0.50) return 'elite';
  if (r < 0.65) return 'event';
  if (r < 0.85) return 'shop';
  return 'rest';
}

export function generateMap(rng) {
  const rows = [];
  for (let floor = 1; floor <= RUN.floors; floor++) {
    const count = floor === 1 ? 3 : rng.int(2, 4);
    const xs = ROW_X[count];
    const nodes = [];
    for (let i = 0; i < count; i++) {
      nodes.push({
        id: `f${floor}n${i}`,
        floor,
        type: nodeTypeForFloor(rng, floor),
        x: xs[i],
        y: 140 + (floor - 1) * 54,
        next: [],
      });
    }
    rows.push(nodes);
  }
  // The boss floor: a single node every floor-10 node leads to.
  const boss = { id: 'f11n0', floor: 11, type: 'boss', x: 640, y: 140 + 10 * 54, next: [] };
  rows.push([boss]);

  // Edges: each node reaches 1-2 nodes of the next row; every node of the
  // next row has at least one incoming edge, so nothing is unreachable.
  for (let f = 0; f < rows.length - 1; f++) {
    const cur = rows[f];
    const nxt = rows[f + 1];
    for (const node of cur) {
      const targets = rng.shuffle(nxt).slice(0, rng.chance(0.5) ? 2 : 1);
      node.next = targets.map((t) => t.id);
    }
    const incoming = new Set();
    for (const node of cur) for (const id of node.next) incoming.add(id);
    for (const target of nxt) {
      if (!incoming.has(target.id)) {
        const from = rng.pick(cur);
        if (!from.next.includes(target.id)) from.next.push(target.id);
      }
    }
  }
  return { rows };
}

export function nodeById(map, id) {
  for (const row of map.rows) {
    for (const node of row) if (node.id === id) return node;
  }
  return null;
}

// Nodes the player may pick right now: the first floor's nodes before the
// climb starts, then whatever the last cleared node leads to.
export function availableNodes(run) {
  if (!run.lastNodeId) return run.map.rows[0].slice();
  const last = nodeById(run.map, run.lastNodeId);
  if (!last) return [];
  return last.next.map((id) => nodeById(run.map, id)).filter(Boolean);
}

// ---- Enemies ------------------------------------------------------------

export function pickEnemies(rng, floor, nodeType) {
  if (nodeType === 'boss') {
    return [rng.pick(BOSS_ENEMIES).id];
  }
  if (nodeType === 'elite') {
    return [rng.pick(ELITE_ENEMIES).id];
  }
  const tier = tierForFloor(floor);
  const pool = enemiesForTier(tier);
  const count = floor <= 3 ? 1 : (rng.chance(RUN.twoEnemyChanceFromFloor4) ? 2 : 1);
  const chosen = rng.shuffle(pool).slice(0, count);
  return chosen.map((e) => e.id);
}

// ---- Entering a node ----------------------------------------------------

export function enterNode(run, rng, nodeId) {
  const node = nodeById(run.map, nodeId);
  if (!node) return null;
  run.lastNodeId = nodeId;
  run.floor = node.floor;
  run.combat = null;
  run.reward = null;
  run.shop = null;
  run.event = null;
  run.restNode = null;

  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    const enemyIds = pickEnemies(rng, node.floor, node.type);
    run.combat = createCombat(run, rng, enemyIds, node.type);
    return { screen: 'combat' };
  }
  if (node.type === 'rest') {
    run.restNode = node;
    return { screen: 'rest' };
  }
  if (node.type === 'shop') {
    run.shop = buildShop(run, rng);
    return { screen: 'shop' };
  }
  if (node.type === 'event') {
    run.event = { def: rng.pick(EVENTS), done: false, result: '' };
    return { screen: 'event' };
  }
  if (node.type === 'treasure') {
    const gained = goldWithRelics(run, rng.int(40, 70));
    run.gold += gained;
    run.stats.goldEarned += gained;
    const relic = rollRelic(run, rng);
    if (relic) grantRelic(run, relic);
    run.reward = {
      kind: 'treasure', gold: gained, relic,
      text: `You pry open a soot-black chest: ${gained} gold${relic ? ` and the relic ${RELIC_BY_ID[relic].name}` : ''}.`,
    };
    advanceFloor(run);
    return { screen: 'reward' };
  }
  return { screen: 'map' };
}

// The node is done; the next floor's nodes become available.
export function advanceFloor(run) {
  run.stats.floorsCleared = Math.max(run.stats.floorsCleared, run.floor);
  run.floor = run.floor + 1;
}

// ---- Combat end ---------------------------------------------------------

export function finishCombat(run, rng, won) {
  const combat = run.combat;
  if (!combat) return null;
  run.stats.combats += 1;
  run.stats.cardsPlayed += combat.cardsPlayed;
  if (!won) {
    run.result = { kind: 'defeat', floor: run.floor, kills: run.stats.kills };
    return { screen: 'defeat' };
  }
  run.stats.kills += combat.enemies.length;
  if (hasRelic(run, 'old-bandage')) {
    run.hp = Math.min(run.maxHp, run.hp + 4);
  }
  const isBoss = combat.nodeType === 'boss';
  if (isBoss) {
    run.result = { kind: 'victory', floor: 11, kills: run.stats.kills, gold: run.gold };
    return { screen: 'victory' };
  }
  // Gold: each enemy pays its own purse.
  let gold = 0;
  for (const enemy of combat.enemies) {
    const def = ENEMY_BY_ID[enemy.defId];
    gold += rng.int(def.gold[0], def.gold[1]);
  }
  gold = goldWithRelics(run, gold);
  run.gold += gold;
  run.stats.goldEarned += gold;
  const cards = rollCardReward(rng);
  const relic = combat.nodeType === 'elite' ? rollRelic(run, rng) : null;
  if (relic) grantRelic(run, relic);
  run.reward = { kind: 'combat', gold, cards, relic, nodeType: combat.nodeType };
  run.combat = null;
  advanceFloor(run);
  return { screen: 'reward' };
}

// ---- Rewards ------------------------------------------------------------

export function rollCardReward(rng) {
  const picked = [];
  const used = new Set();
  while (picked.length < RUN.cardRewardCount) {
    const rarity = rollRewardRarity(rng);
    const pool = cardsByRarity(rarity).filter((c) => !used.has(c.id));
    if (pool.length === 0) continue;
    const card = rng.pick(pool);
    used.add(card.id);
    picked.push(makeCard(card.id));
  }
  return picked;
}

export function rollRelic(run, rng) {
  const owned = new Set(run.relics);
  const pool = RELICS.filter((r) => !owned.has(r.id));
  if (pool.length === 0) return null;
  return rng.pick(pool).id;
}

export function grantRelic(run, relicId) {
  run.relics.push(relicId);
  if (relicId === 'ember-heart') {
    run.maxHp += 8;
    run.hp = Math.min(run.maxHp, run.hp + 8);
  }
}

export function takeRewardCard(run, cardId) {
  if (!run.reward || !run.reward.cards) return false;
  const idx = run.reward.cards.findIndex((c) => c.id === cardId);
  if (idx === -1) return false;
  run.deck.push(run.reward.cards[idx]);
  run.reward.cards = [];
  return true;
}

// ---- Shop ---------------------------------------------------------------

export function buildShop(run, rng) {
  const cards = [];
  const rarities = ['common', 'common', 'uncommon', 'rare'];
  for (const rarity of rng.shuffle(rarities)) {
    const pool = cardsByRarity(rarity);
    const def = rng.pick(pool);
    const price = priceForRarity(rng, rarity);
    cards.push({ entry: makeCard(def.id), price });
  }
  const relicId = rollRelic(run, rng);
  return {
    cards,
    relic: relicId ? { id: relicId, price: rng.int(SHOP.relicPrice[0], SHOP.relicPrice[1]) } : null,
    removePrice: SHOP.removePrice,
    removed: false,
  };
}

export function priceForRarity(rng, rarity) {
  if (rarity === 'common') return rng.int(SHOP.commonPrice[0], SHOP.commonPrice[1]);
  if (rarity === 'uncommon') return rng.int(SHOP.uncommonPrice[0], SHOP.uncommonPrice[1]);
  return rng.int(SHOP.rarePrice[0], SHOP.rarePrice[1]);
}

export function buyShopCard(run, index) {
  const shop = run.shop;
  if (!shop || index < 0 || index >= shop.cards.length) return false;
  const item = shop.cards[index];
  if (!item || run.gold < item.price) return false;
  run.gold -= item.price;
  run.deck.push(item.entry);
  shop.cards[index] = null;
  return true;
}

export function buyShopRelic(run) {
  const shop = run.shop;
  if (!shop || !shop.relic || run.gold < shop.relic.price) return false;
  run.gold -= shop.relic.price;
  grantRelic(run, shop.relic.id);
  shop.relic = null;
  return true;
}

// Remove a card: starters go first, since they are the weakest cards.
export function removeShopCard(run) {
  const shop = run.shop;
  if (!shop || shop.removed || run.gold < shop.removePrice || run.deck.length <= 1) return null;
  run.gold -= shop.removePrice;
  shop.removed = true;
  const starterIdx = run.deck.findIndex((c) => {
    const def = CARDS.find((d) => d.id === c.id);
    return def && def.rarity === 'starter';
  });
  const idx = starterIdx === -1 ? 0 : starterIdx;
  const [removed] = run.deck.splice(idx, 1);
  return removed;
}

export function leaveShop(run) {
  run.shop = null;
  advanceFloor(run);
  return { screen: 'map' };
}

// ---- Rest ---------------------------------------------------------------

export function restHeal(run) {
  const healed = Math.floor(run.maxHp * RUN.restHealFraction);
  run.hp = Math.min(run.maxHp, run.hp + healed);
  advanceFloor(run);
  return healed;
}

export function restUpgrade(run, rng) {
  const candidates = run.deck.map((c, i) => ({ c, i })).filter(({ c }) => !c.upgraded);
  if (candidates.length === 0) return null;
  const pick = rng.pick(candidates);
  run.deck[pick.i] = makeCard(pick.c.id, true);
  advanceFloor(run);
  return pick.c.id;
}

// ---- Events -------------------------------------------------------------

export function eventChoiceAvailable(run, choice) {
  const need = choice.need;
  if (!need) return true;
  if (need.hpAbove !== undefined && run.hp <= need.hpAbove) return false;
  if (need.goldAtLeast !== undefined && run.gold < need.goldAtLeast) return false;
  if (need.deckAbove !== undefined && run.deck.length <= need.deckAbove) return false;
  return true;
}

export function applyEventChoice(run, rng, choice) {
  const lines = [];
  for (const effect of choice.effects) {
    if (effect.kind === 'none') {
      lines.push('You leave it be.');
    } else if (effect.kind === 'loseHp') {
      run.hp = Math.max(1, run.hp - effect.amount);
      lines.push(`You lose ${effect.amount} HP.`);
    } else if (effect.kind === 'heal') {
      const healed = Math.min(effect.amount, run.maxHp - run.hp);
      run.hp += healed;
      lines.push(`You recover ${healed} HP.`);
    } else if (effect.kind === 'maxHp') {
      run.maxHp += effect.amount;
      run.hp += effect.amount;
      lines.push(`Your Max HP rises by ${effect.amount}.`);
    } else if (effect.kind === 'gold') {
      run.gold = Math.max(0, run.gold + effect.amount);
      lines.push(effect.amount < 0 ? `You pay ${-effect.amount} gold.` : `You gain ${effect.amount} gold.`);
    } else if (effect.kind === 'relicRandom') {
      const relic = rollRelic(run, rng);
      if (relic) {
        grantRelic(run, relic);
        lines.push(`You gain the relic ${RELIC_BY_ID[relic].name}.`);
      } else {
        lines.push('No relic remains to be found.');
      }
    } else if (effect.kind === 'cardRandom') {
      let pool = CARDS.filter((c) => c.rarity !== 'starter');
      if (effect.rarity === 'uncommon') pool = pool.filter((c) => c.rarity === 'uncommon');
      if (effect.rarity === 'rare') pool = pool.filter((c) => c.rarity === 'rare');
      const card = rng.pick(pool);
      run.deck.push(makeCard(card.id));
      lines.push(`You gain the card ${card.name}.`);
    } else if (effect.kind === 'upgradeRandom') {
      const id = restUpgradeWithoutAdvance(run, rng);
      lines.push(id ? `Your ${id} is upgraded.` : 'Every card is already upgraded.');
    } else if (effect.kind === 'removeRandom') {
      const idx = rng.int(0, run.deck.length - 1);
      const [removed] = run.deck.splice(idx, 1);
      const def = CARDS.find((c) => c.id === removed.id);
      lines.push(`You part with ${def ? def.name : removed.id}.`);
    }
  }
  return lines.join(' ');
}

function restUpgradeWithoutAdvance(run, rng) {
  const candidates = run.deck.map((c, i) => ({ c, i })).filter(({ c }) => !c.upgraded);
  if (candidates.length === 0) return null;
  const pick = rng.pick(candidates);
  run.deck[pick.i] = makeCard(pick.c.id, true);
  return pick.c.id;
}

export function leaveEvent(run) {
  run.event = null;
  advanceFloor(run);
  return { screen: 'map' };
}

// ---- Save helpers -------------------------------------------------------

export function bestFloorKey() {
  return 'ashen-spire-best-floor';
}
