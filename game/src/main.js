// LONG DAWN boot and main loop: state, the dawn clock, the charge
// economy, camera, win/lose judgement and the playtest hooks.

import { VIEW_W, VIEW_H, ZOOM, WORLD_W, CHARGE_MAX, CHARGE_IDLE_DRAIN, SOLAR_REGEN, SAIL_REGEN, SHADOW_DRAIN, SECONDS_PER_MINUTE, DAWN_WINDOW_MIN, HULL_MAX } from './config.js';
import { buildWorld } from './world.js';
import { makeRover, applyThrust, stepParticles, breatheSites } from './rover.js';
import { makeInput, bindInput, readDrive, takePress } from './input.js';
import { makeScan, pingScan, stepScan, stepPops } from './scan.js';
import { trySample, stepSampling, samplesComplete } from './collect.js';
import { logDiscovery, stepLog } from './discovery-log.js';
import { setTargetFromClick, inShadow } from './route.js';
import { refitUpgrade, repairAtLander, atLander } from './refit-panel.js';
import { refitShouldOpen } from './hud.js';
import { renderFrame } from './render.js';
import { stageShot } from './shots.js';
import { stepAutopilot } from './autopilot.js';
import { wakeAudio, playEnd } from './audio.js';

const params = new URLSearchParams(location.search);
const SEED = Number(params.get('seed') || 7);
const SHOT = params.get('shot');
const AUTO = params.get('auto') === '1';
const FAST = params.get('fast') === '1';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const statusEl = document.getElementById('status');

function makeState(seed) {
  const world = buildWorld(seed);
  const state = {
    world,
    rover: makeRover(300),
    input: makeInput(),
    scan: makeScan(),
    particles: [],
    tracks: [],
    log: [],
    flags: { water: false, sailPart: false, sail: false, battery: false, tires: false, beaconLit: false },
    charge: CHARGE_MAX,
    maxCharge: CHARGE_MAX,
    windowMin: DAWN_WINDOW_MIN,
    hull: HULL_MAX,
    samples: 1, // the lander itself is charted at rollout
    cores: 0,
    target: 'geyser',
    waypointX: null,
    phase: 'title',
    time: 0,
    camX: 0,
    camY: 6,
    banner: '',
    bannerSub: '',
    bannerT: 0,
    flash: '',
    flashT: 0,
    shake: 0,
    plumeTimer: 0,
    refitOpen: false,
    autoCharging: false,
    endReason: '',
    frozen: false,
  };
  logDiscovery(state, 'Lander charted — surface arc mapped');
  return state;
}

let state = makeState(SEED);
if (SHOT) stageShot(state, SHOT);
else if (AUTO) state.phase = 'play';

bindInput(state, canvas, {
  onKey(key) {
    wakeAudio();
    if (key === 'enter' && state.phase === 'title') state.phase = 'play';
    if (key === 'p') {
      if (state.phase === 'play') state.phase = 'pause';
      else if (state.phase === 'pause') state.phase = 'play';
    }
    if (key === 'r' && state.phase !== 'title') restartRun();
    if (state.phase !== 'play') return;
    if (key === ' ') pingScan(state);
    if (key === 'e') trySample(state);
    if (state.refitOpen) {
      if (key === '1') refitUpgrade(state, 'sail');
      if (key === '2') refitUpgrade(state, 'battery');
      if (key === '3') refitUpgrade(state, 'tires');
    }
  },
  onClick(worldX) {
    wakeAudio();
    if (state.phase === 'title') { state.phase = 'play'; return; }
    if (state.phase === 'play') setTargetFromClick(state, worldX);
  },
});

function restartRun() {
  const keepFrozen = state.frozen;
  const liveInput = state.input; // listeners hold this object; keep it across restarts
  liveInput.keys.clear();
  liveInput.pressed.clear();
  state = makeState(SEED);
  state.input = liveInput;
  state.phase = 'play';
  state.frozen = keepFrozen;
}

function updateDawnClock(state, dt) {
  state.windowMin -= dt / SECONDS_PER_MINUTE;
}

function updateChargeEconomy(state, dt) {
  // An empty battery is stranded: no same-frame solar rescue at zero.
  if (state.charge <= 0) { state.charge = 0; return; }
  const regen = inShadow(state, state.rover.x)
    ? -SHADOW_DRAIN
    : (state.flags.sail ? SAIL_REGEN : SOLAR_REGEN);
  state.charge += (regen - CHARGE_IDLE_DRAIN) * dt;
  state.charge = Math.max(0, Math.min(state.maxCharge, state.charge));
}

function judgeRun(state) {
  if (state.phase !== 'play') return;
  if (samplesComplete(state) && atLander(state)) {
    state.phase = 'won';
    state.endReason = 'Six samples charted and the rover is home before the shadow.';
    playEnd(state, true);
  } else if (state.charge <= 0) {
    state.phase = 'lost';
    state.endReason = 'Charge spent — the rover is stranded on Sable.';
    playEnd(state, false);
  } else if (state.windowMin <= 0) {
    state.phase = 'lost';
    state.endReason = 'The 90-minute dawn window closed with the chart unfinished.';
    playEnd(state, false);
  } else if (state.hull <= 0) {
    state.phase = 'lost';
    state.endReason = 'Hull breached on the ridge rocks.';
    playEnd(state, false);
  }
}

function updateCamera(state, dt) {
  const viewSpan = VIEW_W / ZOOM;
  const want = state.rover.x - viewSpan * 0.36 + state.rover.facing * 90;
  const clamped = Math.max(0, Math.min(WORLD_W - viewSpan, want));
  state.camX += (clamped - state.camX) * Math.min(1, dt * 3.2);
}

function stepGame(state, dt) {
  state.time += dt;
  if (AUTO && state.phase === 'play') stepAutopilot(state, dt);
  else readDrive(state.input);
  if (state.phase !== 'play') return;
  applyThrust(state, dt);
  updateChargeEconomy(state, dt);
  updateDawnClock(state, dt);
  stepScan(state, dt);
  stepSampling(state, dt);
  stepPops(state, dt);
  stepParticles(state, dt);
  breatheSites(state, dt);
  stepLog(state, dt);
  repairAtLander(state, dt);
  state.refitOpen = refitShouldOpen(state);
  state.bannerT = Math.max(0, state.bannerT - dt);
  state.flashT = Math.max(0, state.flashT - dt);
  state.shake = Math.max(0, state.shake - dt * 1.8);
  updateCamera(state, dt);
  judgeRun(state);
  statusEl.textContent = 'Charge ' + Math.round(state.charge) + ' percent, samples ' + state.samples + ' of 6, ' + Math.ceil(state.windowMin) + ' minutes of dawn left';
}

let lastStamp = performance.now();
let shotFrames = 0;
function frame(now) {
  const rawDt = Math.min(0.05, (now - lastStamp) / 1000);
  lastStamp = now;
  const dt = rawDt * (FAST ? 6 : 1);
  if (!state.frozen) stepGame(state, dt);
  renderFrame(ctx, state);
  if (SHOT && !window.__shotReady) {
    shotFrames += 1;
    if (shotFrames >= 3) window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Playtest hooks: the driver reads state and forces lose paths through here.
window.__gameState = () => ({
  phase: state.phase,
  samples: state.samples,
  charge: Math.round(state.charge * 10) / 10,
  windowMin: Math.round(state.windowMin * 10) / 10,
  hull: Math.round(state.hull),
  x: Math.round(state.rover.x),
  vx: Math.round(state.rover.vx),
  target: state.target,
  sail: state.flags.sail,
  logLength: state.log.length,
});
window.__debug = {
  forceCharge(value) { state.charge = value; },
  forceWindow(value) { state.windowMin = value; },
  forceHull(value) { state.hull = value; },
  press(key) {
    window.dispatchEvent(new KeyboardEvent('keydown', { key }));
    window.dispatchEvent(new KeyboardEvent('keyup', { key }));
  },
  holdDrive(dir) {
    state.input.keys.clear();
    if (dir < 0) state.input.keys.add('a');
    if (dir > 0) state.input.keys.add('d');
  },
  teleport(x) { state.rover.x = x; state.rover.vx = 0; },
};
