// The autopilot driver: a careful dawn pilot that prices routes, scans
// new ground, samples in dependency order, refits the sail and brings
// the chart home — used to prove the game can be won.

import { pingScan } from './scan.js';
import { trySample, siteBlocker } from './collect.js';
import { refitUpgrade, atLander } from './refit-panel.js';
import { inShadow, routeCost } from './route.js';
import { siteById } from './world.js';

export function autopilotGoal(state) {
  const site = (id) => siteById(state.world, id);
  if (!site('geyser').sampled) return 'geyser';
  if (!site('cave').sampled) return 'cave';
  if (!site('wreck').sampled) return 'wreck';
  if (!state.flags.sail) return 'lander';
  if (!site('beacon').sampled) return 'beacon';
  if (!site('farvent').sampled) return 'farvent';
  return 'lander';
}

export function stepAutopilot(state, dt) {
  const rover = state.rover;
  const goalId = autopilotGoal(state);
  const goal = siteById(state.world, goalId);
  state.target = goalId;
  state.waypointX = null;

  // Scan whenever uncharted ground is in reach.
  const unchartedNear = state.world.sites.some((site) => !site.revealed && site.id !== 'farvent' && Math.abs(site.x - rover.x) < 1000);
  if (unchartedNear) pingScan(state);

  if (rover.sampling) { state.input.drive = 0; return; }

  // Charge discipline: price the leg first, park in the light and refill
  // whenever the quote would eat most of the battery.
  const legCost = routeCost(state, rover.x, goal.x).charge;
  if (state.autoCharging) {
    state.input.drive = 0;
    // Exit well above the entry threshold so the pilot never oscillates
    // between charging and departing on the same leg.
    const target = Math.min(state.maxCharge - 2, legCost + 32);
    if (state.charge >= target || inShadow(state, rover.x)) state.autoCharging = false;
    return;
  }
  if (!inShadow(state, rover.x) && Math.abs(goal.x - rover.x) > 400 && state.charge < legCost * 0.72) {
    state.autoCharging = true;
    state.input.drive = 0;
    return;
  }

  const dist = goal.x - rover.x;
  const absDist = Math.abs(dist);
  // Near-goal patience: on a steep pitch the rover may slide instead of
  // settling, so after a few seconds in sampling range it samples anyway.
  state.autoNearT = absDist < 120 ? (state.autoNearT || 0) + dt : 0;
  if (absDist < 95 || state.autoNearT > 2.5) {
    if (Math.abs(rover.vx) >= 70 && state.autoNearT <= 2.5) {
      state.input.drive = -Math.sign(rover.vx); // brake into the sampling spot
      return;
    }
    state.input.drive = 0;
    if (goalId === 'lander') {
      refitUpgrade(state, 'sail');
      refitUpgrade(state, 'battery');
      refitUpgrade(state, 'tires');
      if (state.samples >= 6) return; // main loop declares the win
      if (state.flags.sail) return;   // next goal takes over next step
    } else if (!siteBlocker(state, goal)) {
      trySample(state);
    }
    return;
  }

  // Velocity-matching drive: ease off near the goal and near boulders,
  // and cruise below rock-strike speed so the hull arrives intact.
  let desired = Math.min(262, 30 + absDist * 0.7) * Math.sign(dist);
  const rockAhead = state.world.rocks.some((rock) => Math.abs(rock.x - rover.x) < 190 && Math.sign(rock.x - rover.x) === Math.sign(dist));
  if (rockAhead) desired = Math.sign(dist) * Math.min(Math.abs(desired), 218);
  if (rover.vx < desired - 12) state.input.drive = 1;
  else if (rover.vx > desired + 12) state.input.drive = -1;
  else state.input.drive = 0;
  if (atLander(state) && goalId !== 'lander') state.input.drive = Math.sign(dist) || 1;
}
