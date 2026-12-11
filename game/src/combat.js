// Ashen Spire — the combat engine.
// One job: a pure fight. No DOM, no canvas, no sound: given a run, a seeded
// rng and some enemy ids it builds a fight and plays it out one call at a
// time, so Node tests and the autopilot can drive the same code the browser
// plays. main.js only renders what this returns and turns its `events` into
// floating numbers and shakes.
//
// Rules (from the design brief):
// - Energy 3 a turn, draw 5, hand at most 10.
// - Strength adds to every attack hit; Vulnerable adds +50% damage taken;
//   Weak cuts damage dealt by 25%; Burn hurts at the start of its owner's
//   turn, pierces Block and then falls by 1; Block vanishes at the start of
//   its owner's turn; Thorns hurts the attacker. Vulnerable and Weak fall by
//   1 at the end of their owner's turn.
// - An enemy shows its intent before it acts; it never repeats the same move
//   twice in a row while it has another move.

import { PLAYER } from './config.js';
import { makeRng } from './rng.js';
import { CARD_BY_ID, cardStats } from './cards.js';
import { ENEMY_BY_ID } from './enemies.js';
import { RELIC_BY_ID, hasRelic } from './relics.js';

export function createCombat(run, rng, enemyIds, nodeType) {
  const combat = {
    nodeType,
    run,
    rng,
    turn: 0,
    phase: 'player', // 'player' | 'enemy' | 'won' | 'lost'
    cardsPlayed: 0,
    cardsPlayedThisTurn: 0,
    attacksThisTurn: 0,
    player: {
      hp: run.hp,
      maxHp: run.maxHp,
      block: 0,
      str: 0,
      vuln: 0,
      weak: 0,
      burn: 0,
      thorns: 0,
      powers: {},
      energy: 0,
    },
    enemies: enemyIds.map((id) => spawnEnemy(rng, id)),
    drawPile: [],
    discardPile: [],
    exhaustPile: [],
    hand: [],
    events: [],
  };
  // Relics that fire when a fight begins.
  if (hasRelic(run, 'cinder-charm')) combat.player.block += 4;
  if (hasRelic(run, 'thorn-crown')) combat.player.thorns += 2;
  combat.drawPile = rng.shuffle(run.deck.map((c) => ({ ...c })));
  startPlayerTurn(combat);
  // The player must read every intent before the first hit lands.
  for (const enemy of combat.enemies) enemy.intent = pickIntent(combat, enemy);
  return combat;
}

function spawnEnemy(rng, defId) {
  const def = ENEMY_BY_ID[defId];
  const hp = rng.int(def.hp[0], def.hp[1]);
  const enemy = {
    defId,
    name: def.name,
    glyph: def.glyph,
    color: def.color,
    hp,
    maxHp: hp,
    block: 0,
    str: 0,
    vuln: 0,
    weak: 0,
    burn: 0,
    thorns: 0,
    intent: null,
    lastMove: null,
    alive: true,
  };
  return enemy;
}

// ---- Damage ---------------------------------------------------------------

// One hit of an attack: Strength, Weak on the attacker and Vulnerable on the
// target, each in the order the brief states.
export function attackDamage(attacker, target, base) {
  let dmg = base + (attacker.str || 0);
  if (attacker.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (target.vuln > 0) dmg = Math.floor(dmg * 1.5);
  return Math.max(0, dmg);
}

// Damage through Block. Returns the HP actually lost. `pierce` skips Block
// (Burn and Thorns). Retaliation only fires on blocked-through attack hits.
export function dealDamage(combat, attacker, target, amount, opts = {}) {
  const absorbed = opts.pierce ? 0 : Math.min(target.block, amount);
  target.block -= absorbed;
  const hpLoss = amount - absorbed;
  target.hp -= hpLoss;
  const who = target === combat.player ? 'player' : 'enemy';
  const index = who === 'enemy' ? combat.enemies.indexOf(target) : -1;
  combat.events.push({ type: 'damage', who, index, amount: hpLoss, blocked: absorbed });
  if (hpLoss > 0 && !opts.pierce && target.thorns > 0 && attacker && attacker !== target) {
    dealDamage(combat, target, attacker, target.thorns, { pierce: true, thorns: true });
  }
  if (target.hp <= 0) {
    target.hp = 0;
    if (target !== combat.player) target.alive = false;
  }
  return hpLoss;
}

function applyBurn(combat, target, amount) {
  if (amount <= 0) return;
  let total = amount;
  if (target === combat.player && hasRelic(combat.run, 'burning-lens')) total += 1;
  target.burn += total;
  combat.events.push({
    type: 'status', who: target === combat.player ? 'player' : 'enemy',
    index: target === combat.player ? -1 : combat.enemies.indexOf(target),
    status: 'burn', amount: total,
  });
}

// ---- Turns ----------------------------------------------------------------

export function startPlayerTurn(combat) {
  const p = combat.player;
  combat.turn += 1;
  combat.cardsPlayedThisTurn = 0;
  combat.attacksThisTurn = 0;
  p.block = 0;
  // Burn ticks at the start of the owner's turn, then falls by 1.
  if (p.burn > 0) {
    dealDamage(combat, null, p, p.burn, { pierce: true });
    p.burn -= 1;
  }
  if (p.hp <= 0) {
    combat.phase = 'lost';
    return;
  }
  p.energy = PLAYER.energyPerTurn;
  if (combat.turn === 1 && hasRelic(combat.run, 'lantern-of-wren')) p.energy += 1;
  if (p.powers['burning-heart']) {
    for (const e of combat.enemies) if (e.alive) applyBurn(combat, e, p.powers['burning-heart']);
  }
  if (p.powers['iron-resolve']) p.block += p.powers['iron-resolve'];
  if (p.powers['guardian-oath']) p.str += p.powers['guardian-oath'];
  drawCards(combat, PLAYER.drawPerTurn);
  combat.phase = 'player';
}

export function drawCards(combat, count) {
  for (let i = 0; i < count; i++) {
    if (combat.drawPile.length === 0) {
      if (combat.discardPile.length === 0) return;
      combat.drawPile = combat.rng.shuffle(combat.discardPile);
      combat.discardPile = [];
    }
    const card = combat.drawPile.pop();
    if (combat.hand.length >= PLAYER.maxHand) {
      combat.discardPile.push(card);
    } else {
      combat.hand.push(card);
    }
  }
}

// ---- Playing a card -------------------------------------------------------

export function playCard(combat, handIndex, targetIndex = 0) {
  const p = combat.player;
  if (combat.phase !== 'player') return { ok: false, reason: 'not your turn' };
  const entry = combat.hand[handIndex];
  if (!entry) return { ok: false, reason: 'no such card' };
  const stats = cardStats(entry);
  if (p.energy < stats.cost) return { ok: false, reason: 'not enough energy' };

  p.energy -= stats.cost;
  combat.hand.splice(handIndex, 1);
  combat.cardsPlayed += 1;
  combat.cardsPlayedThisTurn += 1;

  if (stats.selfHp) {
    p.hp = Math.max(0, p.hp - stats.selfHp);
    combat.events.push({ type: 'damage', who: 'player', index: -1, amount: stats.selfHp, blocked: 0 });
  }
  if (p.powers['ember-soul'] && combat.cardsPlayedThisTurn % 3 === 0) {
    p.str += p.powers['ember-soul'];
    combat.events.push({ type: 'status', who: 'player', index: -1, status: 'str', amount: p.powers['ember-soul'] });
  }

  const alive = combat.enemies.filter((e) => e.alive);
  const target = alive[targetIndex] ?? alive[0] ?? null;

  if (stats.type === 'attack' && target) {
    // Whetstone: the first Attack each turn deals +3 damage.
    const whetstone = hasRelic(combat.run, 'whetstone') && combat.attacksThisTurn === 0;
    combat.attacksThisTurn += 1;
    const targets = stats.all ? alive : [target];
    let dealt = 0;
    for (const enemy of targets) {
      let base = stats.dmg;
      if (stats.special === 'last-stand') {
        base = p.hp <= p.maxHp / 2 ? (stats.specialDmg ?? 12) : stats.dmg;
      }
      if (stats.special === 'shatter' && enemy.vuln > 0) base += (stats.specialBonus ?? 6);
      if (whetstone) base += 3;
      for (let h = 0; h < (stats.hits ?? 1); h++) {
        dealt += dealDamage(combat, p, enemy, attackDamage(p, enemy, base));
      }
      if (p.powers.phoenix) applyBurn(combat, enemy, p.powers.phoenix);
      if (stats.vuln) enemy.vuln += stats.vuln;
      if (stats.weak) enemy.weak += stats.weak;
      if (stats.burn) applyBurn(combat, enemy, stats.burn);
    }
    if (stats.drain && dealt > 0) {
      const healed = Math.min(dealt, p.maxHp - p.hp);
      p.hp += healed;
      combat.events.push({ type: 'heal', who: 'player', index: -1, amount: healed });
    }
  } else if (stats.type === 'skill') {
    if (stats.block) {
      p.block += stats.block;
      combat.events.push({ type: 'block', who: 'player', index: -1, amount: stats.block });
    }
    if (stats.str) p.str += stats.str;
    if (stats.thorns) p.thorns += stats.thorns;
    if (stats.energy) p.energy += stats.energy;
    if (stats.draw) drawCards(combat, stats.draw);
    if (target && stats.weak) target.weak += stats.weak;
  } else if (stats.type === 'power') {
    const amount = stats.powerAmount ?? (stats.power === 'phoenix' ? 2 : stats.power === 'thornmail' ? 4 : 1);
    p.powers[stats.power] = (p.powers[stats.power] ?? 0) + amount;
    if (stats.power === 'thornmail') p.thorns += amount;
    combat.events.push({ type: 'status', who: 'player', index: -1, status: 'power', amount, power: stats.power });
  }

  if (stats.exhaust) combat.exhaustPile.push(entry);
  else combat.discardPile.push(entry);

  if (p.hp <= 0) {
    combat.phase = 'lost';
    return { ok: true };
  }
  if (combat.enemies.every((e) => !e.alive)) {
    combat.phase = 'won';
    return { ok: true };
  }
  return { ok: true };
}

// ---- Ending the turn ------------------------------------------------------

export function endPlayerTurn(combat) {
  if (combat.phase !== 'player') return;
  const p = combat.player;
  if (p.vuln > 0) p.vuln -= 1;
  if (p.weak > 0) p.weak -= 1;
  combat.discardPile.push(...combat.hand);
  combat.hand = [];
  combat.phase = 'enemy';
  runEnemyTurn(combat);
}

function runEnemyTurn(combat) {
  const p = combat.player;
  for (const enemy of combat.enemies) {
    if (!enemy.alive) continue;
    enemy.block = 0;
    if (enemy.burn > 0) {
      dealDamage(combat, null, enemy, enemy.burn, { pierce: true });
      enemy.burn -= 1;
      if (!enemy.alive) continue;
    }
    const move = enemy.intent ?? pickIntent(combat, enemy);
    executeMove(combat, enemy, move);
    if (p.hp <= 0) {
      combat.phase = 'lost';
      return;
    }
    if (enemy.vuln > 0) enemy.vuln -= 1;
    if (enemy.weak > 0) enemy.weak -= 1;
    enemy.intent = pickIntent(combat, enemy);
  }
  if (combat.enemies.every((e) => !e.alive)) {
    combat.phase = 'won';
    return;
  }
  if (p.hp <= 0) {
    combat.phase = 'lost';
    return;
  }
  startPlayerTurn(combat);
}

function executeMove(combat, enemy, move) {
  const p = combat.player;
  if (!move) return;
  if (move.kind === 'attack') {
    for (let h = 0; h < (move.hits ?? 1); h++) {
      if (!enemy.alive) return;
      dealDamage(combat, enemy, p, attackDamage(enemy, p, move.dmg));
      if (p.hp <= 0) return;
    }
    if (move.weak) p.weak += move.weak;
    if (move.burn) applyBurn(combat, p, move.burn);
    if (move.vuln) p.vuln += move.vuln;
  } else if (move.kind === 'block') {
    enemy.block += move.amount;
    combat.events.push({ type: 'block', who: 'enemy', index: combat.enemies.indexOf(enemy), amount: move.amount });
  } else if (move.kind === 'buff') {
    if (move.str) enemy.str += move.str;
    if (move.thorns) enemy.thorns += move.thorns;
  } else if (move.kind === 'debuff') {
    if (move.vuln) p.vuln += move.vuln;
    if (move.weak) p.weak += move.weak;
    if (move.burn) applyBurn(combat, p, move.burn);
  }
}

// Weighted pick that never repeats the same move twice in a row while the
// enemy has another move to choose from.
export function pickIntent(combat, enemy) {
  const def = ENEMY_BY_ID[enemy.defId];
  let pool = def.moves;
  const others = pool.filter((m) => m.name !== enemy.lastMove);
  if (others.length > 0) pool = others;
  const move = combat.rng.weighted(pool.map((m) => ({ value: m, weight: m.weight })));
  enemy.lastMove = move.name;
  return move;
}

// Sync the run's HP back after the fight (the run owns the number).
export function syncRunHp(run, combat) {
  run.hp = combat.player.hp;
}

// A plain summary for the victory / defeat screens and the autopilot.
export function combatSummary(combat) {
  return {
    phase: combat.phase,
    turn: combat.turn,
    playerHp: combat.player.hp,
    playerMaxHp: combat.player.maxHp,
    enemiesAlive: combat.enemies.filter((e) => e.alive).length,
    cardsPlayed: combat.cardsPlayed,
  };
}
