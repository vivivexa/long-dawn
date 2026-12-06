// Terrain with real relief: parallax ridge layers, a lit crest, crater
// shading, boulders with shadows, persistent wheel tracks and the moving
// dawn shadow — the ground must never read as a flat empty strip.

import { VIEW_H, VIEW_W, ZOOM, COLORS } from './config.js';
import { groundYAt } from './world.js';
import { shadowFrontX } from './route.js';

export function worldToScreenX(state, x) {
  return (x - state.camX) * ZOOM;
}

export function worldToScreenY(state, y) {
  return (y - state.camY) * ZOOM;
}

export function drawBackRidges(ctx, state) {
  ridgeLayer(ctx, state, 0.22, 468, 34, '#a8b394', 0.8);
  ridgeLayer(ctx, state, 0.45, 500, 44, '#c98d5f', 0.95);
}

function ridgeLayer(ctx, state, parallax, baseY, amp, color, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, VIEW_H);
  for (let sx = 0; sx <= VIEW_W; sx += 16) {
    const wx = state.camX * parallax + sx / ZOOM;
    const y = baseY + Math.sin(wx * 0.004 + parallax * 9) * amp + Math.sin(wx * 0.013) * amp * 0.4;
    ctx.lineTo(sx, y);
  }
  ctx.lineTo(VIEW_W, VIEW_H);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawTerrain(ctx, state) {
  const grad = ctx.createLinearGradient(0, 430, 0, VIEW_H);
  grad.addColorStop(0, '#e9bd8a');
  grad.addColorStop(0.35, '#cf9259');
  grad.addColorStop(0.75, '#a56a3c');
  grad.addColorStop(1, '#7d4f2c');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-4, VIEW_H + 4);
  for (let sx = -4; sx <= VIEW_W + 4; sx += 6) {
    const wx = state.camX + sx / ZOOM;
    ctx.lineTo(sx, worldToScreenY(state, groundYAt(state.world, wx)));
  }
  ctx.lineTo(VIEW_W + 4, VIEW_H + 4);
  ctx.closePath();
  ctx.fill();

  drawSpeckle(ctx, state);
  drawCraters(ctx, state);
  drawTracks(ctx, state);
  drawRocks(ctx, state);
  drawCrestLight(ctx, state);
  drawDawnShadow(ctx, state);
}

// Sunlit crest line so every ridge reads as relief, not a silhouette edge.
function drawCrestLight(ctx, state) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255,238,196,0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let sx = 0; sx <= VIEW_W; sx += 6) {
    const wx = state.camX + sx / ZOOM;
    const y = worldToScreenY(state, groundYAt(state.world, wx)) - 1;
    if (sx === 0) ctx.moveTo(sx, y); else ctx.lineTo(sx, y);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(122,74,40,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let sx = 0; sx <= VIEW_W; sx += 6) {
    const wx = state.camX + sx / ZOOM;
    const y = worldToScreenY(state, groundYAt(state.world, wx)) + 7;
    if (sx === 0) ctx.moveTo(sx, y); else ctx.lineTo(sx, y);
  }
  ctx.stroke();
  ctx.restore();
}

function drawCraters(ctx, state) {
  for (const crater of state.world.craters) {
    const sx = worldToScreenX(state, crater.x);
    if (sx < -260 || sx > VIEW_W + 260) continue;
    const sy = worldToScreenY(state, groundYAt(state.world, crater.x));
    ctx.save();
    ctx.fillStyle = 'rgba(90,52,28,0.35)';
    ctx.beginPath();
    ctx.ellipse(sx, sy + 12, crater.r * ZOOM * 0.9, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,238,196,0.55)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(sx, sy + 8, crater.r * ZOOM * 0.95, 13, 0, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();
    ctx.restore();
  }
}

function drawTracks(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(58,34,16,0.8)';
  for (const track of state.tracks) {
    const sx = worldToScreenX(state, track.x);
    if (sx < -20 || sx > VIEW_W + 20) continue;
    const sy = worldToScreenY(state, track.y);
    ctx.fillRect(sx - 8, sy + 2, 16, 6);
  }
  ctx.restore();
}

// Regolith speckle: deterministic grit across the surface so no stretch
// of ground reads as an empty flat.
function drawSpeckle(ctx, state) {
  ctx.save();
  for (let sx = 0; sx <= VIEW_W; sx += 26) {
    const wx = state.camX + sx / ZOOM;
    const seedish = Math.sin(Math.floor(wx / 26) * 127.1) * 43758.5;
    const frac = seedish - Math.floor(seedish);
    const sy = worldToScreenY(state, groundYAt(state.world, wx)) + 12 + frac * 46;
    ctx.fillStyle = frac > 0.5 ? 'rgba(90,52,28,0.4)' : 'rgba(255,238,196,0.35)';
    ctx.beginPath();
    ctx.ellipse(sx + frac * 14, sy, 3 + frac * 5, 2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawRocks(ctx, state) {
  for (const rock of state.world.rocks) {
    const sx = worldToScreenX(state, rock.x);
    if (sx < -80 || sx > VIEW_W + 80) continue;
    const sy = worldToScreenY(state, groundYAt(state.world, rock.x));
    const w = rock.size * ZOOM * 1.5;
    const h = rock.size * ZOOM;
    ctx.save();
    ctx.fillStyle = 'rgba(70,42,22,0.35)';
    ctx.beginPath();
    ctx.ellipse(sx + 6, sy + 3, w * 0.62, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.translate(sx, sy + 2);
    ctx.rotate(rock.tilt * 0.3);
    ctx.fillStyle = rock.shade > 0.5 ? '#8a6a4e' : '#75563e';
    ctx.beginPath();
    ctx.moveTo(-w / 2, 0);
    ctx.lineTo(-w * 0.28, -h);
    ctx.lineTo(w * 0.18, -h * 1.12);
    ctx.lineTo(w / 2, -h * 0.3);
    ctx.lineTo(w * 0.34, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,238,196,0.5)';
    ctx.beginPath();
    ctx.moveTo(-w * 0.28, -h);
    ctx.lineTo(w * 0.18, -h * 1.12);
    ctx.lineTo(w * 0.3, -h * 0.72);
    ctx.lineTo(-w * 0.1, -h * 0.62);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

// The dawn shadow sweeping in from the far side: inside it, charge drains.
export function drawDawnShadow(ctx, state) {
  const front = shadowFrontX(state);
  const sx = worldToScreenX(state, front);
  if (sx > VIEW_W + 40) return;
  const grad = ctx.createLinearGradient(Math.max(0, sx - 90), 0, VIEW_W, 0);
  grad.addColorStop(0, 'rgba(30,38,64,0)');
  grad.addColorStop(0.35, 'rgba(30,38,64,0.30)');
  grad.addColorStop(1, 'rgba(24,30,56,0.52)');
  ctx.fillStyle = grad;
  ctx.fillRect(Math.max(0, sx - 90), 96, VIEW_W - Math.max(0, sx - 90), VIEW_H - 96);
  // The DAWN SHADOW tag itself is drawn by the HUD layer (see hud.js).
}

export function drawParticles(ctx, state) {
  for (const p of state.particles) {
    const sx = worldToScreenX(state, p.x);
    const sy = worldToScreenY(state, p.y);
    if (sx < -60 || sx > VIEW_W + 60) continue;
    const fade = 1 - p.life / p.maxLife;
    ctx.save();
    if (p.kind === 'dust') {
      // Deep enough to read as drift at thumbnail size, still a trail
      // behind the wheels — never a cloud over the rover.
      ctx.globalAlpha = 0.72 * fade;
      ctx.fillStyle = '#e3b87e';
      ctx.beginPath();
      ctx.arc(sx, sy, p.size * 1.25 * (1.7 - fade * 0.6), 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'plume') {
      ctx.globalAlpha = 0.62 * fade;
      ctx.fillStyle = '#f4fbff';
      ctx.beginPath();
      ctx.arc(sx, sy, p.size * 0.95, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'burst') {
      // Discovery sparks big enough to land: cyan body, white-hot core.
      ctx.globalAlpha = fade;
      ctx.fillStyle = COLORS.cyan;
      ctx.beginPath();
      ctx.arc(sx, sy, p.size * 1.15, 0, Math.PI * 2);
      ctx.fill();
      if (p.size > 6) {
        ctx.globalAlpha = fade * 0.85;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(sx, sy, p.size * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}
