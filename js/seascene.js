// seascene.js — the animated sea behind Deep Dive and Shoal, plus the
// per-question feedback card both games show after every answer.
//
// The scene is one tall "world" (sky, surface, water, seabed) panned behind an
// actor that stays put near the bottom of the stage. Deep Dive's lobster sinks
// through the ocean zones as its depth grows; Shoal's school rises from the
// seabed to the sunlit surface as it gathers fish. Every scoring answer pans the
// world, so each one visibly moves you.

import { el, escapeHtml } from "./quizkit.js?v=20261215n";
import { postPromptVote } from "./supa.js?v=20261215n";

const reduced = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; } };

// opts: dir "down" (value grows downward) or "up"; max value; px per unit;
// stops [[value, colour]]; marks [{ at, label, sub }]; ticks { every, fmt };
// decor [{ at, x, html, cls, off }] (off = px offset from the value line);
// actorHtml; cls (extra class on the scene).
export function createSeaScene(o) {
  const { dir = "down", max, pxPer, stops = [], marks = [], ticks = null, decor = [], actorHtml = "", cls = "" } = o;
  const SKY = 96, TOPGAP = dir === "down" ? 46 : 64, BOTTOM = 160;
  const H = Math.round(SKY + TOPGAP + max * pxPer + BOTTOM);
  // y(v): px from the world's top for a value.
  const y = (v) => {
    const c = Math.max(0, Math.min(max, v));
    return dir === "down" ? SKY + TOPGAP + c * pxPer : H - BOTTOM + 40 - c * pxPer;
  };
  const pct = (px) => (px / H * 100).toFixed(2) + "%";
  const grad = stops.map(([v, c]) => `${c} ${pct(y(v))}`);
  if (dir === "up") grad.reverse();

  const scene = el("div", `sea-scene sea-${dir} ${cls}`.trim());
  scene.setAttribute("aria-hidden", "true");
  const world = el("div", "sea-world");
  world.style.height = H + "px";
  world.style.setProperty("--sea-water", `linear-gradient(180deg, ${grad.join(", ")})`);
  let html = `<div class="sea-water"></div>`
    + `<div class="sea-sky" style="height:${SKY}px"><span class="sea-cloud c1">☁️</span><span class="sea-cloud c2">☁️</span></div>`
    + `<div class="sea-surface" style="top:${SKY - 4}px"></div>`;
  if (ticks) {
    for (let v = ticks.every; v <= max; v += ticks.every) html += `<div class="sea-tick" style="top:${y(v)}px"><span>${escapeHtml(ticks.fmt(v))}</span></div>`;
  }
  marks.forEach((m) => {
    html += `<div class="sea-mark" style="top:${y(m.at)}px"><span class="sea-mark-name">${escapeHtml(m.label)}</span>${m.sub ? `<span class="sea-mark-sub">${escapeHtml(m.sub)}</span>` : ""}</div>`;
  });
  decor.forEach((d, i) => {
    const top = d.at === "sky" ? d.top : y(d.at) + (d.off || 0);
    html += `<span class="sea-decor ${d.cls || ""}" style="top:${top}px;left:${d.x}%;--sw:${(5 + (i * 7) % 6).toFixed(1)}s;--sd:${((i * 13) % 9) / 3}s">${d.html}</span>`;
  });
  html += `<div class="sea-floor sea-floor-${dir}" style="height:${dir === "up" ? 100 : 110}px"></div>`;
  world.innerHTML = html;
  scene.appendChild(world);
  scene.appendChild(el("div", "sea-snow"));
  const actor = el("div", "sea-actor", actorHtml);
  scene.appendChild(actor);
  const fx = el("div", "sea-fx");
  scene.appendChild(fx);

  let cur = 0;
  const place = (v, secs) => {
    world.style.transitionDuration = secs ? secs + "s" : "0s";
    world.style.transform = `translate3d(0, ${-y(v).toFixed(1)}px, 0)`;
  };
  place(0, 0);

  const pop = (text, kind) => {
    const p = el("span", "sea-pop " + (kind || ""), escapeHtml(text));
    fx.appendChild(p);
    setTimeout(() => p.remove(), 1900);
  };
  const bubbles = (n) => {
    for (let i = 0; i < n; i++) {
      const b = el("span", "sea-bub");
      b.style.left = (44 + ((i * 37) % 13)) + "%";
      b.style.animationDelay = (i * 0.09).toFixed(2) + "s";
      b.style.setProperty("--bs", (5 + (i * 5) % 7) + "px");
      fx.appendChild(b);
      setTimeout(() => b.remove(), 1800);
    }
  };
  const flash = (cls2, ms) => { actor.classList.remove(cls2); void actor.offsetWidth; actor.classList.add(cls2); setTimeout(() => actor.classList.remove(cls2), ms); };

  return {
    el: scene,
    actor,
    get value() { return cur; },
    // Move to a new value. opts: { pop: "+850 m", kind: tier class, big: bool }
    set(v, opts = {}) {
      const from = cur; cur = Math.max(0, v);
      const dist = Math.abs(y(cur) - y(from));
      const secs = reduced() || !dist ? 0 : Math.min(2.4, Math.max(0.9, 0.55 + dist / 260));
      place(cur, secs);
      if (dist) { flash("sea-moving", Math.max(700, secs * 1000)); bubbles(opts.big ? 12 : 6); }
      if (opts.big) flash("sea-big", 1200);
      if (opts.pop) pop(opts.pop, opts.kind);
      return secs;
    },
    // A miss: the actor shrugs and nothing moves.
    miss(text) { flash("sea-shrug", 700); if (text) pop(text, "dim"); },
  };
}

// A stage: the scene behind, the game's content on a glass card in front, and
// room at the bottom where the actor lives.
export function seaStage(scene, cls = "") {
  const stage = el("div", "sea-stage " + cls);
  stage.appendChild(scene.el);
  const content = el("div", "sea-content");
  stage.appendChild(content);
  return { stage, content };
}

/* ---------- the per-question feedback card ---------- */

// A row of tier pips with the player's tier lit. `order` lists tier indexes from
// the weakest result to the best, so the bar always fills left to right.
export function ladderHtml(tiers, myTier, order) {
  return `<span class="qf-ladder" role="img" aria-label="${myTier >= 0 ? escapeHtml(tiers[myTier].name) : "No score"}">${order.map((t) => `<span class="qf-pip dd-${tiers[t].cls}${t === myTier ? " on" : ""}${myTier >= 0 && order.indexOf(t) <= order.indexOf(myTier) ? " lit" : ""}" title="${escapeHtml(tiers[t].name)}"></span>`).join("")}</span>`;
}

// The "Good question?" thumbs. Votes are remembered per prompt on this device
// and posted once (a changed mind posts again; the latest vote per device wins).
const VOTE_KEY = "spindeck.qvotes";
const readVotes = () => { try { return JSON.parse(localStorage.getItem(VOTE_KEY) || "{}") || {}; } catch { return {}; } };
const writeVotes = (v) => {
  try {
    const keys = Object.keys(v);
    if (keys.length > 400) keys.slice(0, keys.length - 400).forEach((k) => delete v[k]);
    localStorage.setItem(VOTE_KEY, JSON.stringify(v));
  } catch {}
};
export function rateRow({ game, prompt, day }) {
  const text = String(prompt || "").replace(/<[^>]+>/g, "").trim();
  const key = game + "|" + text;
  const row = el("div", "qf-rate");
  row.appendChild(el("span", "qf-rate-q", "Good question?"));
  const mk = (vote, emoji, label) => {
    const b = el("button", "qf-thumb", emoji);
    b.type = "button"; b.dataset.vote = String(vote);
    b.setAttribute("aria-label", label); b.setAttribute("aria-pressed", "false");
    b.addEventListener("click", () => {
      const votes = readVotes();
      if (votes[key] === vote) return;
      votes[key] = vote; writeVotes(votes);
      sync(vote, true);
      postPromptVote({ game, prompt: text, vote, day });
    });
    return b;
  };
  const up = mk(1, "👍", "Good question"), down = mk(-1, "👎", "Not a good question");
  const thanks = el("span", "qf-thanks muted", "");
  row.append(up, down, thanks);
  const sync = (v, fresh) => {
    [up, down].forEach((b) => { const on = +b.dataset.vote === v; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on ? "true" : "false"); });
    thanks.textContent = v ? (fresh ? "Thanks!" : "") : "";
  };
  sync(readVotes()[key] || 0, false);
  return row;
}

// Wire a "Next" button plus Enter/Space to advance, ignoring the keypress that
// submitted the answer. Returns a cleanup function.
export function nextKeys(btn, go) {
  const t0 = performance.now();
  let went = false;
  const once = () => { if (went) return; went = true; document.removeEventListener("keydown", onKey); go(); };
  const onKey = (e) => {
    if (!btn.isConnected) { document.removeEventListener("keydown", onKey); return; }
    if (performance.now() - t0 < 450 || e.repeat) return;
    if (e.key !== "Enter" && e.key !== " ") return;
    const a = document.activeElement;
    if (a && a !== btn && a !== document.body && /^(INPUT|TEXTAREA|SELECT|BUTTON|A|SUMMARY)$/.test(a.tagName)) return;
    e.preventDefault(); once();
  };
  document.addEventListener("keydown", onKey);
  btn.addEventListener("click", once);
  return () => document.removeEventListener("keydown", onKey);
}
