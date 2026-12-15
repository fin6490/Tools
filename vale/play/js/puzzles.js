// puzzles.js — two places on Meridian Road between the blocks: the launderette,
// where an old machine has its reels chained together, and the gas main behind
// the arcade, where the Daze comes from.
import { GLYPH } from "./glyphs.js?v=va2";
import { S } from "./sfx.js?v=va2";

const h = (html) => { const d = document.createElement("div"); d.innerHTML = html.trim(); return d.firstElementChild; };

// ---- the launderette: three reels, each drags the next round with it ----
const STRIPS = [["tide", "coin", "spark", "tide", "bone"], ["spark", "bone", "tide", "spark", "coin"], ["bone", "spark", "coin", "tide", "spark"]];
const START = [1, 4, 2], CREDITS = 6;
function launderette(el, done) {
  let off = [...START], left = CREDITS, over = false;
  el.innerHTML = "";
  const box = h(`<div class="ev"><h2>The launderette</h2>
    <p>Rows of dryers turning with nothing in them. In front of each one, a plastic chair, and in each chair someone asleep with their hand on a little machine. Their lips move. They're counting.</p>
    <p>The man at the end has your face. Older, greyer, the same scar through the eyebrow. He doesn't look up.</p>
    <p>In the corner there's an older machine, unplugged from the wall, still lit. Three reels. <b>THE GOLDEN GRID</b>. A tray with six tokens in it, and a note taped to the glass.</p>
    <div class="note">The reels are chained. Each one drags the next one round with it, and the last one drags the first. Coins across the middle and it pays out. — someone who got out</div>
    <div class="mini" id="mini"></div>
    <p class="ctr-line" style="text-align:center">Tokens: <b id="cred">${left}</b></p>
    <div class="row-btns"><button class="btn" id="reset">Start again</button><button class="btn ghost" id="skip">Leave it</button></div></div>`);
  el.append(box);
  const mini = box.querySelector("#mini");
  function draw() {
    mini.innerHTML = "";
    for (let i = 0; i < 3; i++) {
      const col = h(`<div><div class="mreel"></div><button class="btn small" style="width:100%;margin-top:6px">▼ Nudge</button></div>`);
      const reel = col.querySelector(".mreel");
      for (let r = -1; r <= 1; r++) {
        const m = STRIPS[i][(((off[i] + 1 + r) % 5) + 5) % 5];
        reel.append(h(`<div class="cell ${r ? "peek" : "mid"}"><div class="card ${m}"><div class="g">${GLYPH[m]}</div></div></div>`));
      }
      col.querySelector("button").disabled = over || left <= 0;
      col.querySelector("button").onclick = () => { if (left <= 0 || over) return; off[i]++; off[(i + 1) % 3]++; left--; S.nudge(); check(); };
      mini.append(col);
    }
    box.querySelector("#cred").textContent = left;
  }
  function check() {
    draw();
    if (off.every((o, i) => STRIPS[i][(o + 1) % 5] === "coin")) {
      over = true; S.blow();
      const win = h(`<div class="ev"><p><b>Three coins.</b> The Golden Grid lets out a sound like a fire alarm in a cathedral and spits a spring-loaded part into the tray. Every sleeper in the launderette twitches at once. The man with your face opens his eyes, looks straight at you, and says, very clearly: <i>"Don't let him keep you."</i> Then he's asleep again.</p>
        <p>You take the part. It's a <b>Loaded Spring</b>: one more nudge on every account. And £5 in tokens.</p><div class="row-btns"><button class="btn primary" id="go">Back out to the street</button></div></div>`);
      box.append(win); win.querySelector("#go").onclick = () => done({ rig: "spring", cash: 5, text: "Loaded Spring fitted. +£5." });
    } else if (left <= 0) S.bad();
  }
  box.querySelector("#reset").onclick = () => { if (over) return; off = [...START]; left = CREDITS; S.click(); draw(); };
  box.querySelector("#skip").onclick = () => done(null);
  draw();
}

// ---- the gas main: turn the pipes so the Daze goes into the river, not the street ----
// sides: N=1 E=2 S=4 W=8
const rot = (m) => ((m << 1) | (m >> 3)) & 15;
const SOLVED = [
  [10, 12, 6, 3],
  [5, 3, 12, 9],
  [7, 6, 5, 10],
  [3, 10, 3, 10],
];
function gasmain(el, done) {
  // the true path: (0,0) W-E, (0,1) W-S, (1,1) N-E, (1,2) W-S, (2,2) N-S, (3,2) N-E, (3,3) W-E
  const tiles = SOLVED.map((row) => row.slice());
  tiles[0][0] = 10; tiles[0][1] = 12; tiles[1][1] = 3; tiles[1][2] = 12; tiles[2][2] = 5; tiles[3][2] = 3; tiles[3][3] = 10;
  // scramble every tile by a few quarter turns (never left solved)
  const turns = [[1, 2, 3, 1], [2, 3, 1, 2], [3, 1, 2, 2], [1, 2, 1, 3]];
  const cur = tiles.map((row, r) => row.map((m, c) => { let x = m; for (let k = 0; k < turns[r][c]; k++) x = rot(x); return x; }));
  let over = false;
  el.innerHTML = "";
  const box = h(`<div class="ev"><h2>The gas main</h2>
    <p>Behind the arcade, a brick hut with the door kicked in. Inside, pipes. The air is sweet and thick and you breathe through your sleeve. A brass plate on the wall: <b>VALE UTILITIES · MERIDIAN ROAD · AMBIENT MIX 4%</b>.</p>
    <p>The gas comes in at the top on the left. There's an old outfall on the bottom right that goes down to the river. Someone has turned every joint the wrong way.</p>
    <div class="pipes" id="pipes" style="margin-top:24px;margin-bottom:24px"></div>
    <p style="text-align:center;font-size:12px;color:var(--muted)">Tap a pipe to turn it.</p>
    <div class="row-btns"><button class="btn ghost" id="skip">Leave it, and hold your breath</button></div></div>`);
  el.append(box);
  const grid = box.querySelector("#pipes");
  const svg = (m) => `<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="5" fill="#8fd16a"/>${m & 1 ? '<rect x="16" y="0" width="8" height="22" fill="#8fd16a"/>' : ""}${m & 2 ? '<rect x="18" y="16" width="22" height="8" fill="#8fd16a"/>' : ""}${m & 4 ? '<rect x="16" y="18" width="8" height="22" fill="#8fd16a"/>' : ""}${m & 8 ? '<rect x="0" y="16" width="22" height="8" fill="#8fd16a"/>' : ""}</svg>`;
  function flows() {
    // from the inlet on the west of (0,0) to the outfall on the east of (3,3)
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
    grid.innerHTML = `<span class="src">GAS IN ↘</span><span class="out">↗ OUT TO THE RIVER</span>`;
    cur.forEach((row, r) => row.forEach((m, c) => {
      const b = document.createElement("button"); b.innerHTML = svg(m); b.setAttribute("aria-label", `pipe ${r + 1},${c + 1}`);
      b.onclick = () => { if (over) return; cur[r][c] = rot(cur[r][c]); S.click(); draw(); if (flows()) win(); };
      grid.append(b);
    }));
  }
  function win() {
    over = true; S.gas(); S.blow();
    const w = h(`<div class="ev"><p><b>The pipes groan and the hiss changes note.</b> Somewhere under your feet, the gas goes down into the river instead of up through the gratings. Out on the street, the sweetness starts to thin.</p>
      <p>The Daze takes <b>1 more</b> to get to you, for the rest of Meridian Road. On a hook by the door, someone's left £4 and a pair of goggles. You take the money.</p><div class="row-btns"><button class="btn primary" id="go">Back out to the street</button></div></div>`);
    box.append(w); w.querySelector("#go").onclick = () => done({ mask: 1, cash: 4, text: "The gas is off. Daze takes 1 more to reach you. +£4." });
  }
  box.querySelector("#skip").onclick = () => done(null);
  draw();
}

export function runEvent(id, el, done) {
  if (id === "launderette") return launderette(el, done);
  if (id === "gasmain") return gasmain(el, done);
  done(null);
}
export const _test = { STRIPS, START, CREDITS, SOLVED, rot };
