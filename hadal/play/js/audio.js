// audio.js — procedural sound for HADAL (Web Audio only, no audio files).
// Room tone, hull groans, sonar, hits and bubbles, plus MOTHER's voice via
// speechSynthesis. Everything starts after the first tap, as browsers require.

let ctx = null, master = null, hum = null, humOsc = null, groanTimer = null;
let muted = false, voiceOn = true;
const PREF = "hadal.audio";

try { const p = JSON.parse(localStorage.getItem(PREF) || "{}"); muted = !!p.muted; voiceOn = p.voice !== false; } catch {}
const savePref = () => { try { localStorage.setItem(PREF, JSON.stringify({ muted, voice: voiceOn })); } catch {} };

export const isMuted = () => muted;
export const isVoiceOn = () => voiceOn;

function noiseBuffer(seconds = 2) {
  const len = ctx.sampleRate * seconds;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } // brown noise
  return buf;
}

export function start() {
  if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.8;
  master.connect(ctx.destination);

  // Water: looping brown noise through a low-pass.
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(4); src.loop = true;
  const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = water; waterLp = lp;
  hum = ctx.createGain(); hum.gain.value = 0.22;
  src.connect(lp).connect(hum).connect(master); src.start();

  // Life support: a low hum whose pitch follows the air.
  humOsc = ctx.createOscillator(); humOsc.type = "sine"; humOsc.frequency.value = 55;
  const hg = ctx.createGain(); hg.gain.value = 0.05;
  humOsc.connect(hg).connect(master); humOsc.start();

  scheduleGroan();
}

function scheduleGroan() {
  clearTimeout(groanTimer);
  groanTimer = setTimeout(() => { groan(); scheduleGroan(); }, 9000 + Math.random() * 16000);
}

// A metal hull groan: filtered noise swept through a resonant band-pass.
export function groan(loud = false) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const src = ctx.createBufferSource(); src.buffer = noiseBuffer(3);
  const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.Q.value = 18;
  bp.frequency.setValueAtTime(90 + Math.random() * 60, t);
  bp.frequency.linearRampToValueAtTime(40 + Math.random() * 40, t + 2.6);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud ? 1.4 : 0.7, t + 0.6); g.gain.linearRampToValueAtTime(0, t + 2.8);
  const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
  let node = src.connect(bp).connect(g);
  if (pan) { pan.pan.value = Math.random() * 2 - 1; node = node.connect(pan); }
  node.connect(master); src.start(t); src.stop(t + 3);
}

function tone(freq, dur, { type = "sine", vol = 0.3, slide = 0, delay = 0 } = {}) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t + dur);
  const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.05);
}

// A short burst of filtered noise: thuds, slides, hisses, footsteps.
function noise(dur, { freq = 400, q = 1, vol = 0.4, type = "lowpass", delay = 0 } = {}) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const src = ctx.createBufferSource(); src.buffer = noiseBuffer(Math.max(0.2, dur));
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(master); src.start(t); src.stop(t + dur + 0.05);
}

export const sfx = {
  slam() { noise(0.18, { freq: 260, vol: 0.9 }); tone(70, 0.22, { vol: 0.35, slide: -30 }); },
  click() { tone(1800, 0.04, { type: "square", vol: 0.05 }); noise(0.04, { freq: 2500, q: 2, type: "bandpass", vol: 0.15 }); },
  unlock() { tone(900, 0.06, { type: "square", vol: 0.06 }); tone(600, 0.08, { type: "square", vol: 0.06, delay: 0.08 }); noise(0.5, { freq: 400, vol: 0.4, delay: 0.25 }); tone(120, 1.2, { type: "sawtooth", vol: 0.04, slide: -50, delay: 0.3 }); },
  hiss() { noise(1.6, { freq: 4000, q: 0.4, type: "highpass", vol: 0.2 }); },
  pump() { for (let i = 0; i < 6; i++) { tone(55, 0.35, { type: "square", vol: 0.08, delay: i * 0.45 }); noise(0.2, { freq: 200, vol: 0.3, delay: i * 0.45 + 0.1 }); } },
  take() { tone(660, 0.3, { vol: 0.1 }); tone(990, 0.5, { vol: 0.08, delay: 0.15 }); },
  slide() { noise(0.25, { freq: 1800, q: 0.7, type: "bandpass", vol: 0.25 }); },
  lever() { tone(140, 0.12, { type: "square", vol: 0.1 }); noise(0.3, { freq: 300, vol: 0.6, delay: 0.05 }); },
  valve() { noise(0.6, { freq: 3000, q: 0.5, type: "highpass", vol: 0.12 }); tone(90, 0.3, { type: "square", vol: 0.04 }); },
  step() { noise(0.09, { freq: 500, vol: 0.35 }); noise(0.09, { freq: 500, vol: 0.3, delay: 0.32 }); noise(0.09, { freq: 500, vol: 0.25, delay: 0.64 }); },
  creak() { tone(180, 0.5, { type: "sawtooth", vol: 0.03, slide: -80 }); },
  ping() { tone(1320, 1.6, { vol: 0.22 }); tone(1320, 1.2, { vol: 0.07, delay: 0.45 }); tone(1320, 0.9, { vol: 0.03, delay: 0.9 }); },
  echo() { tone(700, 0.8, { vol: 0.08, type: "triangle", delay: 0.3 }); },
  play() { tone(180, 0.18, { type: "triangle", vol: 0.25, slide: -60 }); },
  hit() { tone(110, 0.25, { type: "square", vol: 0.12, slide: -60 }); },
  die() { tone(240, 0.6, { type: "sawtooth", vol: 0.08, slide: -200 }); },
  ballast() { tone(60, 0.7, { vol: 0.5, slide: -20 }); groan(true); },
  bubble() { tone(500, 0.12, { vol: 0.15, slide: 700 }); },
  breath() { tone(220, 0.9, { type: "sine", vol: 0.06, slide: -100 }); },
  miss() { tone(900, 0.2, { type: "triangle", vol: 0.06, slide: -500 }); },
  win() { [392, 330, 262].forEach((f, i) => tone(f, 1.4, { vol: 0.12, delay: i * 0.35 })); },
  musicbox() { [784, 659, 523, 659, 784, 880, 784, 659, 587, 523].forEach((f, i) => tone(f, 0.55, { type: "triangle", vol: 0.06, delay: i * 0.3 })); },
  organ() { [131, 165, 196, 262].forEach((f) => tone(f, 2.4, { type: "sawtooth", vol: 0.025 })); },
  lose() { tone(80, 3, { vol: 0.4, slide: -40 }); groan(true); },
};

// Each depth sounds different: the water muffles more and the hum drops as you go down.
let water = 380, humBase = 55, waterLp = null, lastAir = 100;
export function setDepthSound({ water: w = 380, hum = 55 } = {}) {
  water = w; humBase = hum;
  if (!ctx) return;
  waterLp?.frequency.setTargetAtTime(w, ctx.currentTime, 2);
  setAir(lastAir);
}
export function crackle() { noise(0.12, { freq: 5000, q: 0.6, type: "highpass", vol: 0.25 }); noise(0.08, { freq: 3000, q: 1, type: "bandpass", vol: 0.2, delay: 0.1 }); }
export function rumble() { noise(1.8, { freq: 90, vol: 0.9 }); tone(38, 1.6, { vol: 0.25, slide: -8 }); }
export function scrape() { noise(1.2, { freq: 900, q: 6, type: "bandpass", vol: 0.25 }); tone(260, 1.1, { type: "sawtooth", vol: 0.02, slide: -120 }); }
export function setAir(air) {
  if (!ctx || !humOsc) return;
  lastAir = air;
  humOsc.frequency.setTargetAtTime(humBase - 25 + air * 0.25, ctx.currentTime, 1.2);
  if (hum) hum.gain.setTargetAtTime(air <= 40 ? 0.12 : 0.22, ctx.currentTime, 1);
}

export function toggleMute() {
  muted = !muted; savePref();
  if (master) master.gain.value = muted ? 0 : 0.8;
  if (muted) window.speechSynthesis?.cancel();
  return muted;
}
export function toggleVoice() {
  voiceOn = !voiceOn; savePref();
  if (!voiceOn) window.speechSynthesis?.cancel();
  return voiceOn;
}

// MOTHER's voice: slow, low, a little wrong.
// Each pod's caretaker has a voice of its own.
let voiceSet = null;
export function setVoice(v) { voiceSet = v; }
export function say(text) {
  if (muted || !voiceOn || !("speechSynthesis" in window)) return;
  try {
    const u = new SpeechSynthesisUtterance(text.replace(/…/g, "..."));
    u.rate = voiceSet?.rate ?? 0.86; u.pitch = voiceSet?.pitch ?? 0.55; u.volume = 0.9;
    const voices = speechSynthesis.getVoices();
    const v = voices.find((x) => /en-GB/i.test(x.lang) && /female|libby|sonia|serena|kate|hazel/i.test(x.name)) || voices.find((x) => /^en/i.test(x.lang));
    if (v) u.voice = v;
    speechSynthesis.speak(u);
  } catch {}
}
export function hush() { try { window.speechSynthesis?.cancel(); } catch {} }

// One organ key: 0 is the lowest.
const SCALE = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16];
export function organNote(k) { tone(196 * 2 ** (SCALE[k % 10] / 12), 0.7, { type: "sawtooth", vol: 0.04 }); tone(392 * 2 ** (SCALE[k % 10] / 12), 0.7, { type: "triangle", vol: 0.03 }); }
