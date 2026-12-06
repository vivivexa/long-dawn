// The surface of moonlet Sable: terrain relief, craters, rocks and the six
// sites worth reaching. Sites are places with silhouettes, not labels.

import { GROUND_BASE, WORLD_W } from './config.js';
import { makeRng, rngRange } from './random.js';

export const SITE_DEFS = [
  { id: 'lander',  name: 'LANDER',       short: 'LANDER',  x: 260,  kind: 'lander',  cores: 0, note: 'refit · charted' },
  { id: 'geyser',  name: 'GEYSER FIELD', short: 'GEYSER',  x: 1150, kind: 'geyser',  cores: 1, note: 'water → cave route' },
  { id: 'cave',    name: 'CRYSTAL CAVE', short: 'CAVE',    x: 1950, kind: 'cave',    cores: 2, note: 'samples · needs water' },
  { id: 'wreck',   name: 'WRECK OF TERN', short: 'TERN',   x: 2550, kind: 'wreck',   cores: 1, note: 'solar sail part' },
  { id: 'beacon',  name: 'BEACON',       short: 'BEACON',  x: 3300, kind: 'beacon',  cores: 1, note: 'signal → far site' },
  { id: 'farvent', name: 'FAR VENT',     short: 'FAR VENT', x: 4100, kind: 'farvent', cores: 3, note: 'richest samples · needs sail' },
];

export function buildWorld(seed) {
  const rng = makeRng(seed * 7919 + 13);
  const phaseA = rngRange(rng, 0, 6.28);
  const phaseB = rngRange(rng, 0, 6.28);

  const craters = [];
  for (let i = 0; i < 7; i++) {
    craters.push({ x: rngRange(rng, 500, WORLD_W - 300), r: rngRange(rng, 130, 260), depth: rngRange(rng, 26, 48) });
  }
  const rocks = [];
  for (let i = 0; i < 72; i++) {
    rocks.push({ x: rngRange(rng, 120, WORLD_W - 80), size: rngRange(rng, 14, 44), tilt: rngRange(rng, -0.4, 0.4), shade: rng() });
  }
  rocks.sort((a, b) => a.x - b.x);

  const stars = [];
  for (let i = 0; i < 90; i++) stars.push({ x: rng(), y: rng() * 0.3, r: rngRange(rng, 0.6, 1.8), tw: rngRange(rng, 0, 6.28) });

  const sites = SITE_DEFS.map((def) => ({
    ...def,
    revealed: def.id === 'lander' || def.id === 'geyser',
    sampled: def.id === 'lander',
    pop: 0,
    burst: 0,
  }));

  return { seed, phaseA, phaseB, craters, rocks, stars, sites };
}

// Terrain height in world y (down is positive): layered ridges plus crater dips.
export function groundYAt(world, x) {
  let y = GROUND_BASE
    + 54 * Math.sin(x * 0.0038 + world.phaseA)
    + 26 * Math.sin(x * 0.0105 + world.phaseB)
    + 7 * Math.sin(x * 0.031 + 1.7);
  for (const crater of world.craters) {
    const d = (x - crater.x) / crater.r;
    if (Math.abs(d) < 2.2) y += crater.depth * Math.exp(-d * d) - crater.depth * 0.22 * Math.exp(-Math.pow((Math.abs(d) - 1.15) * 2.4, 2));
  }
  return y;
}

export function slopeAt(world, x) {
  const ahead = groundYAt(world, x + 14);
  const behind = groundYAt(world, x - 14);
  return (ahead - behind) / 28;
}

export function siteById(world, id) {
  return world.sites.find((site) => site.id === id);
}

export function nearestSite(world, x, maxDist) {
  let best = null;
  let bestDist = maxDist;
  for (const site of world.sites) {
    const dist = Math.abs(site.x - x);
    if (dist < bestDist) { best = site; bestDist = dist; }
  }
  return best;
}
