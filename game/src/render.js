// Canvas rendering for Verdant Hollow: beds, crops at every growth stage,
// the gardener with the tool in hand, weather, and little celebration particles.
import { CROPS, SEASONS, WEATHER } from './crops.js';
import { seasonOf } from './state.js';
import { plotStage, plotReady } from './garden.js';

export const CANVAS_W = 760;
export const CANVAS_H = 560;

/* Garden geometry: three beds of eight plots, then the gardener's path. */
const BED_X = 22;
const BED_W = 716;
const BED_H = 104;
const BED_Y = [24, 148, 272];
const PLOT = 80;
const PLOT_GAP = 8;
const PLOT_X0 = BED_X + 10;
const PLOT_Y0 = 12;

/** Pixel rect of a plot index (0..23). */
export function plotRect(index) {
  const bed = Math.floor(index / 8);
  const col = index % 8;
  return {
    x: PLOT_X0 + col * (PLOT + PLOT_GAP),
    y: BED_Y[bed] + PLOT_Y0,
    w: PLOT, h: PLOT,
    cx: PLOT_X0 + col * (PLOT + PLOT_GAP) + PLOT / 2,
    cy: BED_Y[bed] + PLOT_Y0 + PLOT / 2,
  };
}

/** Which plot, if any, sits under a canvas point. */
export function plotAt(x, y) {
  for (let i = 0; i < 24; i++) {
    const r = plotRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
  }
  return -1;
}

/* ---------------- particles ---------------- */
const particles = [];
export function burstWater(x, y) {
  for (let i = 0; i < 14; i++) {
    particles.push({
      kind: 'drop', x: x - 14 + Math.random() * 28, y: y - 30 - Math.random() * 18,
      vx: (Math.random() - 0.5) * 0.4, vy: 1.6 + Math.random() * 1.2, life: 1,
    });
  }
}
export function burstSparkle(x, y) {
  for (let i = 0; i < 10; i++) {
    particles.push({
      kind: 'spark', x, y: y - 10,
      vx: (Math.random() - 0.5) * 1.6, vy: -0.6 - Math.random() * 1.4, life: 1,
    });
  }
}
export function floatText(x, y, text, colour = '#3a5f2c') {
  particles.push({ kind: 'text', x, y, text, colour, vy: -0.7, life: 1 });
}
function stepParticles() {
  for (const p of particles) {
    p.x += p.vx ?? 0; p.y += p.vy ?? 0; p.life -= 0.02;
  }
  for (let i = particles.length - 1; i >= 0; i--) {
    if (particles[i].life <= 0) particles.splice(i, 1);
  }
}
function drawParticles(ctx) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
    if (p.kind === 'drop') {
      ctx.fillStyle = '#4da6ff';
      ctx.beginPath(); ctx.ellipse(p.x, p.y, 2.5, 4.5, 0, 0, Math.PI * 2); ctx.fill();
    } else if (p.kind === 'spark') {
      ctx.fillStyle = '#ffd94d';
      ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, Math.PI * 2); ctx.fill();
    } else if (p.kind === 'text') {
      ctx.fillStyle = p.colour;
      ctx.font = 'bold 15px Trebuchet MS, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(p.text, p.x, p.y);
    }
  }
  ctx.globalAlpha = 1;
}

/* ---------------- plant drawing ---------------- */
function leaf(ctx, x, y, len, angle, colour) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(angle);
  ctx.fillStyle = colour;
  ctx.beginPath(); ctx.ellipse(len / 2, 0, len / 2, len / 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawPlant(ctx, crop, stage, cx, baseY, size) {
  const s = [0.18, 0.38, 0.62, 0.85, 1][stage];
  const h = size * s;
  ctx.save();
  ctx.translate(cx, baseY);
  if (stage === 0) {
    // Just sown: three little seeds in a row on the soil.
    ctx.fillStyle = crop.seedColour;
    for (const dx of [-12, 0, 12]) {
      ctx.beginPath(); ctx.ellipse(dx, -4, 4, 3, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    return;
  }
  // Stem.
  ctx.strokeStyle = crop.stem;
  ctx.lineWidth = Math.max(2, 4 * s);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -h); ctx.stroke();
  if (stage === 1) {
    leaf(ctx, 0, -h * 0.55, 16 * s + 6, -0.7, crop.leaf);
    leaf(ctx, 0, -h * 0.55, 16 * s + 6, Math.PI + 0.7, crop.leaf);
    ctx.restore();
    return;
  }
  // Leaves along the stem.
  leaf(ctx, 0, -h * 0.4, 22 * s + 4, -0.8, crop.leaf);
  leaf(ctx, 0, -h * 0.55, 22 * s + 4, Math.PI + 0.8, crop.leaf);
  leaf(ctx, 0, -h * 0.75, 20 * s + 4, -0.5, crop.leaf);
  if (stage === 2) { ctx.restore(); return; }

  const topY = -h;
  if (crop.fruitShape === 'flower') {
    // Sunpetal: a ring of golden petals around a brown heart.
    ctx.fillStyle = crop.fruit;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * 11, topY + Math.sin(a) * 11, 8, 5, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#8a5a1d';
    ctx.beginPath(); ctx.arc(0, topY, 8, 0, Math.PI * 2); ctx.fill();
  } else if (crop.fruitShape === 'berry') {
    // Starberry: a bush dotted with red berries.
    ctx.fillStyle = crop.fruit;
    for (const [dx, dy] of [[-12, -6], [10, -10], [0, -16], [-6, 4], [12, 2]]) {
      ctx.beginPath(); ctx.arc(dx * s + dx * 0.3, topY + dy, 5.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#fff';
    for (const [dx, dy] of [[-12, -6], [10, -10]]) {
      ctx.beginPath(); ctx.arc(dx * s + dx * 0.3 - 1.5, topY + dy - 1.5, 1.6, 0, Math.PI * 2); ctx.fill();
    }
  } else if (crop.fruitShape === 'melon') {
    // Moonmelon: one big pale melon resting on the soil.
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.ellipse(6, -8, 17, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#7fb892'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(6, -8, 11, 8, 0, 0, Math.PI * 2); ctx.stroke();
  } else if (crop.fruitShape === 'pumpkin') {
    // Glowpumpkin: a big ribbed orange pumpkin with a warm glow.
    ctx.save();
    ctx.shadowColor = '#ffb347'; ctx.shadowBlur = stage === 4 ? 16 : 4;
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.ellipse(0, -12, 20, 16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#d96a00'; ctx.lineWidth = 2;
    for (const dx of [-10, 0, 10]) {
      ctx.beginPath(); ctx.ellipse(dx, -12, 6, 15, 0, -Math.PI / 2.4, Math.PI / 2.4); ctx.stroke();
    }
    ctx.strokeStyle = crop.stem; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, -26); ctx.quadraticCurveTo(4, -32, 8, -30); ctx.stroke();
  } else if (crop.fruitShape === 'root') {
    // Ember Carrot: feathery tops, orange shoulders peeking out of the soil.
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.ellipse(-6, -3, 9, 6, -0.3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(7, -3, 9, 6, 0.3, 0, Math.PI * 2); ctx.fill();
    leaf(ctx, 0, -h * 0.9, 18, -1.1, crop.leaf);
    leaf(ctx, 0, -h * 0.9, 18, Math.PI + 1.1, crop.leaf);
  } else {
    // Dewmint: a fragrant cluster of teal leaves.
    ctx.fillStyle = crop.fruit;
    for (const [dx, dy, r] of [[-10, -8, 7], [9, -12, 7], [0, -18, 8], [-4, -2, 6], [11, -2, 6]]) {
      ctx.beginPath(); ctx.ellipse(dx, topY + dy + h * 0.4, r, r * 0.7, 0.4, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

/* ---------------- gardener and tools ---------------- */
function drawWateringCan(ctx, x, y, scale = 1, tilt = -0.25) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(tilt); ctx.scale(scale, scale);
  // Body.
  ctx.fillStyle = '#3f8f4f';
  ctx.beginPath(); ctx.roundRect(-16, -12, 34, 26, 6); ctx.fill();
  ctx.fillStyle = '#2f7a3f';
  ctx.beginPath(); ctx.roundRect(-16, 8, 34, 6, 3); ctx.fill();
  // Spout.
  ctx.strokeStyle = '#3f8f4f'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(16, -4); ctx.lineTo(34, -16); ctx.stroke();
  ctx.fillStyle = '#7fb892';
  ctx.beginPath(); ctx.arc(36, -17, 5, 0, Math.PI * 2); ctx.fill();
  // Handle.
  ctx.strokeStyle = '#2f6b3a'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-16, -8); ctx.quadraticCurveTo(-30, -8, -28, 6); ctx.stroke();
  ctx.restore();
}

function drawTrowel(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(scale, scale);
  ctx.strokeStyle = '#8a5a2e'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(0, -6); ctx.stroke();
  ctx.fillStyle = '#c8ccd4';
  ctx.beginPath(); ctx.moveTo(-7, -6); ctx.lineTo(7, -6); ctx.lineTo(4, -24); ctx.lineTo(-4, -24); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawBasket(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(scale, scale);
  ctx.fillStyle = '#b07a3e';
  ctx.beginPath(); ctx.moveTo(-18, -6); ctx.lineTo(18, -6); ctx.lineTo(13, 12); ctx.lineTo(-13, 12); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#8a5a2e'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(18, 0); ctx.moveTo(-15, 6); ctx.lineTo(15, 6); ctx.stroke();
  ctx.fillStyle = '#ff4d6d'; ctx.beginPath(); ctx.arc(-8, -9, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd94d'; ctx.beginPath(); ctx.arc(2, -10, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ff8c1a'; ctx.beginPath(); ctx.arc(10, -8, 5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

/** The gardener stands on the path, holding the tool the player picked. */
function drawGardener(ctx, tool, time) {
  const x = 108;
  const groundY = 540;
  const bob = Math.sin(time / 500) * 1.5;
  ctx.save();
  ctx.translate(x, groundY + bob);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.ellipse(0, 2, 34, 7, 0, 0, Math.PI * 2); ctx.fill();
  // Legs and boots.
  ctx.fillStyle = '#5a4632';
  ctx.fillRect(-14, -34, 11, 30); ctx.fillRect(4, -34, 11, 30);
  ctx.fillStyle = '#3a2c1e';
  ctx.beginPath(); ctx.roundRect(-17, -8, 16, 8, 3); ctx.fill();
  ctx.beginPath(); ctx.roundRect(3, -8, 16, 8, 3); ctx.fill();
  // Apron body.
  ctx.fillStyle = '#5d8a48';
  ctx.beginPath(); ctx.roundRect(-20, -78, 40, 48, 10); ctx.fill();
  ctx.fillStyle = '#f3e2b8';
  ctx.beginPath(); ctx.roundRect(-14, -66, 28, 20, 6); ctx.fill();
  // Arms: the right arm reaches out to hold the tool.
  ctx.strokeStyle = '#f0c08a'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-16, -66); ctx.lineTo(-30, -44); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(16, -66); ctx.lineTo(38, -52); ctx.stroke();
  // Head and straw hat.
  ctx.fillStyle = '#f0c08a';
  ctx.beginPath(); ctx.arc(0, -92, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8c85a';
  ctx.beginPath(); ctx.ellipse(0, -100, 26, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -102, 13, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#b23b2e';
  ctx.fillRect(-13, -104, 26, 4);
  // Smile.
  ctx.strokeStyle = '#5a4632'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(0, -90, 5, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  // The tool, held out in the right hand.
  if (tool === 'can') drawWateringCan(ctx, 52, -52, 1.05, -0.3);
  else if (tool === 'trowel') drawTrowel(ctx, 50, -52, 1.1);
  else drawBasket(ctx, 52, -46, 1.05);
  ctx.restore();
}

/* ---------------- main draw ---------------- */
export function drawGarden(ctx, state, ui) {
  const season = seasonOf(state.day);
  const time = ui.time ?? 0;
  stepParticles();

  // Grass with soft mowing stripes, tinted by the season.
  const g = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  g.addColorStop(0, season.sky);
  g.addColorStop(1, '#8fb96a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  for (let i = 0; i < 8; i++) {
    if (i % 2 === 0) ctx.fillRect(i * 95, 0, 95, CANVAS_H);
  }

  // Beds.
  for (let bed = 0; bed < 3; bed++) {
    const y = BED_Y[bed];
    ctx.fillStyle = '#8a6a42';
    ctx.beginPath(); ctx.roundRect(BED_X, y, BED_W, BED_H, 12); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.beginPath(); ctx.roundRect(BED_X, y + BED_H - 10, BED_W, 10, 6); ctx.fill();
  }

  // Plots.
  for (let i = 0; i < 24; i++) {
    const r = plotRect(i);
    const plot = state.plots[i];
    const wet = plot.water > 0.25;
    ctx.fillStyle = wet ? '#5f3d22' : season.soil;
    ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 10); ctx.fill();
    // Furrows.
    ctx.strokeStyle = 'rgba(0,0,0,0.14)'; ctx.lineWidth = 3;
    for (const fy of [r.y + 24, r.y + 44, r.y + 64]) {
      ctx.beginPath(); ctx.moveTo(r.x + 8, fy); ctx.lineTo(r.x + r.w - 8, fy); ctx.stroke();
    }
    if (wet) {
      ctx.fillStyle = 'rgba(77,166,255,0.55)';
      ctx.beginPath(); ctx.ellipse(r.x + r.w - 14, r.y + 14, 4, 6, 0, 0, Math.PI * 2); ctx.fill();
    }
    if (plot.crop) {
      const crop = CROPS[plot.crop];
      const stage = plotStage(plot);
      drawPlant(ctx, crop, stage, r.cx, r.y + r.h - 12, 46);
      if (plotReady(plot)) {
        // Ripe crops glow gold so they are easy to spot.
        const pulse = 0.55 + Math.sin(time / 300 + i) * 0.2;
        ctx.strokeStyle = `rgba(255,217,77,${pulse})`;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.roundRect(r.x + 2, r.y + 2, r.w - 4, r.h - 4, 9); ctx.stroke();
        ctx.fillStyle = '#7a4d12';
        ctx.beginPath(); ctx.roundRect(r.cx - 26, r.y + 4, 52, 16, 8); ctx.fill();
        ctx.fillStyle = '#ffd94d';
        ctx.font = 'bold 12px Trebuchet MS, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('READY', r.cx, r.y + 16);
      } else if (plot.water <= 0.25) {
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.font = 'bold 12px Trebuchet MS, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('💧 dry', r.cx, r.y + 14);
      }
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.font = '12px Trebuchet MS, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('empty bed', r.cx, r.cy + 4);
    }
  }

  // Hovered plot highlight.
  if (ui.hoverPlot >= 0) {
    const r = plotRect(ui.hoverPlot);
    ctx.strokeStyle = '#fff6c9';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(r.x - 2, r.y - 2, r.w + 4, r.h + 4, 11); ctx.stroke();
  }

  // The gardener's path and the gardener with the tool in hand.
  ctx.fillStyle = '#d9c08a';
  ctx.fillRect(0, 396, CANVAS_W, 164);
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  ctx.fillRect(0, 396, CANVAS_W, 5);
  drawGardener(ctx, state.selectedTool, time);

  // Wooden sign: what is in hand, and the season's tip.
  const toolNames = { trowel: 'Trowel', can: 'Watering Can', basket: 'Harvest Basket' };
  ctx.fillStyle = '#8a6a42';
  ctx.beginPath(); ctx.roundRect(430, 428, 300, 104, 10); ctx.fill();
  ctx.fillStyle = '#fdf8e7';
  ctx.beginPath(); ctx.roundRect(438, 436, 284, 88, 8); ctx.fill();
  ctx.fillStyle = '#3a5f2c';
  ctx.font = 'bold 16px Trebuchet MS, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`In hand: ${toolNames[state.selectedTool]}`, 452, 462);
  ctx.font = '13px Trebuchet MS, sans-serif';
  ctx.fillStyle = '#5a6b45';
  const tip = state.selectedTool === 'can'
    ? 'Click a bed to water it. Wet soil grows crops overnight.'
    : state.selectedTool === 'trowel'
      ? 'Pick a seed packet, then click an empty bed to plant.'
      : 'Click a glowing READY crop to pick it into your basket.';
  wrapText(ctx, tip, 452, 484, 268, 17);
  ctx.fillStyle = '#8a5f00';
  ctx.font = 'bold 12px Trebuchet MS, sans-serif';
  ctx.fillText(`${season.icon} ${season.name} · Day ${state.day} · ${WEATHER[state.weather].icon} ${WEATHER[state.weather].label}`, 452, 516);

  // Rain streaks on rainy days.
  if (state.weather === 'rainy') {
    ctx.strokeStyle = 'rgba(120,170,255,0.5)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 40; i++) {
      const rx = (i * 67 + (time / 12) % 760) % 760;
      const ry = (i * 131 + (time / 6) % 560) % 560;
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 6, ry + 14); ctx.stroke();
    }
  }
  // Winter: a few lazy snowflakes.
  if (season.id === 'winter') {
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 26; i++) {
      const sx = (i * 97 + (time / 30) % 760) % 760;
      const sy = (i * 173 + (time / 22) % 560) % 560;
      ctx.beginPath(); ctx.arc(sx, sy, 2.5, 0, Math.PI * 2); ctx.fill();
    }
  }

  // The selected tool follows the mouse over the garden.
  if (ui.mouseInside && ui.mouseX !== undefined) {
    ctx.save();
    ctx.globalAlpha = 0.95;
    if (state.selectedTool === 'can') drawWateringCan(ctx, ui.mouseX + 18, ui.mouseY - 8, 0.8, -0.3);
    else if (state.selectedTool === 'trowel') drawTrowel(ctx, ui.mouseX + 16, ui.mouseY - 6, 0.9);
    else drawBasket(ctx, ui.mouseX + 18, ui.mouseY - 4, 0.8);
    ctx.restore();
  }

  drawParticles(ctx);
}

/** Wrap a short tip onto lines inside a width. */
function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, yy);
      line = word;
      yy += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, yy);
}
