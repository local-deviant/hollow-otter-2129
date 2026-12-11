// Ashen Spire — deterministic screenshot scenes.
// One job: build the exact game state each screenshot shows, from a fixed
// seed, so ?shot=combat&seed=1 always renders the same frame. main.js calls
// applyShot after starting a fresh run; nothing here touches the live game.

import { makeRng } from './rng.js';
import { newRun, availableNodes } from './run.js';
import { createCombat } from './combat.js';
import { makeCard } from './cards.js';

export function parseShot() {
  const params = new URLSearchParams(window.location.search);
  return {
    shot: params.get('shot'),
    seed: Number(params.get('seed') || '1') || 1,
  };
}

const SHOT_HAND = ['spark-slash', 'ash-guard', 'kindling', 'sear', 'ember-burst'];

// A five-card hand, full energy, and a couple of cards in each pile, so the
// frame reads as mid-fight rather than turn one.
function stageCombatHand(combat) {
  combat.hand = SHOT_HAND.map((id) => makeCard(id));
  combat.player.energy = 3;
  combat.drawPile = combat.drawPile.slice(0, 5);
  combat.discardPile = [makeCard('ash-guard'), makeCard('spark-slash')];
}

export function applyShot(state, shot, seed) {
  const rng = makeRng(seed);
  if (shot === 'combat') {
    const run = newRun(seed);
    run.floor = 4;
    run.combat = createCombat(run, rng, ['rust-hound', 'ash-imp'], 'battle');
    stageCombatHand(run.combat);
    state.run = run;
    state.screen = 'combat';
    state.availableNodes = [];
    return true;
  }
  if (shot === 'boss') {
    const run = newRun(seed);
    run.floor = 11;
    run.hp = 41;
    run.combat = createCombat(run, rng, ['ashen-king'], 'boss');
    stageCombatHand(run.combat);
    state.run = run;
    state.screen = 'combat';
    state.availableNodes = [];
    return true;
  }
  if (shot === 'map') {
    const run = newRun(seed);
    state.run = run;
    state.screen = 'map';
    state.availableNodes = availableNodes(run);
    return true;
  }
  if (shot === 'reward') {
    const run = newRun(seed);
    run.gold = 97;
    run.reward = {
      kind: 'combat',
      gold: 42,
      cards: [makeCard('sear'), makeCard('rally'), makeCard('thornmail')],
      relic: 'cinder-charm',
      nodeType: 'battle',
    };
    state.run = run;
    state.screen = 'reward';
    state.availableNodes = [];
    return true;
  }
  return false;
}
