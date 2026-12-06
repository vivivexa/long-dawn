// The scan pulse: an expanding ring that answers back — hidden sites pop
// into the chart with a ping when the ring reaches them.

import { SCAN_COOLDOWN, SCAN_RANGE } from './config.js';
import { playPing } from './audio.js';

export function makeScan() {
  return { active: false, radius: 0, cooldown: 0, answered: [] };
}

export function pingScan(state) {
  if (state.scan.cooldown > 0 || state.phase !== 'play') return false;
  state.scan.active = true;
  state.scan.radius = 0;
  state.scan.cooldown = SCAN_COOLDOWN;
  state.scan.answered = [];
  playPing(state);
  return true;
}

export function stepScan(state, dt) {
  const scan = state.scan;
  scan.cooldown = Math.max(0, scan.cooldown - dt);
  if (!scan.active) return;
  scan.radius += 620 * dt;
  for (const site of state.world.sites) {
    const dist = Math.abs(site.x - state.rover.x);
    if (dist <= scan.radius && dist <= SCAN_RANGE && !scan.answered.includes(site.id)) {
      scan.answered.push(site.id);
      revealSite(state, site, 'scan');
    }
  }
  if (scan.radius > SCAN_RANGE + 120) scan.active = false;
}

// A site enters the chart: icon pops, label lands, log remembers how.
export function revealSite(state, site, how) {
  if (site.id === 'farvent' && !state.flags.beaconLit) return; // only the beacon signal finds Far Vent
  if (!site.revealed) {
    site.revealed = true;
    site.pop = 1;
    if (how === 'scan') {
      state.flash = 'SCAN ANSWER — ' + site.name;
      state.flashT = 2.4;
      playPing(state, true);
    }
  }
}

export function stepPops(state, dt) {
  for (const site of state.world.sites) {
    site.pop = Math.max(0, site.pop - dt * 1.6);
    site.burst = Math.max(0, site.burst - dt * 1.1);
  }
}
