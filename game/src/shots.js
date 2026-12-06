// Staged screenshot scenes (?shot=cover|scan|discovery|refit&seed=7):
// real game states frozen at the moment each system answers, rendered by
// the game's own code — never composited. Ambient motion (dust plume,
// embers, spray) is staged from a fixed seed so every capture shows the
// same living frame.

import { groundYAt, siteById } from './world.js';
import { logDiscovery } from './discovery-log.js';

// Deterministic staging random: same seed, same frame, every capture.
function stagedRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function layStagedTracks(state, fromX, toX) {
  for (let x = fromX; x <= toX; x += 17) {
    state.tracks.push({ x: x - 34, y: groundYAt(state.world, x - 34) });
    state.tracks.push({ x: x + 34, y: groundYAt(state.world, x + 34) });
  }
}

// Layered dust plume trailing left of the wheels: a dense low layer and
// higher wisps, big enough to read as drift at thumbnail size.
function stageDust(state, seed) {
  const rand = stagedRand(seed);
  const rover = state.rover;
  const groundY = groundYAt(state.world, rover.x);
  for (let i = 0; i < 26; i++) {
    state.particles.push({
      kind: 'dust',
      x: rover.x - 55 - i * 8.5 - rand() * 14,
      y: groundY - 5 - rand() * 16,
      vx: -60, vy: -30, life: (i % 7) * 0.09, maxLife: 1.25, size: 15 + rand() * 13,
    });
  }
  for (let i = 0; i < 16; i++) {
    state.particles.push({
      kind: 'dust',
      x: rover.x - 90 - i * 11 - rand() * 12,
      y: groundY - 26 - rand() * 30,
      vx: -60, vy: -30, life: (i % 5) * 0.11, maxLife: 1.25, size: 11 + rand() * 10,
    });
  }
}

function stagePlumes(state) {
  const rand = stagedRand(4242);
  for (const site of state.world.sites) {
    if (site.kind !== 'geyser' && site.kind !== 'farvent') continue;
    for (let i = 0; i < 16; i++) {
      state.particles.push({
        kind: 'plume', x: site.x + (rand() - 0.5) * 18,
        y: groundYAt(state.world, site.x) - 30 - i * 9,
        vx: 0, vy: -100, life: i * 0.07, maxLife: 1.6, size: 7 + rand() * 9, seed: i,
      });
    }
  }
}

// Spray droplets frozen mid-arc around each erupting plume.
function stageSpray(state) {
  const rand = stagedRand(777);
  for (const site of state.world.sites) {
    if (site.kind !== 'geyser' && site.kind !== 'farvent') continue;
    const groundY = groundYAt(state.world, site.x);
    for (let i = 0; i < 24; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      const t = (i % 12) / 11;
      state.particles.push({
        kind: 'spray',
        x: site.x + side * (10 + t * 100),
        y: groundY - 172 + t * 152 - Math.sin(t * Math.PI) * 26,
        vx: side * 80, vy: -40 + t * 160,
        life: t * 0.5, maxLife: 1.4, size: 3.5 + rand() * 3, seed: rand(),
      });
    }
  }
}

// Wind-blown embers streaking horizontally across the visible frame.
function stageEmbers(state, seed) {
  const rand = stagedRand(seed);
  for (let i = 0; i < 28; i++) {
    const wx = state.camX + 60 + rand() * 2200;
    state.particles.push({
      kind: 'ember', x: wx,
      y: groundYAt(state.world, wx) - 26 - rand() * 150,
      vx: 170, vy: -4, life: rand() * 1.4, maxLife: 2.6, size: 3 + rand() * 3, seed: rand(),
    });
  }
}

function settleLog(state) {
  for (const entry of state.log) entry.fresh = 0;
}

// Only the newest staged find glows in the log; older entries settle.
function freshOnly(state, fromEnd) {
  settleLog(state);
  const entry = state.log[state.log.length - 1 - (fromEnd || 0)];
  if (entry) entry.fresh = 1;
}

export function stageShot(state, name) {
  state.phase = 'play';
  state.frozen = true;
  state.time = 14.7;
  state.input.drive = 0;
  settleLog(state); // the rollout entry settles; staged finds may stay fresh
  if (name === 'cover') stageCover(state);
  else if (name === 'scan') stageScan(state);
  else if (name === 'discovery') stageDiscovery(state);
  else if (name === 'refit') stageRefit(state);
  stagePlumes(state);
  stageSpray(state);
  stageEmbers(state, 9001);
}

// Cover: rover mid-drift with the scan answering, geyser erupting, cave
// glowing, wreck beyond — the whole expedition in one frame.
function stageCover(state) {
  const rover = state.rover;
  // Parked back from the geyser so the priced route has a visible run
  // from the rover's nose to the plume instead of hiding behind the body.
  rover.x = 800; rover.vx = 175; rover.facing = 1; rover.wheelSpin = 2.3; rover.bounce = -3;
  state.charge = 64; state.windowMin = 42; state.hull = 88;
  state.samples = 2; state.cores = 1;
  siteById(state.world, 'wreck').sampled = true;
  siteById(state.world, 'wreck').revealed = true;
  siteById(state.world, 'cave').revealed = true;
  state.flags.sailPart = true;
  state.target = 'geyser';
  // The pulse has reached the geyser (350 units out), so the ring
  // answers on it — answered matches what stepScan would have logged.
  state.scan.active = true; state.scan.radius = 460; state.scan.answered = ['geyser'];
  state.camX = 480;
  logDiscovery(state, 'Wreck of Tern → solar sail part recovered');
  logDiscovery(state, 'Dawn shadow in 48 min — far sites first');
  freshOnly(state, 0);
  layStagedTracks(state, 440, 790);
  stageDust(state, 101);
}

// Scan: the beacon answers and Far Vent pops onto the chart.
function stageScan(state) {
  const rover = state.rover;
  rover.x = 3050; rover.vx = 55; rover.facing = 1; rover.wheelSpin = 4.1; rover.bounce = 2;
  state.charge = 58; state.windowMin = 58; state.hull = 81;
  state.samples = 5; state.cores = 2;
  for (const id of ['geyser', 'cave', 'wreck', 'beacon']) {
    siteById(state.world, id).sampled = true;
    siteById(state.world, id).revealed = true;
  }
  siteById(state.world, 'farvent').revealed = true;
  siteById(state.world, 'farvent').pop = 0.85;
  state.flags.water = true; state.flags.sailPart = true; state.flags.sail = true; state.flags.beaconLit = true;
  state.maxCharge = 145;
  state.target = 'farvent';
  state.scan.active = true; state.scan.radius = 540; state.scan.answered = ['beacon', 'wreck'];
  state.banner = 'SIGNAL → FAR VENT REVEALED';
  state.bannerSub = 'richest samples on Sable — inside the dawn shadow';
  state.bannerT = 3;
  state.camX = 2520;
  logDiscovery(state, 'Solar sail fitted → Far Vent in reach');
  logDiscovery(state, 'Beacon signal → Far Vent revealed');
  logDiscovery(state, 'Far Vent in shadow — spend charge, then run home');
  freshOnly(state, 1);
  layStagedTracks(state, 2700, 3100);
  stageDust(state, 202);
}

// Discovery: geyser water lands — burst, banner, and the cave route opens.
function stageDiscovery(state) {
  const rover = state.rover;
  rover.x = 980; rover.vx = 0; rover.facing = 1; rover.wheelSpin = 1.2; rover.bounce = 0;
  state.charge = 61; state.windowMin = 47; state.hull = 92;
  state.samples = 3; state.cores = 2;
  siteById(state.world, 'wreck').sampled = true;
  siteById(state.world, 'wreck').revealed = true;
  siteById(state.world, 'cave').revealed = true;
  const geyser = siteById(state.world, 'geyser');
  geyser.sampled = true; geyser.burst = 0.6;
  state.flags.water = true; state.flags.sailPart = true;
  state.target = 'cave';
  state.banner = 'DISCOVERY — GEYSER WATER';
  state.bannerSub = 'Crystal Cave route open';
  state.bannerT = 3;
  state.camX = 430;
  logDiscovery(state, 'Wreck of Tern → solar sail part recovered');
  logDiscovery(state, 'Dawn shadow in 48 min — far sites first');
  logDiscovery(state, 'Geyser water → Crystal Cave route open');
  freshOnly(state, 0);
  const rand = stagedRand(303);
  for (let i = 0; i < 95; i++) {
    state.particles.push({
      kind: 'burst', x: geyser.x + (rand() - 0.5) * 210,
      y: groundYAt(state.world, geyser.x) - 35 - rand() * 185,
      vx: (rand() - 0.5) * 320, vy: -160, life: rand() * 0.3, maxLife: 1.1, size: 4 + rand() * 9,
    });
  }
  layStagedTracks(state, 620, 1060);
  stageDust(state, 404);
}

// Refit: parked at the lander, sail part ready, chart filling in.
function stageRefit(state) {
  const rover = state.rover;
  rover.x = 560; rover.vx = 0; rover.facing = 1; rover.wheelSpin = 0.6; rover.bounce = 0;
  state.charge = 47; state.windowMin = 44; state.hull = 76;
  state.samples = 4; state.cores = 4;
  for (const id of ['geyser', 'cave', 'wreck']) {
    siteById(state.world, id).sampled = true;
    siteById(state.world, id).revealed = true;
  }
  siteById(state.world, 'beacon').revealed = true;
  state.flags.water = true; state.flags.sailPart = true;
  state.target = 'beacon';
  state.refitOpen = true;
  state.camX = 0;
  logDiscovery(state, 'Crystal Cave samples → refit cores +2');
  logDiscovery(state, 'Wreck of Tern → solar sail part recovered');
  logDiscovery(state, 'Back at the lander — fit the sail, then go far');
  freshOnly(state, 0);
  layStagedTracks(state, 300, 540);
}
