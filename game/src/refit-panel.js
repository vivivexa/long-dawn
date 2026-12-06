// Refit at the lander: samples become capability — the Tern sail reaches
// Far Vent, a spare battery stretches every route, ridge tires climb.

import { BATTERY_BONUS, HULL_MAX } from './config.js';
import { logDiscovery } from './discovery-log.js';
import { playRefit } from './audio.js';

export const UPGRADES = [
  { key: '1', id: 'sail', name: 'SOLAR SAIL', desc: 'Tern sail · regen up · Far Vent in reach', cost: 0, needs: 'sailPart' },
  { key: '2', id: 'battery', name: 'SPARE BATTERY', desc: '+' + BATTERY_BONUS + ' max charge', cost: 2 },
  { key: '3', id: 'tires', name: 'RIDGE TIRES', desc: 'climb ridges with half the slope pull', cost: 2 },
];

export function atLander(state) {
  return Math.abs(state.rover.x - 260) < 150;
}

export function upgradeState(state, upgrade) {
  if (state.flags[upgrade.id]) return 'fitted';
  if (upgrade.needs && !state.flags[upgrade.needs]) return 'needs TERN part';
  if (state.cores < upgrade.cost) return 'needs ' + upgrade.cost + (upgrade.cost === 1 ? ' core' : ' cores');
  return 'ready';
}

export function refitUpgrade(state, id) {
  const upgrade = UPGRADES.find((u) => u.id === id);
  if (!upgrade || upgradeState(state, upgrade) !== 'ready') return false;
  state.cores -= upgrade.cost;
  state.flags[id] = true;
  if (id === 'battery') {
    state.maxCharge += BATTERY_BONUS;
    state.charge = Math.min(state.maxCharge, state.charge + BATTERY_BONUS);
  }
  if (id === 'sail') logDiscovery(state, 'Solar sail fitted → Far Vent in reach');
  if (id === 'battery') logDiscovery(state, 'Spare battery fitted → longer routes');
  if (id === 'tires') logDiscovery(state, 'Ridge tires fitted → easier climbs');
  state.flash = upgrade.name + ' FITTED';
  state.flashT = 2.4;
  playRefit(state);
  return true;
}

export function repairAtLander(state, dt) {
  if (atLander(state) && Math.abs(state.rover.vx) < 20) {
    state.hull = Math.min(HULL_MAX, state.hull + 9 * dt);
  }
}
