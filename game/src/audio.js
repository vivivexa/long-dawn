// Generated sound only: every cue is synthesized with WebAudio at runtime,
// so the game ships no audio files and requests nothing from the network.

let audioCtx = null;

export function wakeAudio() {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
  } catch (err) { audioCtx = null; }
}

function tone(freq, seconds, type, gainPeak, slideTo) {
  if (!audioCtx) return;
  try {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const now = audioCtx.currentTime;
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + seconds);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak || 0.12, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + seconds + 0.05);
  } catch (err) { /* sound is decoration; silence never breaks play */ }
}

export function playPing(state, answered) {
  tone(answered ? 1180 : 760, 0.35, 'sine', 0.1, answered ? 1560 : 520);
}

export function playSample(state) {
  tone(420, 0.18, 'triangle', 0.08, 640);
}

export function playDiscovery(state) {
  tone(523, 0.22, 'triangle', 0.12);
  setTimeout(() => tone(784, 0.3, 'triangle', 0.12), 110);
  setTimeout(() => tone(1046, 0.42, 'sine', 0.1), 230);
}

export function playRefit(state) {
  tone(196, 0.16, 'square', 0.05);
  setTimeout(() => tone(392, 0.24, 'triangle', 0.1), 120);
}

export function playEnd(state, won) {
  if (won) { tone(659, 0.3, 'triangle', 0.12); setTimeout(() => tone(880, 0.5, 'triangle', 0.12), 180); }
  else tone(220, 0.7, 'sawtooth', 0.06, 110);
}
