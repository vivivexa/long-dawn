// Site silhouettes: each destination is a physical landmark anchored in
// the terrain — lander, erupting geyser, glowing cave, broken wreck,
// beacon tower and crystal vent — with a label chip riding above it.

import { VIEW_W, COLORS } from './config.js';
import { groundYAt } from './world.js';
import { worldToScreenX, worldToScreenY } from './render-terrain.js';
import { routeCost } from './route.js';
import { siteBlocker } from './collect.js';

export function drawSites(ctx, state) {
  for (const site of state.world.sites) {
    const sx = worldToScreenX(state, site.x);
    if (sx < -240 || sx > VIEW_W + 240) continue;
    const sy = worldToScreenY(state, groundYAt(state.world, site.x));
    if (!site.revealed) { drawUnknownMark(ctx, state, site, sx, sy); continue; }
    drawSiteShadow(ctx, sx, sy);
    if (site.kind === 'lander') drawLander(ctx, state, sx, sy);
    else if (site.kind === 'geyser') drawGeyser(ctx, state, sx, sy);
    else if (site.kind === 'cave') drawCave(ctx, state, sx, sy);
    else if (site.kind === 'wreck') drawWreck(ctx, state, sx, sy);
    else if (site.kind === 'beacon') drawBeacon(ctx, state, sx, sy);
    else if (site.kind === 'farvent') drawFarVent(ctx, state, sx, sy);
    if (site.burst > 0) drawBurstRing(ctx, site, sx, sy);
  }
}

function drawSiteShadow(ctx, sx, sy) {
  ctx.save();
  ctx.fillStyle = 'rgba(70,42,22,0.4)';
  ctx.beginPath();
  ctx.ellipse(sx + 8, sy + 5, 86, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawUnknownMark(ctx, state, site, sx, sy) {
  if (site.id === 'farvent') return; // Far Vent does not exist until the beacon speaks
  ctx.save();
  ctx.globalAlpha = 0.75;
  ctx.fillStyle = COLORS.panel;
  ctx.beginPath();
  ctx.arc(sx, sy - 34, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = COLORS.cream;
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('?', sx, sy - 27);
  ctx.restore();
}

function drawLander(ctx, state, sx, sy) {
  ctx.save();
  ctx.translate(sx, sy);
  // Legs and footpads.
  ctx.strokeStyle = '#4a4238';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-38, -34); ctx.lineTo(-58, 0);
  ctx.moveTo(38, -34); ctx.lineTo(58, 0);
  ctx.moveTo(-10, -30); ctx.lineTo(-16, 0);
  ctx.moveTo(14, -30); ctx.lineTo(20, 0);
  ctx.stroke();
  ctx.fillStyle = '#4a4238';
  ctx.fillRect(-70, -4, 26, 6); ctx.fillRect(46, -4, 26, 6);
  // Hull with gold foil and a window.
  ctx.fillStyle = '#e8e2d2';
  ctx.beginPath(); ctx.roundRect(-52, -86, 104, 54, 8); ctx.fill();
  ctx.fillStyle = COLORS.gold;
  ctx.fillRect(-52, -58, 104, 14);
  ctx.fillStyle = '#31556e';
  ctx.beginPath(); ctx.roundRect(-16, -78, 32, 20, 4); ctx.fill();
  // Solar wing tilted to the dawn.
  ctx.save();
  ctx.translate(-96, -78); ctx.rotate(-0.22);
  ctx.fillStyle = '#2d5f8a';
  ctx.fillRect(-46, -16, 92, 32);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.5;
  for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * 13, -16); ctx.lineTo(i * 13, 16); ctx.stroke(); }
  ctx.restore();
  ctx.strokeStyle = '#4a4238'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-50, -70); ctx.lineTo(-84, -74); ctx.stroke();
  // Dish and blinking mast light.
  ctx.strokeStyle = '#4a4238'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(30, -86); ctx.lineTo(30, -118); ctx.stroke();
  ctx.fillStyle = '#e8e2d2';
  ctx.beginPath(); ctx.ellipse(44, -120, 20, 9, -0.6, 0, Math.PI * 2); ctx.fill();
  const blink = Math.sin(state.time * 3.2) > 0 ? 1 : 0.25;
  ctx.globalAlpha = blink;
  ctx.fillStyle = '#ff5d4d';
  ctx.beginPath(); ctx.arc(30, -124, 5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawGeyser(ctx, state, sx, sy) {
  ctx.save();
  ctx.translate(sx, sy);
  // Mineral mound and pool.
  ctx.fillStyle = '#b98a5e';
  ctx.beginPath();
  ctx.moveTo(-72, 0); ctx.quadraticCurveTo(-30, -34, 0, -30); ctx.quadraticCurveTo(34, -34, 72, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,238,196,0.6)';
  ctx.beginPath(); ctx.ellipse(-16, -26, 34, 6, -0.08, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#9fd8d2';
  ctx.beginPath(); ctx.ellipse(46, -3, 40, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath(); ctx.ellipse(40, -5, 18, 3.5, 0, 0, Math.PI * 2); ctx.fill();
  // Erupting jet with a pulsing throat, wide enough to read at thumbnail size.
  const surge = 0.82 + 0.18 * Math.sin(state.time * 2.6);
  const jet = ctx.createLinearGradient(0, -210 * surge, 0, -24);
  jet.addColorStop(0, 'rgba(244,251,255,0.15)');
  jet.addColorStop(0.35, 'rgba(244,251,255,0.9)');
  jet.addColorStop(1, 'rgba(244,251,255,1)');
  ctx.fillStyle = jet;
  ctx.beginPath();
  ctx.moveTo(-14, -26);
  ctx.quadraticCurveTo(-24, -130 * surge, -7, -204 * surge);
  ctx.quadraticCurveTo(1, -214 * surge, 10, -202 * surge);
  ctx.quadraticCurveTo(22, -120 * surge, 14, -26);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.beginPath(); ctx.ellipse(0, -30, 17, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawCave(ctx, state, sx, sy) {
  ctx.save();
  ctx.translate(sx, sy);
  // Rock outcrop with a dark mouth.
  ctx.fillStyle = '#6e5138';
  ctx.beginPath();
  ctx.moveTo(-96, 0); ctx.lineTo(-84, -74); ctx.lineTo(-40, -118); ctx.lineTo(28, -126); ctx.lineTo(78, -88); ctx.lineTo(96, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,238,196,0.35)';
  ctx.beginPath();
  ctx.moveTo(-40, -118); ctx.lineTo(28, -126); ctx.lineTo(52, -96); ctx.lineTo(-16, -88); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#141a20';
  ctx.beginPath(); ctx.ellipse(2, -42, 44, 46, 0, Math.PI, 0); ctx.lineTo(46, 0); ctx.lineTo(-42, 0); ctx.closePath(); ctx.fill();
  // Glowing crystals inside and spilling out.
  drawCrystal(ctx, -18, -6, 13, 34, -0.2);
  drawCrystal(ctx, 4, -4, 16, 46, 0.08);
  drawCrystal(ctx, 24, -6, 11, 28, 0.3);
  drawCrystal(ctx, -58, -2, 9, 20, -0.35);
  drawCrystal(ctx, 62, -2, 10, 24, 0.35);
  const glow = ctx.createRadialGradient(2, -30, 4, 2, -30, 90);
  glow.addColorStop(0, 'rgba(87,230,217,0.4)');
  glow.addColorStop(1, 'rgba(87,230,217,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(-90, -120, 180, 120);
  ctx.restore();
}

function drawCrystal(ctx, x, y, w, h, tilt) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(tilt);
  ctx.fillStyle = '#57e6d9';
  ctx.beginPath();
  ctx.moveTo(-w / 2, 0); ctx.lineTo(-w * 0.3, -h * 0.7); ctx.lineTo(0, -h); ctx.lineTo(w * 0.3, -h * 0.7); ctx.lineTo(w / 2, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.beginPath();
  ctx.moveTo(0, -h); ctx.lineTo(w * 0.3, -h * 0.7); ctx.lineTo(w * 0.12, 0); ctx.lineTo(-w * 0.05, -h * 0.4); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawWreck(ctx, state, sx, sy) {
  ctx.save();
  ctx.translate(sx, sy);
  // Scorch and debris field.
  ctx.fillStyle = 'rgba(40,30,24,0.5)';
  ctx.beginPath(); ctx.ellipse(0, 2, 92, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a7264';
  ctx.beginPath(); ctx.moveTo(-86, 0); ctx.lineTo(-70, -12); ctx.lineTo(-56, 0); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(64, 0); ctx.lineTo(78, -14); ctx.lineTo(92, 0); ctx.closePath(); ctx.fill();
  // Broken hull, nose buried, tail snapped up.
  ctx.save();
  ctx.rotate(-0.24);
  ctx.fillStyle = '#cfc8b4';
  ctx.beginPath();
  ctx.moveTo(-84, -8); ctx.lineTo(-70, -44); ctx.lineTo(8, -52); ctx.lineTo(30, -34); ctx.lineTo(18, -20); ctx.lineTo(34, -8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a7a5c';
  ctx.fillRect(-70, -44, 78, 10);
  ctx.fillStyle = '#31556e';
  ctx.beginPath(); ctx.roundRect(-44, -40, 26, 15, 3); ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.translate(46, -26); ctx.rotate(0.5);
  ctx.fillStyle = '#b8ae96';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(46, -12); ctx.lineTo(52, 6); ctx.lineTo(6, 12); ctx.closePath(); ctx.fill();
  ctx.restore();
  // Bent antenna with a dying blink.
  ctx.strokeStyle = '#4a4238'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-30, -52); ctx.quadraticCurveTo(-18, -88, 4, -96); ctx.stroke();
  const blink = Math.sin(state.time * 1.7) > 0.55 ? 1 : 0.15;
  ctx.globalAlpha = blink;
  ctx.fillStyle = '#ffb04e';
  ctx.beginPath(); ctx.arc(6, -97, 5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawBeacon(ctx, state, sx, sy) {
  ctx.save();
  ctx.translate(sx, sy);
  // Light beam first so the tower stands inside it.
  const beam = ctx.createLinearGradient(0, -300, 0, -140);
  beam.addColorStop(0, 'rgba(255,244,200,0)');
  beam.addColorStop(1, 'rgba(255,244,200,0.4)');
  ctx.fillStyle = beam;
  ctx.beginPath(); ctx.moveTo(-7, -148); ctx.lineTo(7, -148); ctx.lineTo(30, -300); ctx.lineTo(-30, -300); ctx.closePath(); ctx.fill();
  // Lattice tower.
  ctx.strokeStyle = '#4a4238'; ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-34, 0); ctx.lineTo(-9, -148);
  ctx.moveTo(34, 0); ctx.lineTo(9, -148);
  ctx.stroke();
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    const y0 = -18 - i * 32;
    const spread = 30 - i * 5.5;
    ctx.beginPath(); ctx.moveTo(-spread, y0); ctx.lineTo(spread, y0 - 26); ctx.moveTo(spread, y0); ctx.lineTo(-spread, y0 - 26); ctx.stroke();
  }
  ctx.fillStyle = '#e8e2d2';
  ctx.beginPath(); ctx.roundRect(-20, -166, 40, 20, 4); ctx.fill();
  const pulse = 0.6 + 0.4 * Math.sin(state.time * 4);
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(0, -156, 8 * pulse + 3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawFarVent(ctx, state, sx, sy) {
  ctx.save();
  ctx.translate(sx, sy);
  ctx.fillStyle = '#b98a5e';
  ctx.beginPath();
  ctx.moveTo(-80, 0); ctx.quadraticCurveTo(-36, -30, -8, -26); ctx.quadraticCurveTo(30, -30, 80, 0); ctx.closePath(); ctx.fill();
  drawCrystal(ctx, -34, -4, 22, 84, -0.16);
  drawCrystal(ctx, 2, -4, 28, 116, 0.04);
  drawCrystal(ctx, 38, -4, 20, 70, 0.22);
  drawCrystal(ctx, 66, -2, 12, 34, 0.4);
  const glow = ctx.createRadialGradient(2, -50, 6, 2, -50, 130);
  glow.addColorStop(0, 'rgba(87,230,217,0.45)');
  glow.addColorStop(1, 'rgba(87,230,217,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(-130, -180, 260, 180);
  ctx.restore();
}

function drawBurstRing(ctx, site, sx, sy) {
  ctx.save();
  const r = (1 - site.burst) * 130 + 24;
  // Two rings, thick enough that the discovery visibly lands: a bright
  // outer shockwave and a tighter echo inside it.
  ctx.globalAlpha = site.burst * 0.95;
  ctx.strokeStyle = COLORS.cyan;
  ctx.lineWidth = 6.5;
  ctx.beginPath(); ctx.ellipse(sx, sy - 30, r, r * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.globalAlpha = site.burst * 0.7;
  ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.ellipse(sx, sy - 30, r * 0.6, r * 0.6 * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

// The discovery floater: what the site just gave you, riding beside the
// landmark (never over its label) while the burst is still in the air.
const FLOATER_TEXT = { geyser: '+WATER', cave: '+2 CORES', wreck: '+SAIL PART', beacon: '+SIGNAL', farvent: '+3 CORES' };

export function burstFloaterRect(state, site) {
  if (site.burst <= 0.15 || !FLOATER_TEXT[site.id]) return null;
  const sx = worldToScreenX(state, site.x);
  const sy = worldToScreenY(state, groundYAt(state.world, site.x));
  const rise = (1 - site.burst) * 20;
  const cx = sx + 92;
  const cy = sy - 112 - rise * 0.5;
  const w = site.id === 'wreck' ? 150 : 118;
  const h = 32;
  return { x: cx - w / 2, y: cy - h / 2, w, h, cx, cy, text: FLOATER_TEXT[site.id] };
}

// Drawn after the particles (see render.js) so burst sparks never
// paint over the floater's text.
export function drawBurstFloaters(ctx, state) {
  for (const site of state.world.sites) drawBurstFloater(ctx, state, site);
}

function drawBurstFloater(ctx, state, site) {
  const rect = burstFloaterRect(state, site);
  if (!rect) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, site.burst * 1.8);
  ctx.fillStyle = 'rgba(18,58,54,0.94)';
  ctx.strokeStyle = COLORS.cyan;
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 9); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#d9fff8';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(rect.text, rect.cx, rect.cy + 6);
  ctx.restore();
}

// Label chips ride above each landmark: name, then the decision data.
export function drawSiteLabels(ctx, state) {
  for (const site of state.world.sites) {
    if (!site.revealed) continue;
    const sx = worldToScreenX(state, site.x);
    if (sx < -40 || sx > VIEW_W + 40) continue; // landmark off-screen: no orphan label
    const sy = worldToScreenY(state, groundYAt(state.world, site.x));
    const popScale = 1 + site.pop * 0.25;
    const labelY = sy - (site.kind === 'beacon' ? 206 : site.kind === 'farvent' ? 196 : site.kind === 'geyser' ? 238 : 168);
    const blocker = siteBlocker(state, site);
    let sub;
    if (site.sampled) sub = site.id === 'lander' ? 'charted · refit here' : '✓ SAMPLED';
    else if (blocker) sub = blocker.includes('WATER') || blocker.includes('water') ? 'needs geyser water' : 'needs solar sail';
    else {
      const cost = routeCost(state, state.rover.x, site.x);
      sub = site.note.split('·')[0].trim() + ' · ' + cost.charge + ' CHARGE';
    }
    ctx.font = 'bold 16px system-ui, sans-serif';
    const nameW = ctx.measureText(site.name).width;
    ctx.font = '12.5px system-ui, sans-serif';
    const subW = ctx.measureText(sub).width;
    const w = Math.max(nameW, subW) + 26;
    // Keep the whole chip on screen even when its landmark hugs an edge.
    const labelCx = Math.max(w / 2 + 8, Math.min(VIEW_W - w / 2 - 8, sx));
    ctx.save();
    ctx.translate(labelCx, labelY);
    ctx.scale(popScale, popScale);
    const isTarget = state.target === site.id;
    ctx.fillStyle = COLORS.panel;
    ctx.strokeStyle = isTarget ? COLORS.gold : 'rgba(253,246,227,0.35)';
    ctx.lineWidth = isTarget ? 2.5 : 1.2;
    ctx.beginPath(); ctx.roundRect(-w / 2, -24, w, 46, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = site.sampled ? COLORS.sage : COLORS.cream;
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(site.name, 0, -5);
    ctx.fillStyle = site.sampled ? '#bfe3c6' : '#f7c08a';
    ctx.font = '12.5px system-ui, sans-serif';
    ctx.fillText(sub, 0, 14);
    ctx.strokeStyle = 'rgba(38,48,58,0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 22); ctx.lineTo(sx - labelCx, 38); ctx.stroke();
    ctx.restore();
  }
}
