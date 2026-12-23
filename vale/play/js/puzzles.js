// puzzles.js — two panels on the intake floor: the fuse panel in Incubation,
// whose breaker dials are chained together, and the gas valves in
// Decontamination, where the ambient mix comes from.
import { S } from "./sfx.js?v=ve0";

const h = (html) => { const d = document.createElement("div"); d.innerHTML = html.trim(); return d.firstElementChild; };

// ---- the fuse panel: three dials, each drags the next one round with it ----
const MARKS = { on: "\uE002", off: "○", fault: "✕", earth: "⏚" };
const STRIPS = [["on", "off", "fault", "on", "earth"], ["fault", "earth", "on", "fault", "off"], ["earth", "fault", "off", "on", "fault"]];
const START = [1, 4, 2], TURNS = 6;
function fusePanel(el, done) {
  let off = [...START], left = TURNS, over = false;
  el.innerHTML = "";
  const box = h(`<div class="ev"><h2>The fuse panel</h2>
    <p>A grey steel box by the door of Incubation, its cover hanging off. Inside, three big rotary breakers, and a diagram somebody drew on the inside of the cover in marker.</p>
    <div class="note">The breakers are linked. Turn one and it turns the next one along with it, and the last one turns the first. All three on \uE002 and the incubators come back. You get six turns before it trips and resets.</div>
    <div class="mini" id="mini"></div>
    <p class="ctr-line" style="text-align:center">Turns left: <b id="cred">${left}</b></p>
    <div class="row-btns"><button class="btn ghost" id="reset">Reset the panel</button><button class="btn ghost" id="skip">Leave it</button></div></div>`);
  el.append(box);
  const mini = box.querySelector("#mini");
  function draw() {
    mini.innerHTML = "";
    for (let i = 0; i < 3; i++) {
      const col = h(`<div><div class="mreel"></div><button class="btn small" style="width:100%;margin-top:6px">↻ Turn</button></div>`);
      const reel = col.querySelector(".mreel");
      for (let r = -1; r <= 1; r++) {
        const m = STRIPS[i][(((off[i] + 1 + r) % 5) + 5) % 5];
        reel.append(h(`<div class="cell ${r ? "peek" : "mid"}"><div class="dial d-${m}">${MARKS[m]}</div></div>`));
      }
      col.querySelector("button").disabled = over || left <= 0;
      col.querySelector("button").onclick = () => { if (left <= 0 || over) return; off[i]++; off[(i + 1) % 3]++; left--; S.nudge(); check(); };
      mini.append(col);
    }
    box.querySelector("#cred").textContent = left;
  }
  function check() {
    draw();
    if (off.every((o, i) => STRIPS[i][(o + 1) % 5] === "on")) {
      over = true; S.blow();
      const win = h(`<div class="ev"><p><b>Three \uE002.</b> Something heavy clunks behind the wall. The brood tanks light amber, one after another, and in the cloning vat the water turns clear. The thing floating in it opens its eyes. It has your face. It closes them again.</p>
        <p>Taped inside the cover: two spare <b>power cells</b>. You take them.</p><div class="row-btns"><button class="btn primary" id="go">Back</button></div></div>`);
      box.append(win); win.querySelector("#go").onclick = () => done({ cells: 2, power: true, text: "Incubation has power. +2 power cells." });
    } else if (left <= 0) S.bad();
  }
  box.querySelector("#reset").onclick = () => { if (over) return; off = [...START]; left = TURNS; S.click(); draw(); };
  box.querySelector("#skip").onclick = () => done(null);
  draw();
}

// ---- the gas valves: turn the pipes so the ambient mix goes into the scrubber vent ----
// sides: N=1 E=2 S=4 W=8
const rot = (m) => ((m << 1) | (m >> 3)) & 15;
const SOLVED = [
  [10, 12, 6, 3],
  [5, 3, 12, 9],
  [7, 6, 5, 10],
  [3, 10, 3, 10],
];
function gasValves(el, done) {
  const tiles = SOLVED.map((row) => row.slice());
  tiles[0][0] = 10; tiles[0][1] = 12; tiles[1][1] = 3; tiles[1][2] = 12; tiles[2][2] = 5; tiles[3][2] = 3; tiles[3][3] = 10;
  const turns = [[1, 2, 3, 1], [2, 3, 1, 2], [3, 1, 2, 2], [1, 2, 1, 3]];
  const cur = tiles.map((row, r) => row.map((m, c) => { let x = m; for (let k = 0; k < turns[r][c]; k++) x = rot(x); return x; }));
  let over = false;
  el.innerHTML = "";
  const box = h(`<div class="ev"><h2>The gas valves</h2>
    <p>Behind a panel in Decontamination: pipes, sweating, and a brass plate. <b>AMBIENT MIX · SUBJECT HOUSING 1–40 · 4%</b>. It's what's in the air in every bedsit on the corridor. It's what's been in your air.</p>
    <p>The mix comes in at the top on the left. There's a scrubber vent on the bottom right that burns it off. Someone has turned every joint the wrong way, on purpose.</p>
    <div class="pipes" id="pipes" style="margin-top:24px;margin-bottom:24px"></div>
    <p style="text-align:center;font-size:12px;color:var(--muted)">Tap a pipe to turn it.</p>
    <div class="row-btns"><button class="btn ghost" id="skip">Leave it, and hold your breath</button></div></div>`);
  el.append(box);
  const grid = box.querySelector("#pipes");
  const svg = (m) => `<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="5" fill="#8fd16a"/>${m & 1 ? '<rect x="16" y="0" width="8" height="22" fill="#8fd16a"/>' : ""}${m & 2 ? '<rect x="18" y="16" width="22" height="8" fill="#8fd16a"/>' : ""}${m & 4 ? '<rect x="16" y="18" width="8" height="22" fill="#8fd16a"/>' : ""}${m & 8 ? '<rect x="0" y="16" width="22" height="8" fill="#8fd16a"/>' : ""}</svg>`;
  function flows() {
    if (!(cur[0][0] & 8)) return false;
    const seen = new Set(["0,0"]), q = [[0, 0]];
    const D = [[1, -1, 0, 4], [2, 0, 1, 8], [4, 1, 0, 1], [8, 0, -1, 2]];
    while (q.length) {
      const [r, c] = q.shift();
      if (r === 3 && c === 3 && cur[3][3] & 2) return true;
      for (const [b, dr, dc, back] of D) {
        const nr = r + dr, nc = c + dc;
        if (!(cur[r][c] & b) || nr < 0 || nc < 0 || nr > 3 || nc > 3 || !(cur[nr][nc] & back) || seen.has(nr + "," + nc)) continue;
        seen.add(nr + "," + nc); q.push([nr, nc]);
      }
    }
    return false;
  }
  function draw() {
    grid.innerHTML = `<span class="src">MIX IN ↘</span><span class="out">↗ TO THE SCRUBBER</span>`;
    cur.forEach((row, r) => row.forEach((m, c) => {
      const b = document.createElement("button"); b.innerHTML = svg(m); b.setAttribute("aria-label", `pipe ${r + 1},${c + 1}`);
      b.onclick = () => { if (over) return; cur[r][c] = rot(cur[r][c]); S.click(); draw(); if (flows()) win(); };
      grid.append(b);
    }));
  }
  function win() {
    over = true; S.gas(); S.blow();
    const w = h(`<div class="ev"><p><b>The pipes groan and the hiss changes note.</b> The mix goes into the scrubber and burns blue. Down the corridor, in forty bedsits, the air thins out. Behind one of the doors, someone starts to cough, and wakes up.</p>
      <p>You breathe in properly for the first time in years. Your chest opens. <b>+5 most Body</b>, and you heal. In a locker by the valves: a <b>Coagulant</b>.</p><div class="row-btns"><button class="btn primary" id="go">Back</button></div></div>`);
    box.append(w); w.querySelector("#go").onclick = () => done({ body: 5, serum: "coagulant", text: "+5 most Body. A Coagulant." });
  }
  box.querySelector("#skip").onclick = () => done(null);
  draw();
}

export function runEvent(id, el, done) {
  if (id === "fuse") return fusePanel(el, done);
  if (id === "gas") return gasValves(el, done);
  done(null);
}
export const _test = { STRIPS, START, TURNS, SOLVED, rot };
