// The rover, drawn big enough to know at a glance: four spoked wheels on
// bouncing suspension, a mast camera, headlight beam, sample arm and the
// Tern solar sail once it is fitted.

import { COLORS, SAMPLE_SECONDS } from './config.js';
import { groundYAt, nearestSite } from './world.js';
import { worldToScreenX, worldToScreenY } from './render-terrain.js';

export function drawRover(ctx, state) {
  const rover = state.rover;
  const sx = worldToScreenX(state, rover.x);
  const groundSy = worldToScreenY(state, groundYAt(state.world, rover.x));
  const bounce = rover.bounce;
  ctx.save();
  ctx.translate(sx, groundSy);

  // Headlight beam into the dawn gloom ahead.
  const beamGrad = ctx.createLinearGradient(rover.facing * 90, -70, rover.facing * 300, -30);
  beamGrad.addColorStop(0, 'rgba(255,244,200,0.4)');
  beamGrad.addColorStop(1, 'rgba(255,244,200,0)');
  ctx.fillStyle = beamGrad;
  ctx.beginPath();
  ctx.moveTo(rover.facing * 96, -78);
  ctx.lineTo(rover.facing * 310, -96);
  ctx.lineTo(rover.facing * 310, -8);
  ctx.lineTo(rover.facing * 96, -52);
  ctx.closePath(); ctx.fill();

  // Ground shadow.
  ctx.fillStyle = 'rgba(70,42,22,0.45)';
  ctx.beginPath(); ctx.ellipse(4, 6, 118, 12, 0, 0, Math.PI * 2); ctx.fill();

  drawWheelSpray(ctx, state, bounce);
  drawWheel(ctx, state, -84, bounce * 0.5);
  drawWheel(ctx, state, -28, bounce);
  drawWheel(ctx, state, 30, bounce * 0.8);
  drawWheel(ctx, state, 86, bounce * 0.4);

  // Suspension arms.
  ctx.strokeStyle = '#4a4238';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-84, -26 + bounce * 0.5); ctx.lineTo(-46, -58 + bounce);
  ctx.moveTo(-28, -26 + bounce); ctx.lineTo(-12, -58 + bounce);
  ctx.moveTo(30, -26 + bounce * 0.8); ctx.lineTo(16, -58 + bounce);
  ctx.moveTo(86, -26 + bounce * 0.4); ctx.lineTo(52, -58 + bounce);
  ctx.stroke();

  ctx.translate(0, bounce);
  // Chassis: cream body, rust stripe, equipment boxes.
  ctx.fillStyle = '#fdf6e3';
  ctx.beginPath(); ctx.roundRect(-108, -112, 216, 56, 10); ctx.fill();
  ctx.fillStyle = COLORS.rust;
  ctx.fillRect(-108, -112, 216, 16);
  ctx.strokeStyle = 'rgba(38,48,58,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(-108, -112, 216, 56, 10); ctx.stroke();
  ctx.fillStyle = '#31556e';
  ctx.beginPath(); ctx.roundRect(46, -92, 46, 26, 4); ctx.fill();
  ctx.fillStyle = '#9fd8d2';
  ctx.fillRect(52, -88, 34, 8);
  ctx.fillStyle = '#e8e2d2';
  ctx.fillRect(-96, -88, 40, 24);
  ctx.fillStyle = COLORS.gold;
  ctx.fillRect(-96, -88, 40, 7);
  // Sample containers fill as discoveries land.
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i < state.samples ? COLORS.cyan : 'rgba(38,48,58,0.18)';
    ctx.beginPath(); ctx.arc(-78 + i * 17, -68, 6, 0, Math.PI * 2); ctx.fill();
  }

  // Mast camera head.
  ctx.strokeStyle = '#4a4238'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-58, -112); ctx.lineTo(-58, -140); ctx.stroke();
  ctx.fillStyle = '#26303a';
  ctx.beginPath(); ctx.roundRect(-76, -158, 38, 20, 4); ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.arc(-57, -148, 6, 0, Math.PI * 2); ctx.fill();
  // Mast beacon: a blinking light with a glow, alive in every frame.
  ctx.strokeStyle = '#4a4238'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-58, -158); ctx.lineTo(-58, -172); ctx.stroke();
  const pulse = 0.7 + 0.3 * Math.sin(state.time * 4.2);
  const glow = ctx.createRadialGradient(-58, -176, 1, -58, -176, 19);
  glow.addColorStop(0, 'rgba(255,236,170,' + (0.6 * pulse).toFixed(3) + ')');
  glow.addColorStop(1, 'rgba(255,236,170,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(-58, -176, 19, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2b04e';
  ctx.beginPath(); ctx.arc(-58, -176, 6.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff7d6';
  ctx.beginPath(); ctx.arc(-58, -176, 3.4, 0, Math.PI * 2); ctx.fill();

  // Solar panel; the Tern sail unfolds gold and wide once fitted.
  if (state.flags.sail) {
    ctx.save();
    ctx.translate(28, -118); ctx.rotate(-0.14);
    ctx.fillStyle = '#f2b04e';
    ctx.fillRect(-78, -34, 156, 34);
    ctx.strokeStyle = 'rgba(122,74,40,0.6)'; ctx.lineWidth = 2;
    for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * 22, -34); ctx.lineTo(i * 22, 0); ctx.stroke(); }
    ctx.restore();
  } else {
    ctx.save();
    ctx.translate(-16, -116); ctx.rotate(-0.1);
    ctx.fillStyle = '#2d5f8a';
    ctx.fillRect(-52, -22, 104, 22);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.5;
    for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * 15, -22); ctx.lineTo(i * 15, 0); ctx.stroke(); }
    ctx.restore();
  }

  // Sample arm reaches out while sampling, with a progress arc.
  if (rover.sampling) {
    const site = nearestSite(state.world, rover.x, 200);
    const dir = site && site.x >= rover.x ? 1 : -1;
    ctx.strokeStyle = '#4a4238'; ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(dir * 92, -70);
    ctx.quadraticCurveTo(dir * 140, -52, dir * 158, -18);
    ctx.stroke();
    ctx.fillStyle = COLORS.cyan;
    ctx.beginPath(); ctx.arc(dir * 158, -14, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = COLORS.cyan; ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, -86, 30, -Math.PI / 2, -Math.PI / 2 + (rover.sampleT / SAMPLE_SECONDS) * Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

// Wheel spray: regolith arcs flung backward off the trailing wheels
// while driving — thrust you can see in a frozen frame.
function drawWheelSpray(ctx, state, bounce) {
  const rover = state.rover;
  if (Math.abs(rover.vx) < 45) return;
  const dir = -rover.facing;
  const wheels = rover.facing > 0 ? [-84, -28] : [86, 30];
  ctx.save();
  for (const wx of wheels) {
    ctx.strokeStyle = 'rgba(201,148,90,0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(wx + dir * 16, -12 + bounce);
    ctx.quadraticCurveTo(wx + dir * 62, -44 + bounce, wx + dir * 104, -6 + bounce);
    ctx.stroke();
    for (let i = 0; i < 10; i++) {
      const t = (i + (Math.sin(rover.wheelSpin * 2 + i * 1.7) * 0.5 + 0.5) * 0.6) / 10;
      const px = wx + dir * (16 + t * 92);
      const py = -10 + bounce - Math.sin(t * Math.PI) * 36 + t * 8;
      ctx.globalAlpha = 0.9 - t * 0.45;
      ctx.fillStyle = i % 3 === 0 ? '#f4e3bc' : '#dfae72';
      ctx.beginPath(); ctx.arc(px, py, 4.2 - t * 1.6, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

function drawWheel(ctx, state, offsetX, bounce) {
  ctx.save();
  ctx.translate(offsetX, -26 + bounce);
  ctx.fillStyle = '#26303a';
  ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3d4a57';
  ctx.beginPath(); ctx.arc(0, 0, 19, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#cfd8de';
  ctx.lineWidth = 3.5;
  for (let i = 0; i < 3; i++) {
    const a = state.rover.wheelSpin + (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * -16, Math.sin(a) * -16);
    ctx.lineTo(Math.cos(a) * 16, Math.sin(a) * 16);
    ctx.stroke();
  }
  ctx.fillStyle = '#f2b04e';
  ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// The scan ring answering: bright expanding ellipses hugging the
// surface, with an echo ping on every site the pulse has reached —
// the ring visibly answers back instead of just expanding.
export function drawScanRing(ctx, state) {
  if (!state.scan.active) return;
  const sx = worldToScreenX(state, state.rover.x);
  const sy = worldToScreenY(state, groundYAt(state.world, state.rover.x)) - 40;
  const r = state.scan.radius * 0.55;
  ctx.save();
  // Soft outer glow so the pulse reads at thumbnail size.
  ctx.globalAlpha = 0.18;
  ctx.strokeStyle = COLORS.cyan;
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.ellipse(sx, sy, r, r * 0.36, 0, 0, Math.PI * 2);
  ctx.stroke();
  for (const [scale, alpha, width] of [[1, 1, 6], [0.78, 0.75, 4], [0.56, 0.5, 3]]) {
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = COLORS.cyan;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.ellipse(sx, sy, r * scale, r * scale * 0.36, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // White-hot core on the leading edge.
  ctx.globalAlpha = 0.9;
  ctx.strokeStyle = '#eafffb';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(sx, sy, r, r * 0.36, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Echo pings: each answered site answers back with bold concentric
  // rings at its base — big enough to read at contact-sheet size,
  // clear of its label above.
  for (const siteId of state.scan.answered) {
    const site = state.world.sites.find((s) => s.id === siteId);
    if (!site) continue;
    const ex = worldToScreenX(state, site.x);
    if (ex < -80 || ex > 1360) continue;
    const ey = worldToScreenY(state, groundYAt(state.world, site.x)) - 26;
    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.strokeStyle = COLORS.cyan;
    ctx.lineWidth = 10;
    ctx.beginPath(); ctx.ellipse(ex, ey, 66, 23, 0, 0, Math.PI * 2); ctx.stroke();
    for (const [r, alpha, width] of [[66, 0.95, 4.5], [46, 0.82, 3.5], [28, 0.68, 2.5]]) {
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = COLORS.cyan;
      ctx.lineWidth = width;
      ctx.beginPath(); ctx.ellipse(ex, ey, r, r * 0.35, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = COLORS.cyan;
    ctx.strokeStyle = 'rgba(24,32,42,0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(ex, ey, 8.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(ex, ey, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}
