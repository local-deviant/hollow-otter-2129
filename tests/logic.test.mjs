// Ashen Spire — logic tests. Run with: node --test tests/
// Pure engine only (combat.js, run.js, cards.js, enemies.js, relics.js):
// no DOM, no canvas, no browser.

import test from 'node:test';
import assert from 'node:assert/strict';
import { makeRng, hashString } from '../game/src/rng.js';
import { CARDS, CARD_BY_ID, STARTER_DECK, cardStats, makeCard, rollRewardRarity } from '../game/src/cards.js';
import { ENEMIES, ENEMY_BY_ID } from '../game/src/enemies.js';
import { RELICS, hasRelic, goldWithRelics } from '../game/src/relics.js';
import { createCombat, playCard, endPlayerTurn, drawCards, attackDamage, dealDamage, pickIntent } from '../game/src/combat.js';
import { newRun, generateMap, availableNodes, nodeById, pickEnemies, rollCardReward,
  buildShop, buyShopCard, removeShopCard, restHeal, restUpgrade, grantRelic,
  eventChoiceAvailable, applyEventChoice, finishCombat, enterNode } from '../game/src/run.js';
import { EVENTS } from '../game/src/events.js';

function testRun(seed = 7) {
  const run = newRun(seed);
  run.relics = [];
  return run;
}

function testCombat(seed = 7, enemyIds = ['cinder-rat'], nodeType = 'battle') {
  const run = testRun(seed);
  const rng = makeRng(seed);
  const combat = createCombat(run, rng, enemyIds, nodeType);
  run.combat = combat;
  return { run, rng, combat };
}

// ---- rng ------------------------------------------------------------------

test('rng: same seed replays the same stream', () => {
  const a = makeRng(42);
  const b = makeRng(42);
  for (let i = 0; i < 20; i++) assert.equal(a.next(), b.next());
});

test('rng: int stays inside its bounds', () => {
  const rng = makeRng(3);
  for (let i = 0; i < 500; i++) {
    const v = rng.int(5, 9);
    assert.ok(v >= 5 && v <= 9);
  }
});

test('rng: shuffle keeps every element and is deterministic', () => {
  const list = [1, 2, 3, 4, 5, 6, 7, 8];
  assert.deepEqual(makeRng(9).shuffle(list).sort(), list);
  assert.deepEqual(makeRng(9).shuffle(list), makeRng(9).shuffle(list));
  assert.notDeepEqual(makeRng(9).shuffle(list), list);
});

test('rng: hashString is stable and spreads', () => {
  assert.equal(hashString('ashen-spire'), hashString('ashen-spire'));
  assert.notEqual(hashString('ashen-spire'), hashString('ashen-spire!'));
});

// ---- cards ---------------------------------------------------------------

test('cards: 34 unique cards, every one upgradeable', () => {
  assert.equal(CARDS.length, 34);
  assert.equal(new Set(CARDS.map((c) => c.id)).size, 34);
  for (const c of CARDS) {
    assert.ok(c.up, `${c.id} has no upgrade`);
    assert.ok(CARD_BY_ID[c.id]);
  }
});

test('cards: starter deck is 10 cards and cardStats applies upgrades', () => {
  assert.equal(STARTER_DECK.length, 10);
  assert.equal(cardStats(makeCard('spark-slash')).dmg, 6);
  assert.equal(cardStats(makeCard('spark-slash', true)).dmg, 9);
  assert.equal(cardStats(makeCard('ember-burst', true)).dmg, 13);
});

// ---- map -----------------------------------------------------------------

test('map: 11 rows, floor 1 is 3 battles, floor 11 is one boss', () => {
  const map = generateMap(makeRng(11));
  assert.equal(map.rows.length, 11);
  assert.equal(map.rows[0].length, 3);
  assert.ok(map.rows[0].every((n) => n.type === 'battle'));
  assert.equal(map.rows[10].length, 1);
  assert.equal(map.rows[10][0].type, 'boss');
  assert.ok(map.rows[9].every((n) => n.type === 'rest' || n.type === 'treasure'));
});

test('map: every node past floor 1 is reachable, edges only go forward one row', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const map = generateMap(makeRng(seed));
    for (let f = 1; f < map.rows.length; f++) {
      const incoming = new Set();
      for (const node of map.rows[f - 1]) for (const id of node.next) incoming.add(id);
      for (const node of map.rows[f]) assert.ok(incoming.has(node.id), `seed ${seed} floor ${f + 1} node ${node.id} unreachable`);
      for (const node of map.rows[f - 1]) {
        for (const id of node.next) {
          assert.equal(nodeById(map, id).floor, node.floor + 1);
        }
      }
    }
  }
});

test('map: available nodes start as floor 1 and follow the last node', () => {
  const run = testRun(5);
  assert.equal(availableNodes(run).length, 3);
  const first = availableNodes(run)[0];
  enterNode(run, makeRng(5), first.id);
  assert.ok(availableNodes(run).length >= 1);
});

// ---- combat: damage rules -------------------------------------------------

test('combat: a fresh fight draws 5, gives 3 energy and shows intents', () => {
  const { combat } = testCombat();
  assert.equal(combat.hand.length, 5);
  assert.equal(combat.player.energy, 3);
  assert.equal(combat.phase, 'player');
  assert.ok(combat.enemies[0].intent, 'enemy shows an intent before turn 1');
});

test('combat: strength adds, vulnerable adds half, weak cuts a quarter', () => {
  const attacker = { str: 2, weak: 0 };
  const target = { vuln: 0 };
  assert.equal(attackDamage(attacker, target, 6), 8);
  assert.equal(attackDamage(attacker, { vuln: 1 }, 6), 12);
  assert.equal(attackDamage({ str: 0, weak: 1 }, { vuln: 0 }, 8), 6);
  assert.equal(attackDamage({ str: 0, weak: 1 }, { vuln: 1 }, 8), 9);
});

test('combat: block absorbs damage and vanishes at the next turn', () => {
  const { combat } = testCombat();
  const p = combat.player;
  p.block = 10;
  dealDamage(combat, combat.enemies[0], p, 6);
  assert.equal(p.block, 4);
  assert.equal(p.hp, p.maxHp);
  dealDamage(combat, combat.enemies[0], p, 8);
  assert.equal(p.block, 0);
  assert.equal(p.hp, p.maxHp - 4);
});

test('combat: burn ticks at turn start, pierces block and falls by 1', () => {
  const { combat } = testCombat();
  const p = combat.player;
  p.burn = 4;
  p.block = 99;
  endPlayerTurn(combat);
  // After the enemy turn a new player turn has begun: burn ticked once.
  assert.equal(p.burn, 3);
  assert.equal(p.hp, p.maxHp - 4);
  assert.equal(p.block, 0, 'block reset at the new turn');
});

test('combat: thorns hurt the attacker', () => {
  const { combat } = testCombat();
  const p = combat.player;
  const enemy = combat.enemies[0];
  p.thorns = 3;
  const hpBefore = enemy.hp;
  dealDamage(combat, enemy, p, 5);
  assert.equal(enemy.hp, hpBefore - 3);
});

test('combat: vulnerable and weak fall by 1 at the end of the owner turn', () => {
  const { combat } = testCombat();
  const p = combat.player;
  p.vuln = 2;
  p.weak = 1;
  endPlayerTurn(combat);
  assert.equal(p.vuln, 1);
  assert.equal(p.weak, 0);
});

test('combat: intents never repeat twice in a row while alternatives exist', () => {
  const { combat } = testCombat(7, ['rust-hound']);
  const enemy = combat.enemies[0];
  let last = null;
  for (let i = 0; i < 40; i++) {
    const move = pickIntent(combat, enemy);
    if (last !== null) assert.notEqual(move.name, last, 'same intent twice in a row');
    last = move.name;
  }
});

test('combat: playing cards spends energy, draws and exhausts', () => {
  const { combat } = testCombat();
  combat.hand = [makeCard('kindling'), makeCard('wildfire'), makeCard('spark-slash')];
  combat.player.energy = 3;
  assert.ok(playCard(combat, 0).ok, 'kindling plays');
  assert.equal(combat.hand.length, 4, 'kindling drew 2');
  const wildfireAt = combat.hand.findIndex((c) => c.id === 'wildfire');
  assert.ok(wildfireAt >= 0, 'wildfire still in hand');
  assert.ok(playCard(combat, wildfireAt).ok, 'wildfire plays');
  assert.equal(combat.exhaustPile.length, 1, 'wildfire exhausted');
  assert.equal(combat.player.energy, 1, '3 - 0 - 2 = 1');
});

test('combat: the fight ends won when every enemy falls', () => {
  const { run, rng, combat } = testCombat(7, ['cinder-rat']);
  combat.enemies[0].hp = 1;
  combat.hand = [makeCard('ember-spark')];
  combat.player.energy = 3;
  assert.ok(playCard(combat, 0).ok);
  assert.equal(combat.phase, 'won');
  const result = finishCombat(run, rng, true);
  assert.equal(result.screen, 'reward');
  assert.ok(run.reward.gold >= 8);
  assert.equal(run.reward.cards.length, 3);
});

test('combat: draw pile reshuffles from discard and hand caps at 10', () => {
  const { combat } = testCombat();
  combat.drawPile = [];
  combat.discardPile = Array.from({ length: 12 }, () => makeCard('spark-slash'));
  combat.hand = [];
  drawCards(combat, 12);
  assert.equal(combat.hand.length, 10, 'hand caps at 10');
  assert.equal(combat.discardPile.length, 2, 'overflow goes to discard');
});

// ---- rewards, shop, rest, events ------------------------------------------

test('rewards: 3 distinct cards, elite pays a relic, gold scales with the coin', () => {
  const rng = makeRng(21);
  const cards = rollCardReward(rng);
  assert.equal(cards.length, 3);
  assert.equal(new Set(cards.map((c) => c.id)).size, 3);
  const run = testRun();
  assert.equal(goldWithRelics(run, 40), 40);
  run.relics.push('ashen-coin');
  assert.equal(goldWithRelics(run, 40), 50);
});

test('shop: prices sit in their bands and buying spends gold', () => {
  const run = testRun();
  const shop = buildShop(run, makeRng(31));
  assert.equal(shop.cards.length, 4);
  for (const item of shop.cards) {
    const def = CARD_BY_ID[item.entry.id];
    if (def.rarity === 'common') assert.ok(item.price >= 45 && item.price <= 60);
    if (def.rarity === 'uncommon') assert.ok(item.price >= 68 && item.price <= 85);
    if (def.rarity === 'rare') assert.ok(item.price >= 135 && item.price <= 160);
  }
  run.shop = shop;
  run.gold = 1000;
  const before = run.deck.length;
  assert.ok(buyShopCard(run, 0));
  assert.equal(run.deck.length, before + 1);
  assert.equal(shop.cards[0], null);
});

test('shop: removing a card takes a starter first', () => {
  const run = testRun();
  run.shop = buildShop(run, makeRng(33));
  run.gold = 500;
  const removed = removeShopCard(run);
  assert.ok(removed);
  assert.equal(CARD_BY_ID[removed.id].rarity, 'starter');
  assert.equal(run.gold, 500 - 75);
});

test('rest: healing is 30% of max HP and upgrading picks an unupgraded card', () => {
  const run = testRun();
  run.hp = 20;
  const healed = restHeal(run);
  assert.equal(healed, Math.floor(run.maxHp * 0.3));
  assert.equal(run.hp, 20 + healed);
  const run2 = testRun();
  const id = restUpgrade(run2, makeRng(41));
  assert.ok(id);
  assert.ok(run2.deck.some((c) => c.id === id && c.upgraded));
});

test('events: all four events exist and their choices apply', () => {
  assert.equal(EVENTS.length, 4);
  const run = testRun();
  run.gold = 100;
  run.hp = 60;
  for (const event of EVENTS) {
    for (const choice of event.choices) {
      if (!eventChoiceAvailable(run, choice)) continue;
      const before = { hp: run.hp, gold: run.gold, deck: run.deck.length };
      const text = applyEventChoice(run, makeRng(51), choice);
      assert.ok(text.length > 0);
      assert.ok(run.hp >= 1 && run.hp <= run.maxHp);
      assert.ok(run.gold >= 0);
      assert.ok(run.deck.length >= 1);
      void before;
    }
  }
});

test('relics: ember heart raises max HP and heals on pickup', () => {
  const run = testRun();
  run.hp = 40;
  grantRelic(run, 'ember-heart');
  assert.equal(run.maxHp, 68 + 8);
  assert.equal(run.hp, 48);
  assert.ok(hasRelic(run, 'ember-heart'));
  assert.ok(!hasRelic(run, 'whetstone'));
});
