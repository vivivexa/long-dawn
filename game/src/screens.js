// Title, pause and end screens: the dawn run framed before and after play.

import { VIEW_W, VIEW_H, COLORS } from './config.js';

function dim(ctx, alpha) {
  ctx.save();
  ctx.fillStyle = 'rgba(24,32,42,' + alpha + ')';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.restore();
}

function centerPanel(ctx, w, h) {
  const x = (VIEW_W - w) / 2;
  const y = (VIEW_H - h) / 2;
  ctx.save();
  ctx.fillStyle = COLORS.panel;
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 16); ctx.fill(); ctx.stroke();
  ctx.restore();
  return { x, y, w, h };
}

export function drawTitleScreen(ctx, state) {
  dim(ctx, 0.34);
  const p = centerPanel(ctx, 760, 430);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 58px system-ui, sans-serif';
  ctx.fillText('LONG DAWN', VIEW_W / 2, p.y + 84);
  ctx.fillStyle = COLORS.cream;
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillText('a space exploration game', VIEW_W / 2, p.y + 116);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = '#e8dcc4';
  ctx.fillText('Dawn lasts 90 minutes on moonlet Sable. Drive the rover,', VIEW_W / 2, p.y + 156);
  ctx.fillText('scan for sites, sample six discoveries and return to the lander', VIEW_W / 2, p.y + 180);
  ctx.fillText('before the dawn shadow closes the window.', VIEW_W / 2, p.y + 204);
  ctx.fillStyle = COLORS.cyan;
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('A/D drive · SPACE scan · E sample · click sets a priced route', VIEW_W / 2, p.y + 248);
  ctx.fillText('Refit at the LANDER with 1–3 · P pause · R restart', VIEW_W / 2, p.y + 274);
  ctx.fillStyle = '#f7c08a';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Charge is solar: light refills it, shadow drains it. Far sites first.', VIEW_W / 2, p.y + 312);
  ctx.fillStyle = COLORS.cream;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Press ENTER to roll out', VIEW_W / 2, p.y + 372);
  ctx.restore();
}

export function drawPauseScreen(ctx, state) {
  dim(ctx, 0.4);
  const p = centerPanel(ctx, 460, 220);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.cream;
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText('PAUSED', VIEW_W / 2, p.y + 80);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = '#e8dcc4';
  ctx.fillText('The dawn waits. P to resume · R to restart', VIEW_W / 2, p.y + 124);
  ctx.fillText('Samples ' + state.samples + '/6 · ' + Math.ceil(state.windowMin) + ' min left', VIEW_W / 2, p.y + 156);
  ctx.restore();
}

export function drawEndScreen(ctx, state) {
  dim(ctx, 0.42);
  const p = centerPanel(ctx, 700, 380);
  const won = state.phase === 'won';
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? COLORS.cyan : '#ff9a7a';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText(won ? 'DAWN CHARTED' : 'EXPEDITION LOST', VIEW_W / 2, p.y + 78);
  ctx.fillStyle = COLORS.cream;
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText(state.endReason || '', VIEW_W / 2, p.y + 116);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = '#e8dcc4';
  const used = Math.round(90 - state.windowMin);
  ctx.fillText('Samples charted: ' + state.samples + ' / 6', VIEW_W / 2, p.y + 162);
  ctx.fillText('Dawn window used: ' + used + ' / 90 min', VIEW_W / 2, p.y + 192);
  ctx.fillText('Charge remaining: ' + Math.max(0, Math.round(state.charge)) + '% · Hull: ' + Math.round(state.hull), VIEW_W / 2, p.y + 222);
  ctx.fillText('Discoveries logged: ' + state.log.length, VIEW_W / 2, p.y + 252);
  ctx.fillStyle = COLORS.cream;
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.fillText('Press R to run the dawn again', VIEW_W / 2, p.y + 316);
  ctx.restore();
}
