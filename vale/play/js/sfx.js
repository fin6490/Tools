// sfx.js — the machine's noises, made on the spot: no sound files.
let ac = null, master = null, muted = false;
try { muted = localStorage.getItem("vale.muted") === "1"; } catch {}
export const isMuted = () => muted;
export function setMuted(m) { muted = m; try { localStorage.setItem("vale.muted", m ? "1" : "0"); } catch {} if (master) master.gain.value = m ? 0 : 0.5; }
export function start() {
  if (ac) { if (ac.state === "suspended") ac.resume(); return; }
  try { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = muted ? 0 : 0.5; master.connect(ac.destination); } catch { ac = null; }
}
function tone(f, dur = 0.08, type = "square", vol = 0.15, slide = 0, delay = 0) {
  if (!ac || muted) return;
  const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur = 0.1, vol = 0.12, hp = 800, delay = 0) {
  if (!ac || muted) return;
  const t = ac.currentTime + delay, n = Math.floor(ac.sampleRate * dur), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = b; f.type = "highpass"; f.frequency.value = hp; g.gain.value = vol;
  s.connect(f); f.connect(g); g.connect(master); s.start(t);
}
export const S = {
  click: () => tone(900, 0.03, "square", 0.06),
  lever: () => { noise(0.18, 0.15, 300); tone(140, 0.2, "sawtooth", 0.1, 0.5); },
  tick: () => tone(1400 + Math.random() * 300, 0.015, "square", 0.04),
  stop: (i = 0) => { tone(180 - i * 20, 0.09, "square", 0.14, 0.6); noise(0.05, 0.1, 2000); },
  nudge: () => { tone(500, 0.05, "triangle", 0.12, 1.4); },
  hold: () => tone(660, 0.07, "triangle", 0.12),
  line: (i = 0) => { const f = 440 * Math.pow(2, i / 6); tone(f, 0.12, "square", 0.1); tone(f * 1.5, 0.12, "square", 0.07, 1, 0.06); },
  bit: (i = 0) => tone(600 + i * 40, 0.05, "triangle", 0.09),
  mult: () => { tone(300, 0.2, "sawtooth", 0.12, 2.5); },
  power: (big) => { [0, 4, 7, 12].forEach((s, i) => tone(330 * Math.pow(2, s / 12) * (big ? 2 : 1), 0.18, "square", 0.1, 1, i * 0.07)); },
  zero: () => tone(160, 0.3, "sawtooth", 0.1, 0.6),
  coin: () => { tone(1320, 0.06, "square", 0.08); tone(1760, 0.1, "square", 0.08, 1, 0.05); },
  blow: () => { noise(0.6, 0.3, 120); tone(90, 0.6, "sawtooth", 0.2, 0.3); [0, 3, 7, 12, 15].forEach((s, i) => tone(523 * Math.pow(2, s / 12), 0.16, "square", 0.08, 1, 0.25 + i * 0.08)); },
  lose: () => { [0, -3, -6, -12].forEach((s, i) => tone(220 * Math.pow(2, s / 12), 0.3, "sawtooth", 0.12, 1, i * 0.18)); },
  level: () => { [0, 4, 7, 12, 16].forEach((s, i) => tone(660 * Math.pow(2, s / 12), 0.08, "triangle", 0.1, 1, i * 0.05)); },
  buy: () => { tone(880, 0.05, "square", 0.08); tone(1320, 0.08, "square", 0.08, 1, 0.05); },
  bad: () => tone(120, 0.15, "square", 0.1),
  gas: () => noise(0.5, 0.06, 3000),
  hi: () => tone(700, 0.1, "triangle", 0.12, 1.5),
  lo: () => tone(700, 0.1, "triangle", 0.12, 0.6),
};
