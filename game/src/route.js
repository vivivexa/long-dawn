// Route quoting: before the rover rolls, the chart prices the drive in
// charge and minutes — distance, climbing and dawn shadow all count.

import { CHARGE_PER_UNIT } from './config.js';
import { groundYAt, siteById } from './world.js';

export function shadowFrontX(state) {
  const spent = 1 - state.windowMin / 90;
  return 4700 + (900 - 4700) * Math.max(0, Math.min(1, spent));
}

export function inShadow(state, x) {
  return x > shadowFrontX(state);
}

// Price a drive between two surface points.
export function routeCost(state, fromX, toX) {
  const dist = Math.abs(toX - fromX);
  let climb = 0;
  let shadowUnits = 0;
  const steps = Math.max(2, Math.floor(dist / 90));
  let prevY = groundYAt(state.world, fromX);
  for (let i = 1; i <= steps; i++) {
    const x = fromX + (toX - fromX) * (i / steps);
    const y = groundYAt(state.world, x);
    climb += Math.max(0, prevY - y);
    if (inShadow(state, x)) shadowUnits += dist / steps;
    prevY = y;
  }
  const charge = Math.round(2 + dist * (CHARGE_PER_UNIT * 1.33) + climb * 0.04 + shadowUnits * 0.02);
  const minutes = Math.max(1, Math.round(dist / 65));
  return { charge, minutes, dist: Math.round(dist), shadow: shadowUnits > 60 };
}

export function routeChipText(state, siteId) {
  const site = siteById(state.world, siteId);
  if (!site) return '';
  const cost = routeCost(state, state.rover.x, site.x);
  let text = site.short + ' · ' + cost.charge + ' CHARGE · ' + cost.minutes + ' MIN';
  // The reach/return pair: what the drive out costs, and what getting
  // home from there costs — both quoted live by routeCost, so the
  // expedition math is on screen before the rover rolls.
  if (site.id !== 'lander') {
    const lander = siteById(state.world, 'lander');
    const home = routeCost(state, site.x, lander.x);
    text += ' · return ' + home.charge;
  }
  if (cost.shadow) text += ' · SHADOW';
  if (cost.charge > state.charge) text += ' · CHARGE FIRST';
  return text;
}

export function setTargetFromClick(state, worldX) {
  let best = null;
  let bestDist = 260;
  for (const site of state.world.sites) {
    if (!site.revealed) continue;
    const dist = Math.abs(site.x - worldX);
    if (dist < bestDist) { best = site; bestDist = dist; }
  }
  if (best) {
    state.target = best.id;
    state.waypointX = null;
  } else {
    state.target = null;
    state.waypointX = Math.max(80, Math.min(4520, worldX));
  }
}
