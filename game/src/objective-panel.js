// The guidance layer: objective panel, the priced route and its chip,
// the scan PING tag and the dawn-shadow tag — everything that tells the
// driver where to go next, placed clear of sites, labels and the rover.

import { VIEW_W, VIEW_H, COLORS } from './config.js';
import { groundYAt, siteById } from './world.js';
import { worldToScreenX, worldToScreenY } from './render-terrain.js';
import { routeChipText, routeCost, shadowFrontX } from './route.js';
import { atLander } from './refit-panel.js';
import { burstFloaterRect } from './render-sites.js';
import { panel } from './hud.js';

export const OBJECTIVE_RECT = { x: 812, y: 588, w: 452, h: 116 };

export function objectiveText(state) {
  const s = (id) => state.world.sites.find((site) => site.id === id);
  if (state.samples >= 6) return 'Return to the LANDER before the window closes';
  if (!s('geyser').sampled) return 'Sample GEYSER FIELD water';
  if (!s('cave').sampled) return 'Sample CRYSTAL CAVE crystals';
  if (!s('wreck').sampled) return 'Recover the TERN solar sail part';
  if (!state.flags.sail) return 'Refit the solar sail at the LANDER';
  if (!s('beacon').sampled) return 'Light the BEACON to find the far site';
  if (!s('farvent').sampled) return 'Sample FAR VENT — richest cores on Sable';
  return 'Return to the LANDER';
}

export function drawObjectivePanel(ctx, state) {
  const { x, y, w, h } = OBJECTIVE_RECT;
  panel(ctx, x, y, w, h);
  ctx.save();
  ctx.fillStyle = '#f7c08a';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('OBJECTIVE', x + 16, y + 22);
  ctx.fillStyle = COLORS.cream;
  ctx.font = 'bold 16.5px system-ui, sans-serif';
  ctx.fillText(objectiveText(state), x + 16, y + 46);
  // The way home, priced live from where the rover actually is.
  ctx.fillStyle = COLORS.cyan;
  ctx.font = 'bold 13.5px system-ui, sans-serif';
  if (atLander(state)) {
    ctx.fillText('At the lander — solar charging', x + 16, y + 70);
  } else {
    const lander = siteById(state.world, 'lander');
    const home = routeCost(state, state.rover.x, lander.x);
    const dx = lander.x - state.rover.x;
    const dy = groundYAt(state.world, lander.x) - groundYAt(state.world, state.rover.x);
    const bearing = Math.round((Math.atan2(dx, -dy) * 180 / Math.PI + 360) % 360);
    ctx.fillText('Return to lander ≈ ' + home.charge + ' CHARGE · ' + home.minutes + ' min · bearing ' + bearing + '°', x + 16, y + 70);
  }
  ctx.fillStyle = '#bfe3c6';
  ctx.font = '13.5px system-ui, sans-serif';
  const front = shadowFrontX(state);
  const minsToShadow = Math.max(0, Math.round((front - state.rover.x) / 42.2));
  ctx.fillText(state.rover.x > front ? 'You are in dawn shadow — charge draining' : 'Dawn shadow reaches you in ~' + minsToShadow + ' min · far sites first', x + 16, y + 94);
  ctx.restore();
}

// Dashed route along the terrain plus its priced chip in the sky band.
export function drawRoute(ctx, state) {
  state.routeChipRect = null;
  const targetSite = state.target ? siteById(state.world, state.target) : null;
  const toX = targetSite ? targetSite.x : state.waypointX;
  if (toX === null || toX === undefined) return;
  const fromX = state.rover.x;
  ctx.save();
  const steps = 26;
  const routePath = () => {
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const wx = fromX + (toX - fromX) * (i / steps);
      const sx = worldToScreenX(state, wx);
      const sy = worldToScreenY(state, groundYAt(state.world, wx)) - 38 - Math.sin((i / steps) * Math.PI) * 34;
      if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
    }
  };
  // Dark underlay first so the cyan dash keeps its contrast over bright
  // plumes and the sunlit crest; the arc peaks well below every label.
  ctx.strokeStyle = 'rgba(24,32,42,0.55)';
  ctx.lineWidth = 6.5;
  ctx.setLineDash([10, 8]);
  routePath();
  ctx.stroke();
  ctx.strokeStyle = COLORS.cyan;
  ctx.lineWidth = 3.5;
  routePath();
  ctx.stroke();
  ctx.setLineDash([]);
  const endSx = worldToScreenX(state, toX);
  const endSy = worldToScreenY(state, groundYAt(state.world, toX)) - 38;
  ctx.fillStyle = COLORS.cyan;
  ctx.strokeStyle = 'rgba(24,32,42,0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(endSx, endSy, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();

  const chipText = targetSite ? routeChipText(state, targetSite.id) : waypointChipText(state);
  drawRouteChip(ctx, state, chipText, (fromX + toX) / 2);
}

function waypointChipText(state) {
  const cost = routeCost(state, state.rover.x, state.waypointX);
  const lander = siteById(state.world, 'lander');
  const home = routeCost(state, state.waypointX, lander.x);
  return 'WAYPOINT · ' + cost.charge + ' CHARGE · ' + cost.minutes + ' MIN · return ' + home.charge;
}

function drawRouteChip(ctx, state, text, midWorldX) {
  ctx.save();
  ctx.font = 'bold 16px system-ui, sans-serif';
  const w = ctx.measureText(text).width + 30;
  const h = 34;
  const midSx = worldToScreenX(state, midWorldX);
  const blockers = guidanceBlockers(state);
  const cx = midSx - w / 2;
  const spots = [
    [0, 244], [0, 340], [0, 296], [-180, 244], [180, 244], [-180, 296],
    [180, 296], [-180, 340], [180, 340], [0, 386], [-180, 386], [180, 386],
    [0, 430], [180, 430], [-180, 430], [0, 474],
  ];
  const placed = placeClear(spots.map(([dx, y]) => ({
    x: Math.max(10, Math.min(VIEW_W - w - 10, cx + dx)), y, w, h,
  })), blockers);
  state.routeChipRect = placed;
  ctx.fillStyle = 'rgba(18,58,54,0.92)';
  ctx.strokeStyle = COLORS.cyan;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(placed.x, placed.y, w, h, 9); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#d9fff8';
  ctx.textAlign = 'center';
  ctx.fillText(text, placed.x + w / 2, placed.y + 23);
  ctx.restore();
}

// The shadow front tag rides in the interface layer so the rover never
// covers its text.
export function drawShadowTag(ctx, state) {
  const front = shadowFrontX(state);
  const sx = worldToScreenX(state, front);
  if (sx < -70 || sx > VIEW_W + 70) return;
  const sy = worldToScreenY(state, groundYAt(state.world, front)) - 66;
  ctx.save();
  ctx.fillStyle = 'rgba(24,32,42,0.88)';
  ctx.strokeStyle = 'rgba(205,216,255,0.5)';
  ctx.lineWidth = 1.2;
  const cx = Math.max(66, Math.min(VIEW_W - 66, sx));
  ctx.beginPath(); ctx.roundRect(cx - 58, sy, 116, 22, 6); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#cdd8ff';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('DAWN SHADOW', cx, sy + 15);
  ctx.restore();
}

// The scan tag names how many sites answered the pulse, placed clear of
// every label, panel, the route chip, floaters and the rover itself.
export function drawScanTag(ctx, state) {
  if (!state.scan.active) return;
  const count = state.scan.answered.length;
  const text = count === 0 ? 'PING — listening…' : count === 1 ? 'PING — 1 site answers' : 'PING — ' + count + ' sites answer';
  ctx.save();
  ctx.font = 'bold 13.5px system-ui, sans-serif';
  const w = ctx.measureText(text).width + 36;
  const h = 28;
  const roverSx = worldToScreenX(state, state.rover.x);
  const groundSy = worldToScreenY(state, groundYAt(state.world, state.rover.x));
  const blockers = guidanceBlockers(state);
  if (state.routeChipRect) blockers.push(state.routeChipRect);
  const front = shadowFrontX(state);
  const frontSx = worldToScreenX(state, front);
  if (frontSx > -70 && frontSx < VIEW_W + 70) {
    const frontSy = worldToScreenY(state, groundYAt(state.world, front)) - 66;
    blockers.push({ x: Math.max(66, Math.min(VIEW_W - 66, frontSx)) - 58, y: frontSy, w: 116, h: 22 });
  }
  const offsets = [
    [0, -238], [-160, -210], [160, -210], [0, -202], [-230, -158],
    [230, -158], [0, -160], [0, 18], [-230, -110], [230, -110],
  ];
  const placed = placeClear(offsets.map(([dx, dy]) => ({
    x: Math.max(10, Math.min(VIEW_W - w - 10, roverSx + dx - w / 2)),
    y: Math.max(104, Math.min(VIEW_H - 44, groundSy + dy)),
    w, h,
  })), blockers);
  ctx.fillStyle = 'rgba(18,58,54,0.92)';
  ctx.strokeStyle = COLORS.cyan;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(placed.x, placed.y, w, h, 8); ctx.fill(); ctx.stroke();
  ctx.fillStyle = COLORS.cyan;
  ctx.beginPath(); ctx.arc(placed.x + 14, placed.y + h / 2, 4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d9fff8';
  ctx.textAlign = 'center';
  ctx.fillText(text, placed.x + w / 2 + 6, placed.y + 19);
  ctx.restore();
}

// Rectangles guidance text must never cover: labels, fixed panels, the
// rover, discovery floaters, banner and the refit panel.
function guidanceBlockers(state) {
  const blockers = labelRects(state);
  if (state.bannerT > 0) blockers.push({ x: 350, y: 196, w: 580, h: 64 });
  blockers.push(
    { x: 16, y: 106, w: 500, h: 62 }, { x: 948, y: 106, w: 316, h: 96 },
    { x: 16, y: 540, w: 460, h: 164 }, OBJECTIVE_RECT, roverRect(state),
    ...floaterRects(state),
  );
  if (state.refitOpen) blockers.push({ x: 700, y: 380, w: 550, h: 284 });
  return blockers;
}

// First candidate with no clash wins; otherwise the least-clashing one.
function placeClear(candidates, blockers) {
  let placed = null;
  let placedClashes = Infinity;
  for (const rect of candidates) {
    const clashes = blockers.filter((b) => rectsOverlap(rect, b)).length;
    if (clashes === 0) return rect;
    if (clashes < placedClashes) { placed = rect; placedClashes = clashes; }
  }
  return placed;
}

function labelRects(state) {
  const rects = [];
  for (const site of state.world.sites) {
    if (!site.revealed) continue;
    const sx = worldToScreenX(state, site.x);
    const sy = worldToScreenY(state, groundYAt(state.world, site.x));
    const labelY = sy - (site.kind === 'beacon' ? 206 : site.kind === 'farvent' ? 196 : site.kind === 'geyser' ? 238 : 168);
    rects.push({ x: sx - 100, y: labelY - 26, w: 200, h: 50 });
  }
  return rects;
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function roverRect(state) {
  const sx = worldToScreenX(state, state.rover.x);
  const sy = worldToScreenY(state, groundYAt(state.world, state.rover.x));
  return { x: sx - 120, y: sy - 165, w: 240, h: 170 };
}

function floaterRects(state) {
  return state.world.sites.map((site) => burstFloaterRect(state, site)).filter(Boolean);
}
