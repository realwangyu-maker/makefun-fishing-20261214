// audio.js — every sound is synthesized with WebAudio; no audio files.
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, dur, type, gain, slideTo, delay) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + (delay || 0);
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type || "sine";
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain || 0.12, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, gain, filterFreq, delay) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + (delay || 0);
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = filterFreq || 900;
  const amp = ac.createGain();
  amp.gain.setValueAtTime(gain || 0.1, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export function playCastWhoosh() { noiseBurst(0.35, 0.08, 1400); }
export function playPlop() { tone(320, 0.18, "sine", 0.14, 90); noiseBurst(0.12, 0.05, 700); }
export function playBiteDing() { tone(1180, 0.16, "triangle", 0.16); tone(1560, 0.22, "triangle", 0.14, null, 0.09); }
export function playHookSet() { noiseBurst(0.15, 0.12, 2000); tone(520, 0.12, "square", 0.05, 760); }
export function playReelClick() { noiseBurst(0.03, 0.035, 3200); }
export function playSplash(big) { noiseBurst(big ? 0.5 : 0.25, big ? 0.16 : 0.08, 600); }
export function playLineSnap() { tone(900, 0.25, "sawtooth", 0.1, 140); }
export function playCoinBuy() { tone(1320, 0.1, "square", 0.06); tone(1760, 0.18, "square", 0.06, null, 0.07); }
export function playCatchFanfare(rare) {
  const notes = rare ? [659, 784, 988, 1319, 1568] : [523, 659, 784, 1047];
  notes.forEach((n, i) => tone(n, 0.28, "triangle", 0.13, null, i * 0.11));
}
export function playQuestChime() { tone(880, 0.2, "sine", 0.12); tone(1175, 0.3, "sine", 0.12, null, 0.12); }
