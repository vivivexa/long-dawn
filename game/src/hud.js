// The interface that fits the fiction: big resource figures up top, a
// surface-arc chart, the discovery log and the lander refit panel —
// placed so nothing covers a site or the rover. Guidance (objective,
// route, PING and shadow tags) lives in objective-panel.js.

import { VIEW_W, COLORS, WORLD_W } from './config.js';
import { shadowFrontX } from './route.js';
import { UPGRADES, upgradeState, atLander } from './refit-panel.js';
import { recentLog } from './discovery-log.js';
import { drawObjectivePanel, drawScanTag, drawShadowTag } from './objective-panel.js';

// "1 core", never "1 cores" — every count render goes through here.
function coreWord(n) {
  return n === 1 ? 'core' : 'cores';
}

export function panel(ctx, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = COLORS.panel;
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill(); ctx.stroke();
  ctx.restore();
}

export function drawHud(ctx, state) {
  drawTopBand(ctx, state);
  drawTitleChip(ctx, state);
  drawSurfaceArc(ctx, state);
  drawDiscoveryLogPanel(ctx, state);
  if (!state.refitOpen) drawObjectivePanel(ctx, state);
  if (state.refitOpen) drawRefitPanel(ctx, state);
  drawScanTag(ctx, state);
  drawShadowTag(ctx, state);
  drawBanner(ctx, state);
  drawFlash(ctx, state);
}

function statGroup(ctx, x, label, value, barFrac, barColor) {
  ctx.fillStyle = '#f7c08a';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x, 28);
  ctx.fillStyle = COLORS.cream;
  ctx.font = 'bold 42px system-ui, sans-serif';
  ctx.fillText(value, x, 72);
  if (barFrac !== null) {
    ctx.fillStyle = 'rgba(253,246,227,0.2)';
    ctx.beginPath(); ctx.roundRect(x, 80, 150, 7, 3); ctx.fill();
    ctx.fillStyle = barColor;
    ctx.beginPath(); ctx.roundRect(x, 80, 150 * Math.max(0, Math.min(1, barFrac)), 7, 3); ctx.fill();
  }
}

function drawTopBand(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(24,32,42,0.92)';
  ctx.fillRect(0, 0, VIEW_W, 96);
  ctx.fillStyle = COLORS.panelEdge;
  ctx.fillRect(0, 96, VIEW_W, 3);
  const chargePct = Math.round(state.charge);
  statGroup(ctx, 24, 'CHARGE', chargePct + '%', state.charge / state.maxCharge, state.charge < 25 ? '#ff7a5c' : COLORS.cyan);
  statGroup(ctx, 360, 'DAWN WINDOW', Math.ceil(state.windowMin) + ' / 90', state.windowMin / 90, COLORS.gold);
  statGroup(ctx, 700, 'SAMPLES', state.samples + ' / 6', null, null);
  // Sample pips under the figure.
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i < state.samples ? COLORS.cyan : 'rgba(253,246,227,0.22)';
    ctx.beginPath();
    ctx.moveTo(706 + i * 24, 78); ctx.lineTo(714 + i * 24, 86); ctx.lineTo(706 + i * 24, 94); ctx.lineTo(698 + i * 24, 86);
    ctx.closePath(); ctx.fill();
  }
  statGroup(ctx, 1020, 'HULL', Math.round(state.hull) + '', state.hull / 100, state.hull < 30 ? '#ff7a5c' : COLORS.sage);
  ctx.restore();
}

function drawTitleChip(ctx, state) {
  panel(ctx, 16, 106, 500, 62);
  ctx.save();
  ctx.fillStyle = COLORS.cream;
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('LONG DAWN: a space exploration game', 32, 133);
  ctx.fillStyle = '#f7c08a';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('A/D drive · SPACE scan · E sample · click route · P pause', 32, 156);
  ctx.restore();
}

// The surface arc chart: Sable as one curved strip, sites as charted dots.
function drawSurfaceArc(ctx, state) {
  const x = 948, y = 106, w = 316, h = 96;
  panel(ctx, x, y, w, h);
  ctx.save();
  ctx.fillStyle = '#f7c08a';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SURFACE ARC — MOONLET SABLE', x + 16, y + 22);
  const p0 = { x: x + 22, y: y + 72 };
  const p1 = { x: x + w / 2, y: y + 16 };
  const p2 = { x: x + w - 22, y: y + 72 };
  const arcPoint = (t) => ({
    x: (1 - t) * (1 - t) * p0.x + 2 * (1 - t) * t * p1.x + t * t * p2.x,
    y: (1 - t) * (1 - t) * p0.y + 2 * (1 - t) * t * p1.y + t * t * p2.y,
  });
  ctx.strokeStyle = 'rgba(253,246,227,0.75)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(p0.x, p0.y);
  ctx.quadraticCurveTo(p1.x, p1.y, p2.x, p2.y);
  ctx.stroke();
  // Shadowed stretch of the arc.
  const shadowT = Math.max(0, Math.min(1, shadowFrontX(state) / WORLD_W));
  ctx.strokeStyle = 'rgba(120,140,220,0.9)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (let t = shadowT; t <= 1.001; t += 0.04) {
    const pt = arcPoint(Math.min(1, t));
    if (t === shadowT) ctx.moveTo(pt.x, pt.y); else ctx.lineTo(pt.x, pt.y);
  }
  ctx.stroke();
  for (const site of state.world.sites) {
    if (!site.revealed) continue;
    const pt = arcPoint(site.x / WORLD_W);
    ctx.fillStyle = site.sampled ? COLORS.cyan : COLORS.gold;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, 5.5, 0, Math.PI * 2); ctx.fill();
    if (state.target === site.id) {
      ctx.strokeStyle = COLORS.cream; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, 10, 0, Math.PI * 2); ctx.stroke();
    }
  }
  const roverPt = arcPoint(state.rover.x / WORLD_W);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(roverPt.x, roverPt.y, 5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(roverPt.x, roverPt.y, 8.5, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

function drawDiscoveryLogPanel(ctx, state) {
  const x = 16, y = 540, w = 460, h = 164;
  panel(ctx, x, y, w, h);
  ctx.save();
  ctx.fillStyle = '#f7c08a';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('DISCOVERY LOG', x + 18, y + 26);
  ctx.fillStyle = COLORS.cyan;
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(state.cores + ' ' + coreWord(state.cores), x + w - 16, y + 26);
  ctx.textAlign = 'left';
  const entries = recentLog(state, 4);
  entries.forEach((entry, i) => {
    const ly = y + 56 + i * 27;
    ctx.fillStyle = entry.fresh > 0.25 ? COLORS.cyan : '#f7c08a';
    ctx.beginPath();
    ctx.moveTo(x + 22, ly - 5); ctx.lineTo(x + 28, ly); ctx.lineTo(x + 22, ly + 5); ctx.lineTo(x + 16, ly);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = entry.fresh > 0.25 ? '#ffffff' : COLORS.cream;
    ctx.font = (entry.fresh > 0.25 ? 'bold ' : '') + '14.5px system-ui, sans-serif';
    ctx.fillText(entry.text, x + 38, ly + 5);
  });
  ctx.restore();
}

function drawBanner(ctx, state) {
  if (state.bannerT <= 0 || !state.banner) return;
  ctx.save();
  const alpha = Math.min(1, state.bannerT);
  ctx.globalAlpha = alpha;
  ctx.font = 'bold 30px system-ui, sans-serif';
  const w = Math.max(ctx.measureText(state.banner).width, 420) + 56;
  const x = (VIEW_W - w) / 2;
  ctx.fillStyle = COLORS.panel;
  ctx.strokeStyle = COLORS.cyan;
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.roundRect(x, 196, w, 64, 12); ctx.fill(); ctx.stroke();
  ctx.fillStyle = COLORS.cream;
  ctx.textAlign = 'center';
  ctx.fillText(state.banner, VIEW_W / 2, 228);
  ctx.fillStyle = COLORS.cyan;
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText(state.bannerSub || '', VIEW_W / 2, 250);
  ctx.restore();
}

function drawFlash(ctx, state) {
  if (state.flashT <= 0 || !state.flash) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, state.flashT);
  ctx.font = 'bold 16px system-ui, sans-serif';
  const w = ctx.measureText(state.flash).width + 36;
  const x = (VIEW_W - w) / 2;
  ctx.fillStyle = 'rgba(24,32,42,0.9)';
  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, 176, w, 32, 16); ctx.fill(); ctx.stroke();
  ctx.fillStyle = COLORS.cream;
  ctx.textAlign = 'center';
  ctx.fillText(state.flash, VIEW_W / 2, 198);
  ctx.restore();
}

function drawRefitPanel(ctx, state) {
  const x = 700, y = 380, w = 550, h = 284;
  panel(ctx, x, y, w, h);
  ctx.save();
  ctx.fillStyle = COLORS.cream;
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('LANDER REFIT', x + 22, y + 38);
  ctx.fillStyle = COLORS.cyan;
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText(state.cores + ' ' + coreWord(state.cores) + ' · surface arc charted ' + state.samples + '/6 · hull repairing', x + 22, y + 62);
  UPGRADES.forEach((upgrade, i) => {
    const ry = y + 82 + i * 58;
    const status = upgradeState(state, upgrade);
    ctx.fillStyle = status === 'ready' ? 'rgba(87,230,217,0.14)' : 'rgba(253,246,227,0.06)';
    ctx.beginPath(); ctx.roundRect(x + 18, ry, w - 36, 50, 8); ctx.fill();
    ctx.fillStyle = COLORS.gold;
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText('[' + upgrade.key + ']', x + 32, ry + 31);
    ctx.fillStyle = COLORS.cream;
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText(upgrade.name, x + 78, ry + 24);
    ctx.fillStyle = '#cfe0d2';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(upgrade.desc, x + 78, ry + 42);
    ctx.textAlign = 'right';
    ctx.fillStyle = status === 'fitted' ? COLORS.sage : status === 'ready' ? COLORS.cyan : '#f7c08a';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText(status === 'ready' ? (upgrade.cost === 0 ? 'FIT NOW' : upgrade.cost + ' ' + coreWord(upgrade.cost).toUpperCase()) : status.toUpperCase(), x + w - 32, ry + 31);
    ctx.textAlign = 'left';
  });
  ctx.fillStyle = '#f7c08a';
  ctx.font = '13.5px system-ui, sans-serif';
  ctx.fillText('Press 1–3 to fit · drive away to close · solar charges while parked', x + 22, y + h - 16);
  ctx.restore();
}

export function refitShouldOpen(state) {
  return state.phase === 'play' && atLander(state) && Math.abs(state.rover.vx) < 25;
}
