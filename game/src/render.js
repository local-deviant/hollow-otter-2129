// Ashen Spire — every pixel.
// One job: draw each screen on the 1280x800 canvas and register the clickable
// rectangles (hotspots) the input layer uses. It never changes game state;
// main.js owns the state, this file only shows it.

import { VIEW, PALETTE, CARD_COLORS, CARD_GLYPHS } from './config.js';
import { CARD_BY_ID, cardStats } from './cards.js';
import { RELIC_BY_ID } from './relics.js';

const W = VIEW.width;
const H = VIEW.height;

// ---- Small drawing helpers ------------------------------------------------

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'center', weight = '600') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function wrapText(ctx, str, x, y, maxWidth, lineHeight, size, color) {
  ctx.fillStyle = color;
  ctx.font = `500 ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => ctx.fillText(l, x, y + i * lineHeight));
  return lines.length;
}

function button(ctx, hotspots, x, y, w, h, label, action, data = null, opts = {}) {
  const enabled = opts.enabled !== false;
  ctx.fillStyle = enabled ? (opts.fill || '#3a2c20') : '#2a211a';
  ctx.strokeStyle = enabled ? (opts.edge || PALETTE.amber) : '#555';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, opts.size || 18, enabled ? (opts.color || PALETTE.parchment) : '#777');
  if (enabled) hotspots.push({ x, y, w, h, action, data });
  return { x, y, w, h };
}

function statusLine(unit) {
  const parts = [];
  if (unit.str) parts.push(`STR ${unit.str}`);
  if (unit.vuln) parts.push(`VULN ${unit.vuln}`);
  if (unit.weak) parts.push(`WEAK ${unit.weak}`);
  if (unit.burn) parts.push(`BURN ${unit.burn}`);
  if (unit.thorns) parts.push(`THORNS ${unit.thorns}`);
  return parts.join('  ');
}

function bar(ctx, x, y, w, h, frac, fill, bg = '#3a2c20') {
  ctx.fillStyle = bg;
  roundRect(ctx, x, y, w, h, 4);
  ctx.fill();
  if (frac > 0) {
    ctx.fillStyle = fill;
    roundRect(ctx, x, y, Math.max(6, w * Math.min(1, frac)), h, 4);
    ctx.fill();
  }
}

// ---- Cards ----------------------------------------------------------------

export const CARD_W = 150;
export const CARD_H = 210;

export function drawCard(ctx, hotspots, entry, x, y, scale = 1, opts = {}) {
  const stats = cardStats(entry);
  const w = CARD_W * scale;
  const h = CARD_H * scale;
  const color = CARD_COLORS[stats.type];
  ctx.save();
  if (opts.glow) {
    ctx.shadowColor = PALETTE.amberBright;
    ctx.shadowBlur = 18;
  }
  ctx.fillStyle = PALETTE.parchment;
  ctx.strokeStyle = entry.upgraded ? PALETTE.amberBright : color;
  ctx.lineWidth = entry.upgraded ? 4 : 3;
  roundRect(ctx, x, y, w, h, 10 * scale);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Type band.
  ctx.fillStyle = color;
  roundRect(ctx, x + 3, y + 3, w - 6, 30 * scale, 8 * scale);
  ctx.fill();
  text(ctx, stats.name, x + w / 2, y + 18 * scale, Math.max(11, 15 * scale), '#fff', 'center', '700');
  // Cost gem, top left.
  ctx.fillStyle = '#2f5d8a';
  ctx.beginPath();
  ctx.arc(x + 16 * scale, y + 16 * scale, 13 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#bcd6ee';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, String(stats.cost), x + 16 * scale, y + 17 * scale, 15 * scale, '#fff', 'center', '700');
  // Glyph.
  text(ctx, CARD_GLYPHS[stats.type], x + w / 2, y + 78 * scale, 44 * scale, color);
  // Effect text.
  wrapText(ctx, stats.text, x + w / 2, y + 108 * scale, w - 18 * scale, 17 * scale, 13.5 * scale, PALETTE.ink);
  // Rarity + upgrade mark.
  text(ctx, (entry.upgraded ? '+  ' : '') + stats.rarity.toUpperCase(), x + w / 2, y + h - 14 * scale, 11 * scale, '#7a6a55');
  if (opts.action) {
    hotspots.push({ x, y, w, h, action: opts.action, data: opts.data ?? entry });
  }
  return { x, y, w, h };
}

// ---- Top bar --------------------------------------------------------------

export function drawTopBar(ctx, hotspots, state) {
  const run = state.run;
  ctx.fillStyle = PALETTE.bgDeep;
  ctx.fillRect(0, 0, W, 56);
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(0, 56, W, 2);
  text(ctx, `HP ${Math.max(0, run.hp)} / ${run.maxHp}`, 90, 29, 19, '#e8b4a0', 'center', '700');
  bar(ctx, 170, 20, 130, 16, run.hp / run.maxHp, PALETTE.hpRed);
  text(ctx, `🪙 ${run.gold}`, 350, 29, 19, PALETTE.gold, 'center', '700');
  text(ctx, `Floor ${Math.min(run.floor, 11)} / 11`, 470, 29, 18, PALETTE.parchment);
  text(ctx, `Deck ${run.deck.length}`, 580, 29, 18, PALETTE.parchment);
  // Relics.
  let rx = 660;
  for (const id of run.relics) {
    const relic = RELIC_BY_ID[id];
    ctx.fillStyle = '#3a2c20';
    ctx.beginPath();
    ctx.arc(rx, 28, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.amber;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    text(ctx, relic.name[0], rx, 29, 14, PALETTE.amberBright, 'center', '700');
    rx += 36;
  }
  text(ctx, 'D deck · M mute · 1-9 play · E end turn', 1130, 29, 13, PALETTE.muted, 'center');
  hotspots.push({ x: 660, y: 8, w: Math.max(0, rx - 660), h: 40, action: 'relics', data: null });
}

// ---- Title ----------------------------------------------------------------

export function drawTitle(ctx, hotspots, state) {
  drawEmberBackdrop(ctx, state);
  text(ctx, 'ASHEN SPIRE', W / 2, 250, 84, PALETTE.amberBright, 'center', '800');
  text(ctx, 'A roguelike deckbuilder', W / 2, 320, 26, PALETTE.parchmentDim);
  text(ctx, 'Wren, Keeper of the last ember, climbs the burning tower to douse the fire at its crown.', W / 2, 360, 18, PALETTE.parchment);
  text(ctx, 'Build your deck. Read every intent. Slay the Ashen King — or the Drowned Queen.', W / 2, 392, 18, PALETTE.parchment);
  button(ctx, hotspots, W / 2 - 130, 450, 260, 56, 'CLIMB THE SPIRE', 'start-run', null, { size: 22 });
  if (state.bestFloor > 0) {
    text(ctx, `Best climb: floor ${state.bestFloor} of 11`, W / 2, 540, 17, PALETTE.muted);
  }
  text(ctx, 'Mouse + keyboard · 3 energy a turn · draw 5 · 10 floors + boss', W / 2, 580, 15, PALETTE.muted);
}

function drawEmberBackdrop(ctx, state) {
  ctx.fillStyle = PALETTE.bg;
  ctx.fillRect(0, 0, W, H);
  // A slow glow behind the title.
  const g = ctx.createRadialGradient(W / 2, 300, 40, W / 2, 300, 420);
  g.addColorStop(0, 'rgba(232,163,61,0.16)');
  g.addColorStop(1, 'rgba(232,163,61,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

// ---- Map ------------------------------------------------------------------

const NODE_ICONS = { battle: '⚔', elite: '👑', rest: '🔥', event: '?', shop: '🪙', treasure: '💎', boss: '♛' };
const NODE_COLORS = {
  battle: '#c9503c', elite: '#e8a33d', rest: '#7ba05b', event: '#8a6fc0',
  shop: '#e8c15a', treasure: '#4f7fa8', boss: '#d95f2e',
};

export function drawMap(ctx, hotspots, state) {
  const run = state.run;
  ctx.fillStyle = PALETTE.bg;
  ctx.fillRect(0, 0, W, H);
  drawTopBar(ctx, hotspots, state);
  text(ctx, `THE SPIRE — FLOOR ${Math.min(run.floor, 11)}`, W / 2, 92, 26, PALETTE.amberBright, 'center', '700');
  text(ctx, 'Choose your road. Every node ahead is reachable.', W / 2, 120, 15, PALETTE.muted);

  const available = new Set((state.availableNodes || []).map((n) => n.id));
  // Edges first, so nodes sit on top.
  ctx.strokeStyle = '#4a382a';
  ctx.lineWidth = 2;
  for (const row of run.map.rows) {
    for (const node of row) {
      for (const nextId of node.next) {
        const next = findNode(run, nextId);
        if (!next) continue;
        ctx.beginPath();
        ctx.moveTo(node.x, node.y);
        ctx.lineTo(next.x, next.y);
        ctx.stroke();
      }
    }
  }
  for (const row of run.map.rows) {
    for (const node of row) {
      const isAvailable = available.has(node.id);
      const isPast = node.floor < run.floor;
      ctx.fillStyle = isPast ? '#2a211a' : NODE_COLORS[node.type];
      ctx.beginPath();
      ctx.arc(node.x, node.y, node.type === 'boss' ? 30 : 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = isAvailable ? PALETTE.amberBright : '#6a5a48';
      ctx.lineWidth = isAvailable ? 3.5 : 1.5;
      ctx.stroke();
      text(ctx, NODE_ICONS[node.type], node.x, node.y + 1, node.type === 'boss' ? 26 : 17, '#fff');
      if (isAvailable) {
        hotspots.push({ x: node.x - 26, y: node.y - 26, w: 52, h: 52, action: 'map-node', data: node.id });
      }
    }
  }
  // Legend.
  const legend = ['⚔ battle', '👑 elite', '🔥 rest', '? event', '🪙 shop', '💎 treasure', '♛ boss'];
  text(ctx, legend.join('   ·   '), W / 2, 762, 14, PALETTE.muted);
}

function findNode(run, id) {
  for (const row of run.map.rows) for (const node of row) if (node.id === id) return node;
  return null;
}

// ---- Combat ---------------------------------------------------------------

export function drawCombat(ctx, hotspots, state) {
  const run = state.run;
  const combat = run.combat;
  ctx.fillStyle = PALETTE.bg;
  ctx.fillRect(0, 0, W, H);
  drawTopBar(ctx, hotspots, state);
  if (!combat) return;

  // Enemies, centred around y 270.
  const alive = combat.enemies.filter((e) => e.alive);
  const spacing = 260;
  const startX = W / 2 - ((alive.length - 1) * spacing) / 2;
  alive.forEach((enemy, i) => {
    const x = startX + i * spacing;
    drawEnemy(ctx, hotspots, enemy, x, 270, state.selectedCard !== null);
  });

  // Player panel, left.
  const p = combat.player;
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, 24, 440, 226, 120, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#3a2c20';
  ctx.beginPath();
  ctx.arc(64, 490, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.amber;
  ctx.stroke();
  text(ctx, 'W', 64, 491, 24, PALETTE.amberBright, 'center', '700');
  text(ctx, 'WREN', 120, 468, 16, PALETTE.parchment, 'left', '700');
  text(ctx, `HP ${Math.max(0, p.hp)} / ${p.maxHp}`, 120, 492, 15, '#e8b4a0', 'left');
  bar(ctx, 104, 508, 130, 12, p.hp / p.maxHp, PALETTE.hpRed);
  if (p.block > 0) text(ctx, `🛡 ${p.block}`, 120, 536, 15, '#9ec4de', 'left', '700');
  const pStatus = statusLine(p);
  const pPowers = Object.entries(p.powers).map(([k, v]) => `${k} ${v}`).join(' · ');
  const pLine = [pStatus, pPowers].filter(Boolean).join('   ');
  if (pLine) text(ctx, pLine, 137, 556, 11, PALETTE.parchmentDim, 'center');

  // Energy orb.
  ctx.fillStyle = '#2f5d8a';
  ctx.beginPath();
  ctx.arc(302, 500, 38, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#bcd6ee';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  text(ctx, String(p.energy), 302, 502, 30, '#fff', 'center', '800');
  text(ctx, 'ENERGY', 302, 552, 11, PALETTE.muted);

  // End Turn.
  button(ctx, hotspots, 1090, 492, 150, 56, 'END TURN  [E]', 'end-turn', null, { size: 17 });

  // Draw / discard piles.
  drawPile(ctx, 24, 700, combat.drawPile.length, 'DRAW');
  drawPile(ctx, 1150, 700, combat.discardPile.length, 'DISCARD');
  text(ctx, `Turn ${combat.turn}`, 640, 592, 15, PALETTE.muted);

  // Hand, y 570, scale 0.92.
  drawHand(ctx, hotspots, state);

  if (state.selectedCard !== null) {
    text(ctx, 'Choose a target — click an enemy, Esc to cancel', W / 2, 640, 16, PALETTE.amberBright, 'center', '700');
  }
}

function drawPile(ctx, x, y, count, label) {
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, 106, 64, 8);
  ctx.fill();
  ctx.stroke();
  text(ctx, String(count), x + 53, y + 26, 20, PALETTE.parchment, 'center', '700');
  text(ctx, label, x + 53, y + 50, 11, PALETTE.muted);
}

function drawHand(ctx, hotspots, state) {
  const combat = state.run.combat;
  const scale = 0.92;
  const w = CARD_W * scale;
  const gap = 12;
  const total = combat.hand.length * w + (combat.hand.length - 1) * gap;
  let x = (W - total) / 2;
  const y = 570;
  combat.hand.forEach((entry, i) => {
    const raised = state.hoverCard === i || state.selectedCard === i;
    const cy = raised ? y - 26 : y;
    const stats = cardStats(entry);
    const affordable = combat.player.energy >= stats.cost;
    ctx.save();
    if (!affordable) ctx.globalAlpha = 0.55;
    drawCard(ctx, hotspots, entry, x, cy, scale, {
      action: 'play-card',
      data: i,
      glow: state.selectedCard === i,
    });
    ctx.restore();
    text(ctx, String(i + 1), x + w / 2, cy + CARD_H * scale + 16, 12, PALETTE.muted);
    x += w + gap;
  });
}

function drawEnemy(ctx, hotspots, enemy, x, y, targeting) {
  // Intent, above.
  const intent = enemy.intent;
  if (intent) {
    const label = intentLabel(intent);
    ctx.fillStyle = '#241c17';
    ctx.strokeStyle = '#6a5a48';
    ctx.lineWidth = 1.5;
    roundRect(ctx, x - 78, y - 108, 156, 34, 8);
    ctx.fill();
    ctx.stroke();
    text(ctx, label, x, y - 90, 15, PALETTE.amberBright, 'center', '700');
  }
  // Body: coloured circle + glyph.
  ctx.fillStyle = enemy.color;
  ctx.beginPath();
  ctx.arc(x, y, 55, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = targeting ? PALETTE.amberBright : '#2a211a';
  ctx.lineWidth = targeting ? 4 : 2;
  ctx.stroke();
  text(ctx, enemy.glyph, x, y + 2, 44, '#fff', 'center', '800');
  // Name + HP bar + Block.
  text(ctx, enemy.name, x, y + 78, 16, PALETTE.parchment, 'center', '700');
  bar(ctx, x - 60, y + 92, 120, 12, enemy.hp / enemy.maxHp, PALETTE.hpGreen);
  text(ctx, `${Math.max(0, enemy.hp)} / ${enemy.maxHp}`, x, y + 98, 11, '#fff', 'center', '700');
  if (enemy.block > 0) text(ctx, `🛡 ${enemy.block}`, x, y + 122, 14, '#9ec4de', 'center', '700');
  const st = statusLine(enemy);
  if (st) text(ctx, st, x, y + 142, 12, PALETTE.parchmentDim, 'center');
  if (targeting) {
    hotspots.push({ x: x - 60, y: y - 60, w: 120, h: 120, action: 'target-enemy', data: enemy });
  }
}

function intentLabel(intent) {
  if (intent.kind === 'attack') {
    const hits = intent.hits > 1 ? ` ×${intent.hits}` : '';
    const extra = intent.burn ? ` +${intent.burn}🔥` : intent.weak ? ` +Weak` : intent.vuln ? ` +Vuln` : '';
    return `⚔ ${intent.dmg}${hits}  ${intent.name}${extra}`;
  }
  if (intent.kind === 'block') return `🛡 ${intent.amount}  ${intent.name}`;
  if (intent.kind === 'buff') return `↑ ${intent.str ? `+${intent.str} STR` : ''}${intent.thorns ? `+${intent.thorns} Thorns` : ''}  ${intent.name}`;
  return `☠ ${intent.name}`;
}

// ---- Reward / rest / shop / event -----------------------------------------

function panel(ctx, title, sub) {
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, 240, 120, 800, 560, 14);
  ctx.fill();
  ctx.stroke();
  text(ctx, title, W / 2, 165, 30, PALETTE.amberBright, 'center', '800');
  if (sub) text(ctx, sub, W / 2, 200, 16, PALETTE.parchmentDim);
}

export function drawReward(ctx, hotspots, state) {
  const run = state.run;
  const reward = run.reward;
  ctx.fillStyle = PALETTE.bg;
  ctx.fillRect(0, 0, W, H);
  drawTopBar(ctx, hotspots, state);
  if (!reward) return;
  if (reward.kind === 'treasure') {
    panel(ctx, 'TREASURE', reward.text);
    button(ctx, hotspots, W / 2 - 110, 560, 220, 52, 'CONTINUE', 'reward-continue');
    return;
  }
  panel(ctx, 'VICTORY', `The room falls silent. You claim your spoils.`);
  text(ctx, `+ ${reward.gold} gold`, W / 2, 235, 22, PALETTE.gold, 'center', '700');
  if (reward.relic) {
    const relic = RELIC_BY_ID[reward.relic];
    text(ctx, `Relic gained: ${relic.name} — ${relic.text}`, W / 2, 270, 16, PALETTE.amberBright);
  }
  text(ctx, 'Choose a card — or skip:', W / 2, 310, 17, PALETTE.parchment);
  const scale = 0.92;
  const w = CARD_W * scale;
  const total = 3 * w + 2 * 24;
  let x = (W - total) / 2;
  reward.cards.forEach((entry) => {
    drawCard(ctx, hotspots, entry, x, 340, scale, { action: 'reward-card', data: entry.id });
    x += w + 24;
  });
  button(ctx, hotspots, W / 2 - 110, 600, 220, 48, 'SKIP', 'reward-skip', null, { size: 17 });
}

export function drawRest(ctx, hotspots, state) {
  const run = state.run;
  ctx.fillStyle = PALETTE.bg;
  ctx.fillRect(0, 0, W, H);
  drawTopBar(ctx, hotspots, state);
  panel(ctx, 'CAMPFIRE', 'The embers are warm here. Rest a while before the climb.');
  text(ctx, `HP ${run.hp} / ${run.maxHp}`, W / 2, 250, 20, '#e8b4a0', 'center', '700');
  button(ctx, hotspots, W / 2 - 260, 320, 520, 60, `REST — heal ${Math.floor(run.maxHp * 0.3)} HP`, 'rest-heal', null, { size: 19 });
  const upgradable = run.deck.some((c) => !c.upgraded);
  button(ctx, hotspots, W / 2 - 260, 400, 520, 60, 'SMITH — upgrade a random card', 'rest-upgrade', null, { size: 19, enabled: upgradable });
  text(ctx, upgradable ? '' : 'Every card is already upgraded.', W / 2, 480, 15, PALETTE.muted);
}

export function drawShop(ctx, hotspots, state) {
  const run = state.run;
  const shop = run.shop;
  ctx.fillStyle = PALETTE.bg;
  ctx.fillRect(0, 0, W, H);
  drawTopBar(ctx, hotspots, state);
  if (!shop) return;
  text(ctx, 'THE SOOT MARKET', W / 2, 96, 28, PALETTE.amberBright, 'center', '800');
  text(ctx, `Your gold: ${run.gold}`, W / 2, 126, 17, PALETTE.gold, 'center', '700');
  const scale = 0.85;
  const w = CARD_W * scale;
  const total = 4 * w + 3 * 24;
  let x = (W - total) / 2;
  shop.cards.forEach((item, i) => {
    if (item) {
      drawCard(ctx, hotspots, item.entry, x, 170, scale, { action: 'shop-card', data: i });
      const afford = run.gold >= item.price;
      text(ctx, `🪙 ${item.price}`, x + w / 2, 170 + CARD_H * scale + 24, 17, afford ? PALETTE.gold : '#8a5a4a', 'center', '700');
    } else {
      text(ctx, 'SOLD', x + w / 2, 260, 18, PALETTE.muted, 'center', '700');
    }
    x += w + 24;
  });
  let y = 450;
  if (shop.relic) {
    const relic = RELIC_BY_ID[shop.relic.id];
    const afford = run.gold >= shop.relic.price;
    button(ctx, hotspots, W / 2 - 280, y, 560, 52,
      `RELIC: ${relic.name} — ${relic.text}  (🪙 ${shop.relic.price})`, 'shop-relic', null,
      { size: 15, enabled: afford });
    y += 68;
  }
  button(ctx, hotspots, W / 2 - 280, y, 560, 52,
    shop.removed ? 'CARD REMOVED' : `REMOVE A CARD — 🪙 ${shop.removePrice} (starter first)`, 'shop-remove', null,
    { size: 15, enabled: !shop.removed && run.gold >= shop.removePrice });
  y += 68;
  button(ctx, hotspots, W / 2 - 110, y + 10, 220, 48, 'LEAVE SHOP', 'shop-leave', null, { size: 17 });
}

export function drawEvent(ctx, hotspots, state) {
  const run = state.run;
  const event = run.event;
  ctx.fillStyle = PALETTE.bg;
  ctx.fillRect(0, 0, W, H);
  drawTopBar(ctx, hotspots, state);
  if (!event) return;
  panel(ctx, event.def.name.toUpperCase(), event.def.text);
  let y = 300;
  event.def.choices.forEach((choice, i) => {
    const available = state.eventAvailable ? state.eventAvailable[i] : true;
    button(ctx, hotspots, W / 2 - 320, y, 640, 56, `${choice.label} — ${choice.desc}`, 'event-choice', i,
      { size: 15, enabled: available });
    y += 72;
  });
  if (event.done) {
    text(ctx, event.result, W / 2, 560, 17, PALETTE.amberBright);
    button(ctx, hotspots, W / 2 - 110, 590, 220, 48, 'CONTINUE', 'event-continue', null, { size: 17 });
  }
}

// ---- Victory / defeat -----------------------------------------------------

export function drawEnd(ctx, hotspots, state, victory) {
  const run = state.run;
  ctx.fillStyle = PALETTE.bg;
  ctx.fillRect(0, 0, W, H);
  drawEmberBackdrop(ctx, state);
  text(ctx, victory ? 'THE SPIRE IS DARK' : 'THE EMBER DIES', W / 2, 240, 56, victory ? PALETTE.amberBright : PALETTE.red, 'center', '800');
  text(ctx, victory
    ? 'Wren douses the last flame. The tower cools, and the climb is done.'
    : 'Wren falls on the cold stone. The ember gutters — but the Spire still burns.', W / 2, 310, 19, PALETTE.parchment);
  const stats = run.stats;
  text(ctx, `Floors cleared: ${stats.floorsCleared}  ·  Foes slain: ${stats.kills}  ·  Cards played: ${stats.cardsPlayed}  ·  Gold earned: ${stats.goldEarned}`, W / 2, 380, 17, PALETTE.parchmentDim);
  text(ctx, `Best climb: floor ${state.bestFloor} of 11`, W / 2, 420, 17, PALETTE.muted);
  button(ctx, hotspots, W / 2 - 130, 480, 260, 56, 'CLIMB AGAIN', 'start-run', null, { size: 20 });
}

// ---- Deck overlay ---------------------------------------------------------

export function drawDeckOverlay(ctx, hotspots, state) {
  const run = state.run;
  ctx.fillStyle = 'rgba(16,13,11,0.92)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, `YOUR DECK — ${run.deck.length} cards`, W / 2, 60, 28, PALETTE.amberBright, 'center', '800');
  const scale = 0.62;
  const w = CARD_W * scale;
  const h = CARD_H * scale;
  const perRow = 7;
  const gapX = 18;
  const gapY = 22;
  const totalW = perRow * w + (perRow - 1) * gapX;
  let x0 = (W - totalW) / 2;
  let y0 = 100;
  // Group identical cards: show one card per unique entry with a count.
  const grouped = new Map();
  for (const entry of run.deck) {
    const key = `${entry.id}:${entry.upgraded}`;
    if (!grouped.has(key)) grouped.set(key, { entry, count: 0 });
    grouped.get(key).count += 1;
  }
  let i = 0;
  for (const { entry, count } of grouped.values()) {
    const col = i % perRow;
    const row = Math.floor(i / perRow);
    const x = x0 + col * (w + gapX);
    const y = y0 + row * (h + gapY);
    drawCard(ctx, hotspots, entry, x, y, scale);
    if (count > 1) {
      ctx.fillStyle = PALETTE.amber;
      ctx.beginPath();
      ctx.arc(x + w - 8, y + 10, 14, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, `×${count}`, x + w - 8, y + 11, 13, '#171310', 'center', '800');
    }
    i++;
  }
  // Relics row.
  if (run.relics.length > 0) {
    const y = y0 + Math.ceil(grouped.size / perRow) * (h + gapY) + 30;
    text(ctx, 'RELICS', W / 2, y, 18, PALETTE.amberBright, 'center', '700');
    let rx = W / 2 - (run.relics.length * 120) / 2;
    for (const id of run.relics) {
      const relic = RELIC_BY_ID[id];
      text(ctx, relic.name, rx + 60, y + 34, 15, PALETTE.parchment, 'center', '700');
      wrapText(ctx, relic.text, rx + 60, y + 52, 220, 16, 12, PALETTE.muted);
      rx += 120;
    }
  }
  button(ctx, hotspots, W / 2 - 110, H - 70, 220, 48, 'CLOSE  [D]', 'close-deck', null, { size: 17 });
}

// ---- Floating numbers + particles -----------------------------------------

export function drawFloats(ctx, floats) {
  for (const f of floats) {
    const alpha = Math.max(0, f.life / f.maxLife);
    ctx.globalAlpha = alpha;
    text(ctx, f.text, f.x, f.y, f.size || 22, f.color, 'center', '800');
    ctx.globalAlpha = 1;
  }
}

export function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, Math.min(0.7, p.life / 100));
    ctx.fillStyle = p.color || '#e8a33d';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawToast(ctx, message) {
  if (!message) return;
  ctx.fillStyle = 'rgba(36,28,23,0.95)';
  ctx.strokeStyle = PALETTE.amber;
  ctx.lineWidth = 1.5;
  const w = Math.min(700, ctx.measureText(message).width + 60);
  roundRect(ctx, W / 2 - w / 2, H - 92, w, 40, 8);
  ctx.fill();
  ctx.stroke();
  text(ctx, message, W / 2, H - 71, 15, PALETTE.parchment);
}
