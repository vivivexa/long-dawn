// Sampling and discoveries: each site gives a sample and changes the next
// move — water opens the cave, the wreck yields a sail, the beacon finds
// Far Vent, and rich samples pay for refits.

import { SAMPLE_RANGE, SAMPLE_SECONDS } from './config.js';
import { groundYAt, nearestSite } from './world.js';
import { logDiscovery } from './discovery-log.js';
import { revealSite } from './scan.js';
import { playDiscovery, playSample } from './audio.js';

export function siteBlocker(state, site) {
  if (!site || site.sampled) return null;
  if (site.id === 'cave' && !state.flags.water) return 'ICE SEAL — sample GEYSER water first';
  if (site.id === 'farvent' && !state.flags.sail) return 'TOO FAR — fit the TERN solar sail at the LANDER';
  return null;
}

export function trySample(state) {
  const site = nearestSite(state.world, state.rover.x, SAMPLE_RANGE);
  if (!site || site.id === 'lander' || site.sampled) return false;
  const blocker = siteBlocker(state, site);
  if (blocker) {
    state.flash = blocker;
    state.flashT = 2.6;
    return false;
  }
  state.rover.sampling = site.id;
  state.rover.sampleT = 0;
  playSample(state);
  return true;
}

export function stepSampling(state, dt) {
  const rover = state.rover;
  if (!rover.sampling) return;
  rover.sampleT += dt;
  if (rover.sampleT < SAMPLE_SECONDS) return;
  const site = state.world.sites.find((s) => s.id === rover.sampling);
  rover.sampling = null;
  if (site) landDiscovery(state, site);
}

// The moment a discovery lands: burst, banner, log entry, next move changed.
export function landDiscovery(state, site) {
  site.sampled = true;
  site.burst = 1;
  state.samples += 1;
  state.cores += site.cores;
  const groundY = groundYAt(state.world, site.x);
  for (let i = 0; i < 44; i++) {
    state.particles.push({
      kind: 'burst', x: site.x + (Math.random() - 0.5) * 110, y: groundY - 30,
      vx: (Math.random() - 0.5) * 320, vy: -140 - Math.random() * 200,
      life: 0, maxLife: 0.8 + Math.random() * 0.6, size: 3.5 + Math.random() * 7.5,
    });
  }
  playDiscovery(state);

  if (site.id === 'geyser') {
    state.flags.water = true;
    state.banner = 'DISCOVERY — GEYSER WATER';
    state.bannerSub = 'Crystal Cave route open';
    logDiscovery(state, 'Geyser water → Crystal Cave route open');
    state.target = 'cave';
  } else if (site.id === 'cave') {
    state.banner = 'DISCOVERY — CAVE CRYSTALS';
    state.bannerSub = '+2 cores for refits';
    logDiscovery(state, 'Crystal Cave samples → refit cores +2');
  } else if (site.id === 'wreck') {
    state.flags.sailPart = true;
    state.banner = 'DISCOVERY — TERN SAIL PART';
    state.bannerSub = 'Refit the solar sail at the LANDER';
    logDiscovery(state, 'Wreck of Tern → solar sail part recovered');
    state.target = 'lander';
  } else if (site.id === 'beacon') {
    state.flags.beaconLit = true;
    state.banner = 'DISCOVERY — BEACON SIGNAL';
    state.bannerSub = 'Far Vent revealed on the chart';
    logDiscovery(state, 'Beacon signal → Far Vent revealed');
    const farVent = state.world.sites.find((s) => s.id === 'farvent');
    revealSite(state, farVent, 'signal');
    farVent.pop = 1;
    state.target = 'farvent';
  } else if (site.id === 'farvent') {
    state.banner = 'DISCOVERY — FAR VENT CORES';
    state.bannerSub = 'All six samples charted — return to the LANDER';
    logDiscovery(state, 'Far Vent cores → chart complete, head home');
    state.target = 'lander';
  }
  state.bannerT = 3.4;
}

export function samplesComplete(state) {
  return state.samples >= 6;
}
