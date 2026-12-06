// Living air on Sable: dust-devil swirls wandering the flats, wind-blown
// embers streaking sideways and geyser spray arcing off the plumes —
// motion a still frame can read, drawn behind the rover and its labels.

import { VIEW_W, COLORS } from './config.js';
import { groundYAt } from './world.js';
import { worldToScreenX, worldToScreenY } from './render-terrain.js';

const DEVIL_BASES = [1450, 2250, 2750, 3750];

// Dust devils: stacked swirling puffs with a spiral wrap, anchored to
// the terrain and wandering slowly so every stretch of ground breathes.
export function drawDustDevils(ctx, state) {
  DEVIL_BASES.forEach((base, i) => {
    const wx = base + Math.sin(state.time * 0.07 + i * 1.7) * 90;
    const sx = worldToScreenX(state, wx);
    if (sx < -90 || sx > VIEW_W + 90) return;
    const sy = worldToScreenY(state, groundYAt(state.world, wx));
    drawDevil(ctx, state, sx, sy, i * 2.3);
  });
}

function drawDevil(ctx, state, sx, sy, phase) {
  const spin = state.time * 2.6 + phase;
  ctx.save();
  // Dust ring kicked up at the base.
  ctx.globalAlpha = 0.62;
  ctx.fillStyle = '#dcb078';
  ctx.beginPath(); ctx.ellipse(sx, sy - 3, 52, 9, 0, 0, Math.PI * 2); ctx.fill();
  // Stacked puffs narrowing as they climb, swaying with the swirl.
  for (let k = 0; k < 8; k++) {
    const f = k / 7;
    const py = sy - 10 - f * 118;
    const px = sx + Math.sin(spin + f * 4.6) * (4 + f * 13);
    const w = 44 * (1 - f * 0.52);
    ctx.globalAlpha = 0.8 - f * 0.34;
    ctx.fillStyle = '#e8c188';
    ctx.beginPath(); ctx.ellipse(px, py, w, 11 - f * 3.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 0.52 - f * 0.2;
    ctx.strokeStyle = '#9a6437';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(px, py, w, 11 - f * 3.5, 0, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
  }
  // Spiral wrap lines so the column reads as spinning, not stacked fog.
  ctx.globalAlpha = 0.74;
  ctx.strokeStyle = '#a5713f';
  ctx.lineWidth = 2.6;
  for (const turn of [0, Math.PI]) {
    ctx.beginPath();
    for (let k = 0; k <= 14; k++) {
      const f = k / 14;
      const px = sx + Math.sin(spin + turn + f * 4.6) * (4 + f * 13) + Math.cos(spin + turn + f * 4.6) * 30 * (1 - f * 0.5);
      const py = sy - 8 - f * 122;
      if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.restore();
}

// Ember streaks and spray droplets (spawned in rover.js, staged in
// shots.js): horizontal wind lines and arcing water, bright enough to
// register at contact-sheet size.
export function drawAmbientParticles(ctx, state) {
  for (const p of state.particles) {
    if (p.kind !== 'ember' && p.kind !== 'spray') continue;
    const sx = worldToScreenX(state, p.x);
    const sy = worldToScreenY(state, p.y);
    if (sx < -70 || sx > VIEW_W + 70) continue;
    const fade = 1 - p.life / p.maxLife;
    ctx.save();
    if (p.kind === 'ember') {
      const len = 24 + p.size * 5;
      ctx.globalAlpha = 0.4 * fade;
      ctx.strokeStyle = 'rgba(24,32,42,0.55)';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(sx - len, sy + 2); ctx.lineTo(sx, sy); ctx.stroke();
      ctx.globalAlpha = 0.95 * fade;
      ctx.strokeStyle = p.seed > 0.5 ? COLORS.gold : COLORS.cyan;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(sx - len, sy + 2); ctx.lineTo(sx, sy); ctx.stroke();
      ctx.globalAlpha = fade;
      ctx.fillStyle = '#fff3c4';
      ctx.beginPath(); ctx.arc(sx, sy, p.size * 0.72, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.globalAlpha = 0.95 * fade;
      ctx.strokeStyle = 'rgba(159,216,210,0.85)';
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(sx - p.vx * 0.09, sy - p.vy * 0.09); ctx.lineTo(sx, sy); ctx.stroke();
      ctx.fillStyle = '#eafcff';
      ctx.beginPath(); ctx.arc(sx, sy, p.size * 0.85, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
}
