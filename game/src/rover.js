// Rover motion: thrust with momentum, slope pull, drift dust and the
// persistent wheel tracks that prove the rover has actually travelled.

import { ROVER_ACCEL, ROVER_DRAG, ROVER_MAX_SPEED, SLOPE_PULL, WORLD_W, CHARGE_PER_UNIT, ROCK_HIT_SPEED, ROCK_HIT_DAMAGE } from './config.js';
import { groundYAt, slopeAt } from './world.js';

export function makeRover(x) {
  return {
    x, vx: 0, facing: 1, wheelSpin: 0,
    bounce: 0, bounceVel: 0, dustTimer: 0, trackTimer: 0,
    sampling: null, sampleT: 0,
  };
}

// One physics step: throttle accelerates, slopes pull, drag settles.
export function applyThrust(state, dt) {
  const rover = state.rover;
  const throttle = state.input.drive; // -1, 0 or 1
  const tireGrip = state.flags.tires ? 0.55 : 1; // ridge tires soften slope pull
  const slope = slopeAt(state.world, rover.x);
  let accel = throttle * ROVER_ACCEL - slope * SLOPE_PULL * tireGrip;
  rover.vx += accel * dt;
  rover.vx -= rover.vx * ROVER_DRAG * dt * (throttle === 0 ? 1.6 : 0.6);
  rover.vx = Math.max(-ROVER_MAX_SPEED, Math.min(ROVER_MAX_SPEED, rover.vx));
  if (Math.abs(rover.vx) < 2 && throttle === 0) rover.vx = 0;

  const moved = rover.vx * dt;
  rover.x = Math.max(70, Math.min(WORLD_W - 70, rover.x + moved));
  if (rover.x <= 70 || rover.x >= WORLD_W - 70) rover.vx = 0;
  if (rover.vx > 4) rover.facing = 1;
  if (rover.vx < -4) rover.facing = -1;
  rover.wheelSpin += rover.vx * dt * 0.055;

  // Driving spends charge per unit travelled; climbing costs more.
  const climb = Math.max(0, -slope * Math.sign(rover.vx || 1));
  state.charge -= Math.abs(moved) * CHARGE_PER_UNIT * (1 + climb * 1.4);

  // Suspension: the body rides the relief with a springy bounce.
  const rough = Math.abs(slopeAt(state.world, rover.x + 30) - slope) * 900;
  rover.bounceVel += (-rover.bounce * 90 - rover.bounceVel * 9 + rough * Math.min(1, Math.abs(rover.vx) / 200)) * dt;
  rover.bounce += rover.bounceVel * dt;
  rover.bounce = Math.max(-7, Math.min(7, rover.bounce));

  driftDust(state, dt);
  layTracks(state, dt);
  strikeRocks(state);
}

// Dust kicked up behind the wheels, thicker when drifting or climbing:
// a layered plume trailing the rover, never a cloud over it.
export function driftDust(state, dt) {
  const rover = state.rover;
  const speed = Math.abs(rover.vx);
  rover.dustTimer -= dt;
  if (speed > 40 && rover.dustTimer <= 0) {
    rover.dustTimer = 0.024;
    const groundY = groundYAt(state.world, rover.x);
    state.particles.push({
      kind: 'dust',
      x: rover.x - rover.facing * 52 + (Math.random() - 0.5) * 34,
      y: groundY - 4 - Math.random() * 10,
      vx: -rover.vx * 0.38 + (Math.random() - 0.5) * 44,
      vy: -34 - Math.random() * 62,
      life: 0, maxLife: 0.8 + Math.random() * 0.8,
      size: 7 + Math.random() * 11,
    });
  }
}

// Persistent wheel tracks: dark dashes pressed into the regolith.
function layTracks(state, dt) {
  const rover = state.rover;
  rover.trackTimer -= dt;
  if (Math.abs(rover.vx) > 25 && rover.trackTimer <= 0) {
    rover.trackTimer = 0.09;
    state.tracks.push({ x: rover.x - 34, y: groundYAt(state.world, rover.x - 34) });
    state.tracks.push({ x: rover.x + 34, y: groundYAt(state.world, rover.x + 34) });
    if (state.tracks.length > 900) state.tracks.splice(0, state.tracks.length - 900);
  }
}

// Fast strikes on boulders cost hull; slow crawls roll over them.
function strikeRocks(state) {
  const rover = state.rover;
  if (Math.abs(rover.vx) < ROCK_HIT_SPEED) return;
  for (const rock of state.world.rocks) {
    if (Math.abs(rock.x - rover.x) < 26 && rock.size > 30 && !rock.struck) {
      rock.struck = true;
      state.hull = Math.max(0, state.hull - ROCK_HIT_DAMAGE);
      state.shake = 0.35;
      state.flash = 'HULL -' + ROCK_HIT_DAMAGE + ' — rock strike';
      state.flashT = 2.2;
    }
  }
}

export function stepParticles(state, dt) {
  for (const p of state.particles) {
    p.life += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.kind === 'dust') p.vy += 26 * dt;
    if (p.kind === 'burst') p.vy += 120 * dt;
    if (p.kind === 'plume') { p.vy -= 40 * dt; p.x += Math.sin(p.life * 5 + p.seed) * 14 * dt; }
    if (p.kind === 'spray') p.vy += 320 * dt;
    if (p.kind === 'ember') p.y += Math.sin(p.life * 3 + p.seed * 6.28) * 9 * dt;
  }
  state.particles = state.particles.filter((p) => p.life < p.maxLife);
}

// Ambient life so the sites breathe even when idle: geyser plumes with
// spray droplets arcing off them, and wind-blown embers crossing the
// whole frame on the dawn wind.
export function breatheSites(state, dt) {
  state.plumeTimer -= dt;
  if (state.plumeTimer > 0) return;
  state.plumeTimer = 0.05;
  for (const site of state.world.sites) {
    if (site.kind !== 'geyser' && site.kind !== 'farvent') continue;
    const groundY = groundYAt(state.world, site.x);
    state.particles.push({
      kind: 'plume', x: site.x + (Math.random() - 0.5) * 16, y: groundY - 16,
      vx: (Math.random() - 0.5) * 12, vy: -95 - Math.random() * 60,
      life: 0, maxLife: 1.1 + Math.random() * 0.8, size: 6 + Math.random() * 10, seed: Math.random() * 6.28,
    });
    for (let i = 0; i < 2; i++) {
      const side = Math.random() > 0.5 ? 1 : -1;
      state.particles.push({
        kind: 'spray', x: site.x + side * 8, y: groundY - 150 - Math.random() * 30,
        vx: side * (45 + Math.random() * 85), vy: -60 - Math.random() * 70,
        life: 0, maxLife: 1.15, size: 3 + Math.random() * 3.5, seed: Math.random(),
      });
    }
  }
  if (state.particles.length < 420) {
    const wx = state.camX + Math.random() * 2300;
    state.particles.push({
      kind: 'ember', x: wx, y: groundYAt(state.world, wx) - 24 - Math.random() * 150,
      vx: 150 + Math.random() * 80, vy: -4,
      life: 0, maxLife: 2.4 + Math.random(), size: 3 + Math.random() * 3, seed: Math.random(),
    });
  }
}
