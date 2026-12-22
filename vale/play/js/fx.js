// fx.js — the fight's motion, on GSAP (vendor/gsap.min.js, loaded as a global
// beside three.js). Real reels that blur, overshoot and settle; strands that
// slide when you nudge them; sparks that fly from a bond to the unit's Core;
// teeth that come down on a lane; stamps that slam. Everything here only moves
// what's already drawn: if GSAP isn't there, the fight still plays, just still.
const G = window.gsap;
if (G && window.Physics2DPlugin) G.registerPlugin(window.Physics2DPlugin);
export const on = !!G;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
if (G && reduced) G.globalTimeline.timeScale(2.5);
const done = (tl) => new Promise((r) => (tl ? tl.eventCallback("onComplete", r) : r()));

// A full-screen layer for things that fly between panels.
let layer = null;
function fxLayer() {
  if (layer && document.body.contains(layer)) return layer;
  layer = document.createElement("div"); layer.className = "fx-layer";
  document.body.append(layer);
  return layer;
}
const mid = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

// One strand spinning: a strip of random specimens runs past and the real
// window lands at the bottom of it, with a kick.
export function reel(col, fillHTML, i, onTick, onStop) {
  if (!G) return Promise.resolve();
  const cells = [...col.querySelectorAll(":scope > .sp")];
  if (cells.length < 3) return Promise.resolve();
  const step = cells[1].getBoundingClientRect().top - cells[0].getBoundingClientRect().top;
  const h = col.getBoundingClientRect().height;
  const strip = document.createElement("div");
  strip.className = "strip";
  strip.innerHTML = fillHTML.join("") + cells.map((c) => c.outerHTML).join("");
  col.style.height = `${h}px`;
  col.classList.add("reeling");
  for (const c of [...col.children]) c.remove();
  col.append(strip);
  const dist = fillHTML.length * step;
  let last = 0;
  const tl = G.timeline({
    onComplete: () => { strip.replaceWith(...[...strip.children].slice(-cells.length)); col.classList.remove("reeling"); col.style.height = ""; onStop?.(i); },
  });
  tl.fromTo(strip, { y: 0, filter: "blur(3px) brightness(.8)" }, {
    y: -dist, duration: 0.75 + i * 0.2, ease: "back.out(0.9)",
    onUpdate() { const k = Math.floor(-G.getProperty(strip, "y") / step); if (k !== last) { last = k; onTick?.(); } },
  });
  tl.to(strip, { filter: "blur(0px) brightness(1)", duration: 0.25, ease: "power1.out" }, `-=${0.3 + i * 0.05}`);
  return done(tl);
}

// A nudge: the strand slides a step instead of jumping.
export function slide(col, d) {
  if (!G || !col) return;
  const cells = [...col.querySelectorAll(":scope > .sp")];
  if (cells.length < 2) return;
  const step = cells[1].getBoundingClientRect().top - cells[0].getBoundingClientRect().top;
  G.fromTo(cells, { y: d * step }, { y: 0, duration: 0.28, ease: "back.out(2)", clearProps: "transform" });
}

// a bond's specimens throb in order along its line
export function throb(els) {
  if (!G || !els.length) return;
  G.fromTo(els, { scale: 1 }, { scale: 1.12, duration: 0.12, yoyo: true, repeat: 1, stagger: 0.06, ease: "power2.out", clearProps: "transform" });
}

// sparks fly from a point to an element (the Core bar), arriving one by one
export function fly(from, toEl, n, color, onHit) {
  if (!G || !toEl || !from) { onHit?.(); return Promise.resolve(); }
  const L = fxLayer(), [tx, ty] = mid(toEl), tw = toEl.getBoundingClientRect().width;
  const tl = G.timeline();
  for (let k = 0; k < n; k++) {
    const d = document.createElement("i"); d.className = "spark"; d.style.background = color; d.style.boxShadow = `0 0 10px ${color}`;
    d.style.left = `${from[0]}px`; d.style.top = `${from[1]}px`;
    L.append(d);
    const ex = tx + (Math.random() - 0.5) * tw * 0.6, ey = ty;
    const bend = (Math.random() - 0.5) * 160;
    tl.to(d, {
      keyframes: [
        { x: bend * 0.6, y: -40 - Math.random() * 40, scale: 1.4, duration: 0.18, ease: "power2.out" },
        { x: ex - from[0], y: ey - from[1], scale: 0.6, duration: 0.42, ease: "power3.in" },
      ],
      onComplete: () => { d.remove(); if (k === 0) onHit?.(); },
    }, k * 0.035);
  }
  return done(tl);
}

// a burst of droplets (blood, ink, sparks) out of a point
export function burst(at, color, n = 12, speed = 260) {
  if (!G || !at) return;
  const L = fxLayer();
  for (let k = 0; k < n; k++) {
    const d = document.createElement("i"); d.className = "drop"; d.style.background = color;
    d.style.left = `${at[0]}px`; d.style.top = `${at[1]}px`;
    L.append(d);
    const vars = window.Physics2DPlugin
      ? { physics2D: { velocity: speed * (0.5 + Math.random()), angle: -90 + (Math.random() - 0.5) * 160, gravity: 900 } }
      : { x: (Math.random() - 0.5) * 140, y: (Math.random() - 0.3) * 120 };
    G.to(d, { ...vars, opacity: 0, duration: 0.7 + Math.random() * 0.3, ease: "none", onComplete: () => d.remove() });
  }
}

// the unit's tooth comes down on a lane
export function chomp(fangEl, cellEl, through) {
  if (!G || !fangEl) return Promise.resolve();
  const [fx, fy] = mid(fangEl), [cx, cy] = cellEl ? mid(cellEl) : [fx, fy + 60];
  const tl = G.timeline();
  tl.to(fangEl, { y: cy - fy - 10, scaleY: 1.25, duration: 0.16, ease: "power4.in" });
  if (cellEl) tl.to(cellEl, { x: through ? 7 : 3, duration: 0.05, yoyo: true, repeat: through ? 5 : 3, ease: "none", clearProps: "transform" });
  tl.to(fangEl, { y: 0, scaleY: 1, duration: 0.3, ease: "back.out(2)", clearProps: "transform" });
  return done(tl);
}

// a bar takes a hit: flash and judder
export function hit(el, color = "#fff") {
  if (!G || !el) return;
  G.timeline()
    .fromTo(el, { boxShadow: `0 0 0 3px ${color}, 0 0 24px ${color}` }, { boxShadow: "0 0 0 0px transparent, 0 0 0px transparent", duration: 0.5, ease: "power2.out", clearProps: "boxShadow" }, 0)
    .fromTo(el, { x: -5 }, { x: 0, duration: 0.4, ease: "elastic.out(1.2, 0.3)", clearProps: "transform" }, 0);
}

// a big word slams onto the screen
export function stamp(el) {
  if (!G || !el) return;
  G.fromTo(el, { scale: 3, opacity: 0, rotation: -8 }, { scale: 1, opacity: 1, rotation: -2, duration: 0.45, ease: "back.out(2.2)" });
}

// a number counts, and kicks as it goes
export function count(from, to, ms, paint) {
  if (!G) { paint(to); return Promise.resolve(); }
  const o = { v: from };
  return done(G.timeline().to(o, { v: to, duration: ms / 1000, ease: "power2.out", onUpdate: () => paint(o.v) }));
}
export function kick(el, s = 1.25) {
  if (!G || !el) return;
  G.fromTo(el, { scale: s }, { scale: 1, duration: 0.35, ease: "back.out(3)", clearProps: "transform" });
}
export const centreOf = mid;
