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
// a fight has a pulse under it: the grid, through the wall. It quickens as you go under
let bed = null;
export function bedStart() {
  if (!ac || bed) return;
  const out = ac.createGain(), lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 170; lp.Q.value = 2; out.gain.value = 0; out.gain.linearRampToValueAtTime(0.9, ac.currentTime + 2.5); lp.connect(out); out.connect(master);
  const hum = [50, 100.4, 149.6].map((f, i) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = i ? "sawtooth" : "sine"; o.frequency.value = f; g.gain.value = [0.10, 0.030, 0.014][i]; o.connect(g); g.connect(lp); o.start(); return o; });
  bed = { out, lp, hum, bpm: 92, next: ac.currentTime + 0.2, beat: 0, hush: 0 };
  bed.timer = setInterval(() => {
    if (!bed || muted) return;
    while (bed.next < ac.currentTime + 0.25) {
      const t = bed.next, k = bed.beat++ % 8, o = ac.createOscillator(), g = ac.createGain();
      if (bed.hush < 0.5) { o.frequency.setValueAtTime(118, t); o.frequency.exponentialRampToValueAtTime(44, t + 0.11); g.gain.setValueAtTime(k % 2 ? 0.30 : 0.42, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.24); o.connect(g); g.connect(lp); o.start(t); o.stop(t + 0.26); }
      if (bed.hush < 0.5 && (k === 3 || k === 6)) { const b = ac.createOscillator(), h = ac.createGain(); b.type = "square"; b.frequency.value = k === 3 ? 55 : 49; h.gain.setValueAtTime(0.09, t + 0.12); h.gain.exponentialRampToValueAtTime(0.001, t + 0.42); b.connect(h); h.connect(lp); b.start(t + 0.12); b.stop(t + 0.44); }
      bed.next += 60 / bed.bpm;
    }
    if (bed.next < ac.currentTime) bed.next = ac.currentTime + 0.05;
  }, 90);
}
export function bedMood(low, over) { if (bed) { bed.bpm = 92 + (low ? 26 : 0) + Math.min(3, over) * 8; bed.lp.frequency.linearRampToValueAtTime(low ? 110 : 170 + over * 60, ac.currentTime + 1); } }
export function bedHush(on) { if (bed) { bed.hush = on ? 1 : 0; bed.out.gain.cancelScheduledValues(ac.currentTime); bed.out.gain.linearRampToValueAtTime(on ? 0.12 : 0.9, ac.currentTime + (on ? 0.18 : 0.6)); } }
export function bedStop() { if (!bed) return; const b = bed; bed = null; clearInterval(b.timer); b.out.gain.cancelScheduledValues(ac.currentTime); b.out.gain.linearRampToValueAtTime(0, ac.currentTime + 0.5); setTimeout(() => { b.hum.forEach((o) => o.stop()); b.out.disconnect(); }, 700); }
function thump(f0, f1, dur, vol, delay = 0) { if (!ac || muted) return; const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02); }
export const S = {
  relay: () => { noise(0.05, 0.35, 900); thump(150, 40, 0.3, 0.6); noise(0.03, 0.2, 2500, 0.26); },
  lampOn: () => { noise(0.04, 0.25, 1800); tone(120, 0.35, "sawtooth", 0.05, 1.02); },
  fuse: (live) => { noise(0.03, 0.22, 3200); tone(live ? 2350 : 1500, 0.09, "triangle", 0.10, 0.92); thump(210, 90, 0.05, 0.25); },
  load: () => { noise(0.025, 0.3, 1200); thump(170, 70, 0.07, 0.45); },
  clamp: () => { noise(0.03, 0.3, 2600); noise(0.04, 0.25, 1500, 0.07); thump(260, 120, 0.05, 0.3, 0.07); },
  hush: () => { tone(58, 1.3, "sawtooth", 0.05, 2.1); tone(3900, 1.2, "sine", 0.010, 1.6); },
  live: () => { noise(0.9, 0.75, 90); noise(0.25, 0.6, 2400); thump(190, 28, 0.9, 1.1); for (let i = 0; i < 7; i++) noise(0.03, 0.3, 3000, 0.15 + Math.random() * 0.7); tone(100, 0.7, "sawtooth", 0.18, 0.7); },
  dud: () => { noise(0.02, 0.5, 700); thump(130, 60, 0.09, 0.7); noise(0.02, 0.18, 2800, 0.16); },
  out: () => { tone(1000, 0.85, "sine", 0.07); },
  heart: () => { thump(72, 40, 0.12, 0.55); thump(62, 36, 0.12, 0.4, 0.19); },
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
