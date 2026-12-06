// Dawn sky over Sable: a ringed giant filling the frame, a low sun, thin
// stars fading at the top — the place must read as a place in one glance.

import { VIEW_H, VIEW_W } from './config.js';

export function drawSky(ctx, state) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, '#7d86a8');
  grad.addColorStop(0.28, '#d9a06b');
  grad.addColorStop(0.52, '#f7c08a');
  grad.addColorStop(0.72, '#f3d9ae');
  grad.addColorStop(1, '#e8b98a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  drawStars(ctx, state);
  drawRingedPlanet(ctx, state);
  drawLowSun(ctx, state);
}

function drawStars(ctx, state) {
  ctx.save();
  for (const star of state.world.stars) {
    const twinkle = 0.35 + 0.3 * Math.sin(state.time * 1.4 + star.tw);
    ctx.globalAlpha = twinkle * (1 - star.y * 2.2);
    ctx.fillStyle = '#fff7e0';
    ctx.beginPath();
    ctx.arc(star.x * VIEW_W, 96 + star.y * 260, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// The ringed giant: banded disc, terminator shading, tilted rings front and back.
function drawRingedPlanet(ctx, state) {
  const cx = 430 - state.camX * 0.012;
  const cy = 252;
  const r = 208;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.30);

  // Back half of the rings, behind the disc.
  ctx.strokeStyle = 'rgba(253,246,227,0.75)';
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.62, r * 0.34, 0, Math.PI * 1.02, Math.PI * 1.98);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(242,176,78,0.55)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.86, r * 0.40, 0, Math.PI * 1.05, Math.PI * 1.95);
  ctx.stroke();
  ctx.restore();

  // Banded disc.
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  const bands = ['#e8a56b', '#f2c184', '#d98d54', '#f7d3a1', '#e0a06a', '#c97e47', '#f2c184'];
  const bandH = (r * 2) / bands.length;
  bands.forEach((color, i) => {
    ctx.fillStyle = color;
    ctx.fillRect(cx - r, cy - r + i * bandH, r * 2, bandH + 1);
  });
  // Storm oval and terminator shade on the night side.
  ctx.fillStyle = 'rgba(201,111,63,0.8)';
  ctx.beginPath();
  ctx.ellipse(cx + 62, cy + 44, 44, 20, -0.1, 0, Math.PI * 2);
  ctx.fill();
  const shade = ctx.createLinearGradient(cx - r, 0, cx + r, 0);
  shade.addColorStop(0, 'rgba(38,48,58,0)');
  shade.addColorStop(0.72, 'rgba(38,48,58,0.05)');
  shade.addColorStop(1, 'rgba(38,48,58,0.42)');
  ctx.fillStyle = shade;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  ctx.restore();

  // Front half of the rings crossing the disc.
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.30);
  ctx.strokeStyle = 'rgba(253,246,227,0.95)';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.62, r * 0.34, 0, Math.PI * 0.02, Math.PI * 0.98);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(242,176,78,0.8)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.86, r * 0.40, 0, Math.PI * 0.05, Math.PI * 0.95);
  ctx.stroke();
  ctx.restore();
}

function drawLowSun(ctx, state) {
  const sx = 1095;
  const sy = 318;
  const glow = ctx.createRadialGradient(sx, sy, 8, sx, sy, 190);
  glow.addColorStop(0, 'rgba(255,244,200,0.95)');
  glow.addColorStop(0.25, 'rgba(255,224,150,0.55)');
  glow.addColorStop(1, 'rgba(255,224,150,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sx - 200, sy - 200, 400, 400);
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(sx, sy, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(sx, sy, 34, 0, Math.PI * 2);
  ctx.fill();
}
