// Ashen Spire — balance autopilot. Run with: node tests/autopilot.mjs [runs]
// A greedy player: powers first, then the best damage per energy, then block
// when an attack is coming; it takes the first reward card, rests when hurt,
// and walks the map preferring battle, rest, shop, event, elite, treasure.
// It measures whether the climb is winnable but hard — the draft's target
// was about 47% boss wins over 60 runs.

import { makeRng } from '../game/src/rng.js';
import { cardStats, CARD_BY_ID } from '../game/src/cards.js';
import { newRun, availableNodes, enterNode, finishCombat, takeRewardCard,
  restHeal, restUpgrade, eventChoiceAvailable, applyEventChoice, leaveEvent,
  leaveShop, buyShopCard, buyShopRelic, removeShopCard } from '../game/src/run.js';
import { playCard, endPlayerTurn, syncRunHp } from '../game/src/combat.js';

const RUNS = Number(process.argv[2] || '60');

function cardScore(combat, entry, enemyIntentAttack) {
  const stats = cardStats(entry);
  const p = combat.player;
  if (p.energy < stats.cost) return -1;
  if (stats.type === 'power') return 100;
  if (stats.type === 'attack') {
    const dmg = (stats.dmg + p.str) * (stats.hits ?? 1) * (stats.all ? 2 : 1);
    return 40 + dmg / Math.max(1, stats.cost);
  }
  // Skill.
  let score = 10;
  if (stats.block) score += (enemyIntentAttack ? stats.block * 1.5 : stats.block * 0.4) / Math.max(1, stats.cost);
  if (stats.draw) score += 25 + stats.draw * 8;
  if (stats.energy) score += 30;
  if (stats.str) score += 20;
  return score;
}

function playTurn(combat) {
  let guard = 0;
  while (combat.phase === 'player' && guard++ < 60) {
    const enemyIntentAttack = combat.enemies.some((e) => e.alive && e.intent?.kind === 'attack');
    let best = -1;
    let bestScore = -1;
    combat.hand.forEach((entry, i) => {
      const score = cardScore(combat, entry, enemyIntentAttack);
      if (score > bestScore) {
        bestScore = score;
        best = i;
      }
    });
    if (best === -1 || bestScore < 0) break;
    const alive = combat.enemies.filter((e) => e.alive);
    const weakest = alive.reduce((a, b) => (a.hp <= b.hp ? a : b));
    const targetIdx = alive.indexOf(weakest);
    const res = playCard(combat, best, targetIdx);
    if (!res.ok) break;
  }
  if (combat.phase === 'player') endPlayerTurn(combat);
}

function runOnce(seed) {
  const run = newRun(seed);
  const rng = makeRng(seed * 2654435761 >>> 0);
  let screen = 'map';
  let guard = 0;
  while (guard++ < 500) {
    if (screen === 'map') {
      const nodes = availableNodes(run);
      if (nodes.length === 0) return { result: 'stuck', floor: run.floor, kills: run.stats.kills };
      const priority = { battle: 0, rest: 1, shop: 2, event: 3, elite: 4, treasure: 5, boss: 0 };
      const hurt = run.hp < run.maxHp * 0.45;
      const strong = run.hp > run.maxHp * 0.8;
      nodes.sort((a, b) => {
        const pa = hurt && a.type === 'rest' ? -1 : strong && a.type === 'elite' ? 0.5 : priority[a.type] ?? 9;
        const pb = hurt && b.type === 'rest' ? -1 : strong && b.type === 'elite' ? 0.5 : priority[b.type] ?? 9;
        return pa - pb;
      });
      const result = enterNode(run, rng, nodes[0].id);
      screen = result.screen;
    } else if (screen === 'combat') {
      while (run.combat && (run.combat.phase === 'player' || run.combat.phase === 'enemy')) {
        playTurn(run.combat);
        if (run.combat.phase === 'won' || run.combat.phase === 'lost') break;
      }
      const combat = run.combat;
      const won = combat.phase === 'won';
      syncRunHp(run, combat);
      const result = finishCombat(run, rng, won);
      screen = result.screen;
      if (screen === 'victory' || screen === 'defeat') {
        return { result: screen, floor: run.floor, kills: run.stats.kills };
      }
    } else if (screen === 'reward') {
      if (run.reward?.cards?.length > 0) {
        // Take the card that scales the deck: powers first, then rarity.
        const rank = { rare: 0, uncommon: 1, common: 2 };
        const best = run.reward.cards.slice().sort((a, b) => {
          const sa = cardStats(a);
          const sb = cardStats(b);
          const pa = sa.type === 'power' ? 0 : 1;
          const pb = sb.type === 'power' ? 0 : 1;
          return pa - pb || rank[CARD_BY_ID[a.id].rarity] - rank[CARD_BY_ID[b.id].rarity];
        })[0];
        takeRewardCard(run, best.id);
      }
      screen = 'map';
    } else if (screen === 'rest') {
      // Upgrades scale the deck forever; heal only when badly hurt.
      if (run.hp < run.maxHp * 0.3) restHeal(run);
      else if (restUpgrade(run, rng) === null) restHeal(run);
      screen = 'map';
    } else if (screen === 'shop') {
      // Thin the deck first: a removed starter is worth more than a new card.
      if (run.gold >= 75 && run.deck.length > 10) removeShopCard(run);
      // Buy good cards, then a relic when rich.
      const worth = (entry) => {
        const s = cardStats(entry);
        if (s.type === 'power') return 3;
        if (s.type === 'attack') return (s.dmg * (s.hits ?? 1)) / Math.max(1, s.cost) >= 6 ? 2 : 0;
        if (s.block >= 12) return 1;
        if (s.draw >= 2) return 1;
        return 0;
      };
      const order = run.shop.cards
        .map((item, i) => ({ item, i }))
        .filter(({ item }) => item)
        .sort((a, b) => worth(b.item.entry) - worth(a.item.entry));
      for (const { item, i } of order) {
        if (worth(item.entry) > 0 && run.gold >= item.price) buyShopCard(run, i);
      }
      if (run.shop.relic && run.gold >= run.shop.relic.price + 75) buyShopRelic(run);
      leaveShop(run);
      screen = 'map';
    } else if (screen === 'event') {
      const choices = run.event.def.choices;
      const idx = choices.findIndex((c) => eventChoiceAvailable(run, c));
      if (idx >= 0) {
        run.event.result = applyEventChoice(run, rng, choices[idx]);
        run.event.done = true;
      }
      leaveEvent(run);
      screen = 'map';
    } else {
      return { result: screen, floor: run.floor, kills: run.stats.kills };
    }
  }
  return { result: 'guard', floor: run.floor, kills: run.stats.kills };
}

const results = [];
const deaths = {};
let bossWins = 0;
let totalFloor = 0;
for (let seed = 1; seed <= RUNS; seed++) {
  const r = runOnce(seed);
  results.push(r);
  totalFloor += Math.min(r.floor, 11);
  if (r.result === 'victory') bossWins++;
  else if (r.result === 'defeat' || r.result === 'stuck' || r.result === 'guard') {
    deaths[r.floor] = (deaths[r.floor] || 0) + 1;
  }
}
console.log(`autopilot: ${RUNS} runs`);
console.log(`boss wins: ${bossWins} (${((bossWins / RUNS) * 100).toFixed(1)}%)`);
console.log(`average floor reached: ${(totalFloor / RUNS).toFixed(1)}`);
console.log(`deaths by floor: ${JSON.stringify(deaths)}`);
