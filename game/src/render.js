// Frame composition: sky, ridges, terrain, sites, rover, route, labels,
// then the interface — one readable place per frame.

import { drawSky } from './render-sky.js';
import { drawBackRidges, drawTerrain, drawParticles } from './render-terrain.js';
import { drawSites, drawSiteLabels, drawBurstFloaters } from './render-sites.js';
import { drawRover, drawScanRing } from './render-rover.js';
import { drawDustDevils, drawAmbientParticles } from './ambient-life.js';
import { drawHud } from './hud.js';
import { drawRoute } from './objective-panel.js';
import { drawTitleScreen, drawPauseScreen, drawEndScreen } from './screens.js';

export function renderFrame(ctx, state) {
  ctx.save();
  if (state.shake > 0) {
    const mag = state.shake * 10;
    ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
  }
  drawSky(ctx, state);
  drawBackRidges(ctx, state);
  drawTerrain(ctx, state);
  drawDustDevils(ctx, state);
  drawSites(ctx, state);
  drawParticles(ctx, state);
  drawAmbientParticles(ctx, state);
  drawBurstFloaters(ctx, state);
  drawRoute(ctx, state);
  drawRover(ctx, state);
  drawScanRing(ctx, state);
  drawSiteLabels(ctx, state);
  ctx.restore();

  drawHud(ctx, state);
  if (state.phase === 'title') drawTitleScreen(ctx, state);
  else if (state.phase === 'pause') drawPauseScreen(ctx, state);
  else if (state.phase === 'won' || state.phase === 'lost') drawEndScreen(ctx, state);
}
