// The discovery log: every find is written down with the move it unlocks,
// because a discovery that changes nothing is just scenery.

export function logDiscovery(state, text, kind) {
  state.log.push({ text, kind: kind || 'find', fresh: 1 });
  if (state.log.length > 7) state.log.shift();
}

export function stepLog(state, dt) {
  for (const entry of state.log) entry.fresh = Math.max(0, entry.fresh - dt * 0.5);
}

export function recentLog(state, count) {
  return state.log.slice(-count);
}
