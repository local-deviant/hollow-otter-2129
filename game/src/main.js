// Ashen Spire — boot, loop and the screen state machine.
// One job: own the game state, wire input actions to run.js / combat.js,
// and draw one frame per animation tick. Rendering lives in render.js;
// rules live in combat.js and run.js; this file only connects them.

import { VIEW, PALETTE } from './config.js';
import { makeRng } from './rng.js';
import { newRun, availableNodes, enterNode, finishCombat, takeRewardCard,
  buyShopCard, buyShopRelic, removeShopCard, leaveShop, restHeal, restUpgrade,
  eventChoiceAvailable, applyEventChoice, leaveEvent, bestFloorKey } from './run.js';
import { playCard, endPlayerTurn, syncRunHp as syncHp } from './combat.js';
import { cardStats } from './cards.js';
import { RELIC_BY_ID } from './relics.js';
import { attachInput } from './input.js';
import { parseShot, applyShot } from './shots.js';
import { drawTitle, drawMap, drawCombat, drawReward, drawRest, drawShop, drawEvent,
  drawEnd, drawDeckOverlay, drawFloats, drawParticles, drawToast } from './render.js';
import { playSound, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const state = {
  screen: 'title', // title | map | combat | reward | rest | shop | event | victory | defeat
  run: null,
  deckOpen: false,
  hoverCard: null,
  selectedCard: null,
  availableNodes: [],
  eventAvailable: [],
  floats: [],
  particles: [],
  shake: 0,
  toast: '',
  toastUntil: 0,
  bestFloor: 0,
  shotMode: false,
};
window.__ashen = { state };

try {
  state.bestFloor = Number(window.localStorage.getItem(bestFloorKey()) || '0') || 0;
} catch {
  state.bestFloor = 0;
}

function saveBestFloor() {
  try {
    window.localStorage.setItem(bestFloorKey(), String(state.bestFloor));
  } catch {
    // A browser that refuses storage still plays the game.
  }
}

function showToast(message, ms = 2600) {
  state.toast = message;
  state.toastUntil = performance.now() + ms;
}

// ---- Combat event feedback ----------------------------------------------

function enemyScreenX(combat, enemy) {
  const alive = combat.enemies.filter((e) => e.alive);
  const i = alive.indexOf(enemy);
  return VIEW.width / 2 - ((alive.length - 1) * 260) / 2 + i * 260;
}

function drainCombatEvents(combat) {
  for (const ev of combat.events) {
    if (ev.type === 'damage' && ev.amount > 0) {
      if (ev.who === 'player') {
        state.floats.push({ x: 137, y: 460, text: `-${ev.amount}`, color: '#ff7a5c', life: 70, maxLife: 70, size: 24 });
        state.shake = 9;
        playSound('hurt');
      } else {
        const enemy = combat.enemies[ev.index];
        if (enemy) {
          state.floats.push({ x: enemyScreenX(combat, enemy), y: 210, text: `-${ev.amount}`, color: '#ffd27a', life: 70, maxLife: 70, size: 24 });
          playSound('hit');
        }
      }
    } else if (ev.type === 'heal' && ev.amount > 0) {
      state.floats.push({ x: 137, y: 460, text: `+${ev.amount}`, color: '#8ac07a', life: 70, maxLife: 70, size: 22 });
    } else if (ev.type === 'block' && ev.amount > 0 && ev.who === 'player') {
      state.floats.push({ x: 137, y: 520, text: `+${ev.amount} Block`, color: '#9ec4de', life: 60, maxLife: 60, size: 16 });
    }
  }
  combat.events.length = 0;
}

function afterCombatAction() {
  const combat = state.run.combat;
  if (!combat) return;
  drainCombatEvents(combat);
  if (combat.phase === 'won' || combat.phase === 'lost') {
    syncHp(state.run, combat);
    const rng = makeRng((state.run.seed ^ 0x9e3779b9) + combat.turn * 7919);
    const result = finishCombat(state.run, rng, combat.phase === 'won');
    if (combat.phase === 'won') playSound('win');
    else playSound('lose');
    state.selectedCard = null;
    state.screen = result.screen;
    if (result.screen === 'map') state.availableNodes = availableNodes(state.run);
    if (result.screen === 'victory' || result.screen === 'defeat') {
      const reached = result.screen === 'victory' ? 11 : state.run.floor;
      if (reached > state.bestFloor) {
        state.bestFloor = reached;
        saveBestFloor();
      }
    }
  }
}

// ---- Actions --------------------------------------------------------------

function startRun() {
  const seed = (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
  state.run = newRun(seed);
  state.screen = 'map';
  state.deckOpen = false;
  state.selectedCard = null;
  state.availableNodes = availableNodes(state.run);
  playSound('click');
}

function onAction(action, data) {
  if (action === 'start-run') { startRun(); return; }
  if (action === 'mute') { toggleMute(); return; }
  if (!state.run) return;

  switch (action) {
    case 'map-node': {
      const rng = makeRng((state.run.seed ^ 0x51ed) + state.run.floor * 104729);
      const result = enterNode(state.run, rng, data);
      if (!result) break;
      state.screen = result.screen;
      state.selectedCard = null;
      if (result.screen === 'map') state.availableNodes = availableNodes(state.run);
      if (result.screen === 'event') {
        state.eventAvailable = state.run.event.def.choices.map((c) => eventChoiceAvailable(state.run, c));
      }
      playSound('click');
      break;
    }
    case 'play-card': {
      if (state.screen !== 'combat' || !state.run.combat) break;
      const combat = state.run.combat;
      const entry = combat.hand[data];
      if (!entry) break;
      if (state.selectedCard === data) { state.selectedCard = null; break; }
      const stats = cardStats(entry);
      const alive = combat.enemies.filter((e) => e.alive).length;
      if (stats.type === 'attack' && alive > 1) {
        state.selectedCard = data;
        break;
      }
      const res = playCard(combat, data, 0);
      if (!res.ok) showToast(res.reason === 'not enough energy' ? 'Not enough energy.' : 'Cannot play that now.');
      else playSound('card');
      state.selectedCard = null;
      afterCombatAction();
      break;
    }
    case 'target-enemy': {
      if (state.screen !== 'combat' || state.selectedCard === null || !state.run.combat) break;
      const combat = state.run.combat;
      const alive = combat.enemies.filter((e) => e.alive);
      const idx = alive.indexOf(data);
      if (idx === -1) break;
      const res = playCard(combat, state.selectedCard, idx);
      if (res.ok) playSound('card');
      state.selectedCard = null;
      afterCombatAction();
      break;
    }
    case 'end-turn': {
      if (state.screen !== 'combat' || !state.run.combat) break;
      state.selectedCard = null;
      endPlayerTurn(state.run.combat);
      afterCombatAction();
      break;
    }
    case 'reward-card': {
      if (takeRewardCard(state.run, data)) {
        playSound('gold');
        showToast('Card added to your deck.');
      }
      state.screen = 'map';
      state.availableNodes = availableNodes(state.run);
      break;
    }
    case 'reward-skip':
    case 'reward-continue': {
      state.screen = 'map';
      state.availableNodes = availableNodes(state.run);
      playSound('click');
      break;
    }
    case 'rest-heal': {
      const healed = restHeal(state.run);
      showToast(`You rest by the fire and recover ${healed} HP.`);
      state.screen = 'map';
      state.availableNodes = availableNodes(state.run);
      break;
    }
    case 'rest-upgrade': {
      const rng = makeRng((state.run.seed ^ 0x51ed) + state.run.floor * 104729);
      const id = restUpgrade(state.run, rng);
      showToast(id ? 'A card glows brighter — upgraded.' : 'Every card is already upgraded.');
      state.screen = 'map';
      state.availableNodes = availableNodes(state.run);
      break;
    }
    case 'shop-card': {
      if (buyShopCard(state.run, data)) playSound('gold');
      else showToast('Not enough gold.');
      break;
    }
    case 'shop-relic': {
      if (buyShopRelic(state.run, data)) playSound('gold');
      else showToast('Not enough gold.');
      break;
    }
    case 'shop-remove': {
      const removed = removeShopCard(state.run);
      showToast(removed ? 'A card leaves your deck.' : 'Cannot remove a card now.');
      break;
    }
    case 'shop-leave': {
      leaveShop(state.run);
      state.screen = 'map';
      state.availableNodes = availableNodes(state.run);
      playSound('click');
      break;
    }
    case 'event-choice': {
      if (state.run.event.done) break;
      const choice = state.run.event.def.choices[data];
      if (!eventChoiceAvailable(state.run, choice)) break;
      const rng = makeRng((state.run.seed ^ 0x51ed) + state.run.floor * 104729);
      state.run.event.result = applyEventChoice(state.run, rng, choice);
      state.run.event.done = true;
      playSound('click');
      break;
    }
    case 'event-continue': {
      leaveEvent(state.run);
      state.screen = 'map';
      state.availableNodes = availableNodes(state.run);
      playSound('click');
      break;
    }
    case 'relics': {
      const names = state.run.relics.map((id) => RELIC_BY_ID[id].name);
      showToast(names.length > 0 ? `Relics: ${names.join(', ')}` : 'No relics yet — elites and treasure hold them.');
      break;
    }
    case 'close-deck': {
      state.deckOpen = false;
      break;
    }
    default:
      break;
  }
}

function onKey(key) {
  if (key === 'mute') { toggleMute(); return; }
  if (key === 'deck') {
    if (state.run && state.screen !== 'title') state.deckOpen = !state.deckOpen;
    return;
  }
  if (key === 'escape') {
    if (state.deckOpen) state.deckOpen = false;
    else state.selectedCard = null;
    return;
  }
  if (key === 'end-turn') { onAction('end-turn'); return; }
  if (key === 'confirm') {
    if (state.screen === 'title') onAction('start-run');
    return;
  }
  if (key.startsWith('card-')) {
    const idx = Number(key.slice(5));
    onAction('play-card', idx);
  }
}

// ---- Boot + loop ----------------------------------------------------------

let hotspots = [];

attachInput(canvas, {
  hotspots: () => hotspots,
  click: (action, data) => onAction(action, data),
  hover: (index) => { state.hoverCard = index; },
  key: (key) => onKey(key),
});

const { shot, seed } = parseShot();
if (shot) {
  state.shotMode = true;
  state.run = newRun(seed);
  applyShot(state, shot, seed);
}

function spawnEmber() {
  state.particles.push({
    x: 40 + Math.random() * (VIEW.width - 80),
    y: VIEW.height + 6,
    vy: -(0.3 + Math.random() * 0.7),
    vx: (Math.random() - 0.5) * 0.3,
    size: 1 + Math.random() * 2.4,
    life: 260 + Math.random() * 200,
    color: Math.random() < 0.7 ? '#e8a33d' : '#d95f2e',
  });
}

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(50, now - lastTime);
  lastTime = now;

  // Particles: embers drift up and fade.
  if (state.particles.length < 60 && Math.random() < 0.25) spawnEmber();
  for (const p of state.particles) {
    p.x += p.vx;
    p.y += p.vy;
    p.life -= dt / 16;
  }
  state.particles = state.particles.filter((p) => p.life > 0 && p.y > -10);
  for (const f of state.floats) {
    f.y -= dt / 22;
    f.life -= dt / 16;
  }
  state.floats = state.floats.filter((f) => f.life > 0);
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt / 40);
  if (state.toast && now > state.toastUntil) state.toast = '';

  hotspots = [];
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  switch (state.screen) {
    case 'title': drawTitle(ctx, hotspots, state); break;
    case 'map': drawMap(ctx, hotspots, state); break;
    case 'combat': drawCombat(ctx, hotspots, state); break;
    case 'reward': drawReward(ctx, hotspots, state); break;
    case 'rest': drawRest(ctx, hotspots, state); break;
    case 'shop': drawShop(ctx, hotspots, state); break;
    case 'event': drawEvent(ctx, hotspots, state); break;
    case 'victory': drawEnd(ctx, hotspots, state, true); break;
    case 'defeat': drawEnd(ctx, hotspots, state, false); break;
    default: drawTitle(ctx, hotspots, state); break;
  }
  ctx.restore();
  drawParticles(ctx, state.particles);
  drawFloats(ctx, state.floats);
  drawToast(ctx, state.toast);
  if (state.deckOpen && state.run) drawDeckOverlay(ctx, hotspots, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
