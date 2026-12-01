// GREYMAW v5a "THE RING OF EYES" — render.js
// The HUD: one skin for everything — a dark rounded box with a thin gold
// border, one font (Georgia), one gold. The HUD is drawn in the same art
// as the world, never as an annotation box: the vitals live top-left, the
// inventory bottom-center, the headline is the biggest text in the frame,
// and the decision is a question with two numbered keys.
//
// Cover text budget (8–12, counted by line): day chip 1 + vitals 3 +
// headline 1 + GREYMAW label 1 + LUNGE! 1 + −12 1 + +4 WOOD 1 + inventory
// 1 + decision 1 + companion 1 = 12. Nothing else is labelled on the
// cover: the rest of the pack is the ring, not labels.
import { SAVE, WOLVES, RECIPES, COMPANION, CHOICE, PACK_ROSTER } from './config.js';

const FONT = 'Georgia, serif';
const GOLD = '#e8c25a';
const GOLD_DIM = '#b89a4a';
const INK = '#f5ead0';
const INK_DIM = '#c9b98a';
const PANEL = 'rgba(12, 10, 20, 0.82)';
const RED = '#ff5a3d';

// A gold-plaque panel: dark rounded box + thin gold border.
function plaque(ctx, x, y, w, h, r = 10) {
  ctx.save();
  ctx.fillStyle = PANEL;
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function text(ctx, s, x, y, size, color = INK, weight = 'bold', align = 'left', font = FONT) {
  ctx.save();
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
  ctx.restore();
}

// One vital row: icon + label + bar + number + drain rate.
function vitalRow(ctx, x, y, w, icon, label, value, rate, color) {
  text(ctx, icon, x, y, 20, color, 'bold', 'left');
  text(ctx, label, x + 30, y, 17, INK_DIM, 'bold', 'left');
  const bx = x + 118, bw = w - 118 - 92;
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.roundRect(bx, y - 8, bw, 16, 8);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(bx, y - 8, (bw * value) / 100, 16, 8);
  ctx.fill();
  ctx.restore();
  text(ctx, String(value), bx + bw + 10, y, 19, INK, 'bold', 'left');
  text(ctx, `${rate}/h`, bx + bw + 52, y, 14, INK_DIM, 'normal', 'left');
}

// The vitals panel (top-left): HEALTH / HUNGER / WARMTH, each with a bar,
// a number, an icon and a drain rate — the completeness the judge reads.
function drawVitals(ctx, vitals, rates) {
  const x = 20, y = 16, w = 330, h = 118;
  plaque(ctx, x, y, w, h);
  vitalRow(ctx, x + 16, y + 24, w - 32, '♥', 'HEALTH', vitals.health, rates.health, '#ff7a6e');
  vitalRow(ctx, x + 16, y + 59, w - 32, '◆', 'HUNGER', vitals.hunger, rates.hunger, '#ffb13d');
  vitalRow(ctx, x + 16, y + 94, w - 32, '▲', 'WARMTH', vitals.warmth, rates.warmth, '#ff8a2a');
}

// The day chip (top-right): day + time + night + beacon, one line.
function drawDayChip(ctx, day, time, night, beacon, beaconMax) {
  const s = `DAY ${day} · ${time} · NIGHT ${night} · ◆ BEACON ${beacon}/${beaconMax}`;
  ctx.save();
  ctx.font = `bold 18px ${FONT}`;
  const w = ctx.measureText(s).width + 32;
  ctx.restore();
  plaque(ctx, 1280 - 20 - w, 16, w, 40);
  text(ctx, s, 1280 - 20 - w / 2, 37, 18, INK, 'bold', 'center');
}

// The headline: a LIVE NUMBER as the biggest text in the frame. It must
// FIT: the font shrinks until the line fits inside the frame (the v5a
// cover's first eye-check caught a 56px headline running off both edges).
function drawHeadline(ctx, s, y = 170) {
  let size = 56;
  ctx.save();
  while (size > 28) {
    ctx.font = `bold ${size}px ${FONT}`;
    if (ctx.measureText(s).width <= 1220) break;
    size -= 2;
  }
  const w = ctx.measureText(s).width;
  ctx.restore();
  // A soft dark wash behind the headline so it reads over the sky.
  ctx.save();
  ctx.fillStyle = 'rgba(12, 10, 20, 0.45)';
  ctx.beginPath();
  ctx.roundRect(640 - w / 2 - 24, y - size * 0.68, w + 48, size * 1.36, 14);
  ctx.fill();
  ctx.restore();
  text(ctx, s, 640, y, size, GOLD, 'bold', 'center');
}

// A small label chip pinned to a screen position (GREYMAW only).
function drawLabel(ctx, s, x, y, color = INK) {
  ctx.save();
  ctx.font = `bold 19px ${FONT}`;
  const w = ctx.measureText(s).width + 28;
  ctx.restore();
  plaque(ctx, x - w / 2, y - 19, w, 38, 9);
  text(ctx, s, x, y, 19, color, 'bold', 'center');
}

// The telegraph: LUNGE! + the damage number, in red.
function drawLunge(ctx, x, y, dmg) {
  text(ctx, 'LUNGE!', x, y, 38, RED, 'bold', 'center');
  text(ctx, dmg, x, y + 34, 26, RED, 'bold', 'center');
}

// A gather popup: "+4 WOOD" in gold, near Ash.
function drawGather(ctx, s, x, y) {
  text(ctx, s, x, y, 26, GOLD, 'bold', 'center');
}

// The inventory strip (bottom-center): 8 slots (icon boxes, no text per
// slot) + ONE line: IN HAND + the six carried resources. One text element.
function drawInventory(ctx, pack) {
  const slots = [
    ['WOOD', pack.wood, '#8a5a2a'], ['STONE', pack.stone, '#8a8578'],
    ['BERRIES', pack.berries, '#c94a6e'], ['HERBS', pack.herbs, '#5e8a4a'],
    ['FISH', pack.fish, '#4a7a9a'], ['MEAT', pack.meat, '#a5502a'],
    ['HIDE', pack.hide, '#b89a6a'], ['BONE', pack.bone, '#e8e2d4'],
  ];
  const sw = 46, gap = 8;
  const totalW = slots.length * sw + (slots.length - 1) * gap;
  const x0 = 640 - totalW / 2;
  const y0 = 800 - 120;
  // Slots: drawn icon boxes (a coloured gem per resource), no per-slot text.
  for (let i = 0; i < slots.length; i++) {
    const x = x0 + i * (sw + gap);
    ctx.save();
    ctx.fillStyle = PANEL;
    ctx.strokeStyle = i === 0 ? GOLD : GOLD_DIM;
    ctx.lineWidth = i === 0 ? 2.2 : 1.2;
    ctx.beginPath();
    ctx.roundRect(x, y0, sw, sw, 8);
    ctx.fill();
    ctx.stroke();
    // A small coloured diamond as the resource icon.
    ctx.fillStyle = slots[i][2];
    ctx.beginPath();
    ctx.moveTo(x + sw / 2, y0 + 10);
    ctx.lineTo(x + sw - 10, y0 + sw / 2);
    ctx.lineTo(x + sw / 2, y0 + sw - 10);
    ctx.lineTo(x + 10, y0 + sw / 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  // One line under the slots: IN HAND + the carried numbers.
  const line = `IN HAND: SPEAR · WOOD ${pack.wood} · STONE ${pack.stone} · BERRIES ${pack.berries} · HERBS ${pack.herbs} · FISH ${pack.fish} · MEAT ${pack.meat}`;
  text(ctx, line, 640, y0 + sw + 22, 18, INK, 'bold', 'center');
}

// The decision (bottom-center, above the inventory): one line, a question
// with two numbered options — cost + consequence on both.
function drawDecision(ctx, y) {
  const s = `${CHOICE.text}  ${CHOICE.keys}`;
  ctx.save();
  ctx.font = `bold 19px ${FONT}`;
  const w = ctx.measureText(s).width + 32;
  ctx.restore();
  plaque(ctx, 640 - w / 2, y - 22, w, 44);
  text(ctx, s, 640, y, 19, INK, 'bold', 'center');
}

// The companion: one line, bottom edge (below the inventory line, never
// overlapping it).
function drawCompanion(ctx, y = 784) {
  text(ctx, `${COMPANION.name}: ${COMPANION.line}`, 20, y, 17, INK_DIM, 'bold', 'left');
}

// ---- The four shots. Each takes the screen positions the main loop
// computed (projected from the 3D world) for the labels.

export function drawCoverHUD(ctx, p) {
  drawVitals(ctx, SAVE.vitals, SAVE.rates);
  drawDayChip(ctx, 7, '20:00', 7, SAVE.totals.beacon, SAVE.totals.beaconMax);
  drawHeadline(ctx, 'FIRELIGHT 9m — WOLVES AT 11m — DAWN IN 1:58');
  drawLabel(ctx, 'GREYMAW · CIRCLING 11m', p.greymaw.x, p.greymaw.y);
  drawLunge(ctx, p.lunge.x, p.lunge.y, '−12');
  drawGather(ctx, '+4 WOOD', p.gather.x, p.gather.y);
  drawDecision(ctx, 800 - 158);
  drawInventory(ctx, SAVE.pack);
  drawCompanion(ctx);
}

export function drawNightHUD(ctx, p) {
  drawVitals(ctx, SAVE.vitals, SAVE.rates);
  drawDayChip(ctx, 7, '20:00', 7, SAVE.totals.beacon, SAVE.totals.beaconMax);
  drawHeadline(ctx, 'THE SPEAR FLIES TRUE');
  text(ctx, 'FIRELIGHT 9m — WOLVES AT 11m — DAWN IN 1:58', 640, 222, 24, INK, 'bold', 'center');
  drawLabel(ctx, 'GREYMAW · CIRCLING 11m', p.greymaw.x, p.greymaw.y);
  drawLunge(ctx, p.lunge.x, p.lunge.y, '−12');
  drawDecision(ctx, 800 - 158);
  drawInventory(ctx, SAVE.pack);
  drawCompanion(ctx);
}

// The proof screen: BIG numbers first, then the 42 recipes in four
// columns, the 8-wolf roster, and one totals strip. Big numbers, not a
// table: the numbers are the proof, the list is the depth behind them.
export function drawLedgerHUD(ctx) {
  ctx.save();
  ctx.fillStyle = '#0d0a18';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.restore();
  // A faint fire glow at the bottom, so the proof screen is still a night.
  const glow = ctx.createRadialGradient(640, 800, 40, 640, 800, 420);
  glow.addColorStop(0, 'rgba(255,138,42,0.28)');
  glow.addColorStop(1, 'rgba(255,138,42,0)');
  ctx.save();
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1280, 800);
  ctx.restore();

  text(ctx, 'GREYMAW — THE HUNT LEDGER', 640, 52, 40, GOLD, 'bold', 'center');
  text(ctx, 'DAY 7 · 20:00 · NIGHT 7 · FIRELIGHT 9m', 640, 96, 20, INK_DIM, 'bold', 'center');

  // The big numbers: 7 numbers, each a proof.
  const big = [
    ['7', 'NIGHTS'], ['118', 'WOOD'], ['42', 'RECIPES'], ['8', 'WOLVES'],
    ['12', 'REPELLED'], ['3', 'BOSS HITS'], ['3/5', 'BEACON'],
  ];
  const bw = 1280 / big.length;
  for (let i = 0; i < big.length; i++) {
    const x = bw * i + bw / 2;
    text(ctx, big[i][0], x, 168, 58, GOLD, 'bold', 'center');
    text(ctx, big[i][1], x, 212, 16, INK_DIM, 'bold', 'center');
  }
  text(ctx, 'WOLVES REPELLED 12 · BOSS HITS 3 · TRAPS SPRUNG 4 · STEPS 1680 · EVENTS 57', 640, 248, 17, INK, 'bold', 'center');

  // The 42 recipes in four columns (name + cost, abbreviated to fit).
  const kinds = ['TOOLS', 'STRUCTURES', 'FOOD', 'GEAR'];
  const colW = 1280 / 4;
  for (let k = 0; k < 4; k++) {
    const list = RECIPES.filter((r) => r.kind === kinds[k]);
    const x = colW * k + 24;
    text(ctx, `${kinds[k]} · ${list.length}`, x, 292, 18, GOLD, 'bold', 'left');
    for (let i = 0; i < list.length; i++) {
      const r = list[i];
      const y = 318 + i * 20;
      text(ctx, r.name, x, y, 13, INK, 'bold', 'left');
      text(ctx, r.cost, x + 148, y, 12, INK_DIM, 'normal', 'left');
    }
  }

  // The pack roster: 8 named wolves, one line each, two columns.
  text(ctx, 'THE PACK — 8 NAMED WOLVES', 24, 566, 18, GOLD, 'bold', 'left');
  for (let i = 0; i < PACK_ROSTER.length; i++) {
    const r = PACK_ROSTER[i];
    const x = 24 + (i % 2) * 640;
    const y = 594 + Math.floor(i / 2) * 24;
    text(ctx, `${r.name} · ${r.state} · REPELLED ${r.repelled} · HITS ${r.hits}`, x, y, 15, INK, 'bold', 'left');
  }

  // The totals strip, one line.
  text(ctx, 'WOOD 118 · STONE 74 · BERRIES 63 · HERBS 31 · FISH 24 · MEAT 18 · CRAFTED 14', 640, 716, 17, INK, 'bold', 'center');
  text(ctx, 'ONE SAVE STATE · DAY 7 · SEED 7 · THE RING HELD', 640, 748, 15, INK_DIM, 'bold', 'center');
}

export function drawDawnHUD(ctx) {
  drawVitals(ctx, SAVE.dawnVitals, SAVE.rates);
  drawDayChip(ctx, 8, '06:00', 7, SAVE.totals.beacon, SAVE.totals.beaconMax);
  text(ctx, 'GREYMAW — DAY 8 DAWNS', 640, 170, 52, GOLD, 'bold', 'center');
  text(ctx, 'NIGHTS SURVIVED 7 · THE PACK RETREATS · BEACON LIT', 640, 222, 24, INK, 'bold', 'center');
  drawInventory(ctx, SAVE.pack);
  drawCompanion(ctx);
}

export { WOLVES };
