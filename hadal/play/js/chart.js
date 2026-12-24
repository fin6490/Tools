// chart.js — between exercises the felt is covered by a transit chart of the
// Shelf. A little bathysphere marks where you are; you choose the next node.
// The same table is used for the stations on the chart: cards are spread out,
// lifted, moved into chambers, crushed, grafted and fused here.
/* global THREE */
import { W, tween, lerp, ease } from "./world.js?v=n0q";
import { paintCard, newCardCanvas, cardBack, toTex, TEX } from "./tex.js?v=n0q";
import { drawIcon, drawText, drawTextC, drawTextR, textWidth } from "./font.js?v=n0q";
import { actOf, nodeInfo, rowsOf, depthOf, reachable, nextNodes, levelOf, levelsOf, unseen } from "./run.js?v=n0q";

const TOP = 0.74, FZ = -0.04, FS = 1.06;   // the felt: height, centre z, size
const CW = 0.2, CH = 0.278;
const PX = 512, RES = 3;   // drawn in 512ths, at three times the detail
const C = { open: false, picks: [], rings: [] };

function mat(o) { return new THREE.MeshLambertMaterial(o); }
const metal = (color) => W.metal(color);
function pickable(m, data) { m.userData = data; W.pickables.push(m); return m; }
function unpick(m) { const i = W.pickables.indexOf(m); if (i >= 0) W.pickables.splice(i, 1); }

// ---------- the chart ----------
export function buildChart() {
  C.cv = document.createElement("canvas"); C.cv.width = C.cv.height = PX * RES;
  C.tex = toTex(C.cv);
  C.group = new THREE.Group();
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(FS, FS), mat({ map: C.tex }));
  sheet.rotation.x = -Math.PI / 2; sheet.position.set(0, TOP + 0.003, FZ);
  C.group.add(sheet);
  // the bathysphere: a little iron ball with an amber porthole
  const tok = new THREE.Group();
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.026, 32, 20), metal(0xa0702c));
  ball.position.y = 0.028;
  const port = new THREE.Mesh(new THREE.CircleGeometry(0.011, 28), new THREE.MeshBasicMaterial({ color: 0xffc85a }));
  port.position.set(0, 0.032, 0.025);
  const fin = new THREE.Mesh(new THREE.TorusGeometry(0.008, 0.0022, 8, 20), metal(0x9a9484));
  fin.position.set(0, 0.058, -0.004);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.004, 10, 36), metal(0x6a4a20));
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.004;
  tok.add(ball, port, fin, ring);
  C.token = tok; C.group.add(tok);
  C.group.visible = false;
  W.scene.add(C.group);
}

// layout, in canvas pixels: a header, ten rows, a legend
const HEAD = 34, ROW0 = 56, ROWLAST = 404, LEG = 440;
const laneX = (lane) => 120 + lane * 64;
let ROWH = 38;
const rowY = (row) => Math.round(ROW0 + row * ROWH);
const toWorld = (cx, cy) => new THREE.Vector3((cx / PX - 0.5) * FS, TOP + 0.004, FZ + (cy / PX - 0.5) * FS);

function pline(g, x0, y0, x1, y1, col, { dash = 0, w = 1 } = {}) {
  g.save(); g.strokeStyle = col; g.lineWidth = w; g.lineCap = "round"; if (dash) g.setLineDash([dash, dash * 1.6]);
  g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.restore();
}
function disc(g, x, y, rad, fill, rim, rimW = 2) {
  g.save(); g.shadowColor = "rgba(50,30,8,.35)"; g.shadowBlur = 9; g.shadowOffsetY = 3; g.fillStyle = fill; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill(); g.restore();
  g.strokeStyle = rim; g.lineWidth = rimW; g.beginPath(); g.arc(x, y, rad - rimW / 2, 0, 7); g.stroke();
  if (rimW > 1) { g.lineWidth = 0.6; g.beginPath(); g.arc(x, y, rad - rimW - 1.6, 0, 7); g.stroke(); }
}

const ICON_OF = { bench: "n_bench", secret: "n_secret", battle: "n_battle", elite: "n_elite", trawl: "n_trawl", graft: "n_graft", pressure: "n_pressure", brood: "n_brood", chute: "n_chute", splice: "n_splice", furnace: "n_furnace", wreck: "n_wreck", air: "n_air", echo: "n_echo", mutate: "n_mutate", moult: "n_moult", clone: "n_clone", boss: "n_boss", gate: "n_elite", start: "n_start" };
const POD_LEGEND = [["battle", "exercise"], ["bench", "workbench"], ["trawl", "find"], ["mutate", "mutate"], ["secret", "door"], ["air", "air"], ["boss", "boss"]];
const LEGEND = [["battle", "fight"], ["elite", "hunt"], ["trawl", "trawl"], ["wreck", "wreck"], ["echo", "echo"], ["air", "air"], ["pressure", "press"], ["graft", "graft"], ["brood", "brood"], ["chute", "chute"], ["splice", "splice"], ["furnace", "burn"], ["mutate", "mutate"], ["moult", "moult"], ["clone", "clone"]]; // the boss is named on the chart itself
// Each act's chart is drawn on its own paper.
const PAPERS = { nursery: "#e4dccf", chapel: "#e6d6b8", larder: "#d6e0e6", copies: "#dcdcd6", core: "#e0c8c0", shelf: "#dcd3b6", slope: "#d0d4c6", vents: "#e2cdae", city: "#cdd2bc", trench: "#d2c0b4" };
let PAPER = PAPERS.shelf;
const INK = "#1f2c33", FADED = "#aaa38a", AMBER = "#a8641a", RED = "#7a1a12";
// Each kind of stop has its own ink, so a route reads at a glance.
const TINT = { bench: "#5a3a1a", secret: "#5a1a2a", battle: "#1f2c33", elite: "#7a1a12", trawl: "#1f4a5a", wreck: "#5a4a1a", echo: "#4a2a5a", air: "#1f5a4a", pressure: "#5a2a1a", graft: "#2a5a2a", brood: "#5a1a4a", chute: "#3a3a3a", splice: "#4a3a6a", furnace: "#8a3a12", mutate: "#2a6a4a", moult: "#6a5a2a", clone: "#2a4a6a", boss: "#7a1a12", gate: "#7a1a12", start: "#1f2c33" };

export function drawChart(run) {
  const g = C.cv.getContext("2d");
  g.setTransform(RES, 0, 0, RES, 0, 0);
  const act = actOf(run);
  PAPER = PAPERS[act.key] || PAPERS.shelf;
  const ROWS = rowsOf(run);
  ROWH = (ROWLAST - ROW0) / (ROWS - 1);
  // paper, foxing and depth contours
  g.fillStyle = PAPER; g.fillRect(0, 0, PX, PX);
  let s = run.seed + run.act * 101;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 5200; i++) { const x = rnd() * PX, y = rnd() * PX, t = rnd() * 6.3, l = 1 + rnd() * 5; g.strokeStyle = rnd() < 0.5 ? "rgba(80,55,25,.09)" : "rgba(255,255,240,.16)"; g.lineWidth = 0.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(t) * l, y + Math.sin(t) * l); g.stroke(); }
  // the sea bed: contour lines, crowding where it's steep
  g.lineWidth = 0.8;
  for (let k = 0; k < 24; k++) {
    const base = 44 + k * 17 + rnd() * 9, amp = 5 + rnd() * 11, ph = rnd() * 6, f = 0.012 + rnd() * 0.012; g.strokeStyle = k % 4 ? "rgba(50,90,112,.20)" : "rgba(50,90,112,.40)";
    g.beginPath(); for (let x = 0; x <= PX; x += 4) g.lineTo(x, base + Math.sin(x * f + ph) * amp + Math.sin(x * f * 2.7 + ph * 2) * amp * 0.35); g.stroke();
  }
  // folds, a ring from somebody's mug, and edges gone brown
  for (const q of [PX / 3, (PX * 2) / 3]) { const v = g.createLinearGradient(q - 5, 0, q + 5, 0); v.addColorStop(0, "rgba(70,45,15,0)"); v.addColorStop(0.48, "rgba(70,45,15,.16)"); v.addColorStop(0.52, "rgba(255,250,230,.32)"); v.addColorStop(1, "rgba(255,250,230,0)"); g.fillStyle = v; g.fillRect(q - 5, 0, 10, PX); g.save(); g.translate(0, q); g.rotate(-Math.PI / 2); g.translate(-PX, -q); g.fillRect(q - 5, 0, 10, 0); g.restore(); }
  { const x = 380 + rnd() * 70, y = 90 + rnd() * 240; for (let i = 0; i < 3; i++) { g.strokeStyle = `rgba(96,58,20,${0.1 + rnd() * 0.08})`; g.lineWidth = 1.5 + rnd() * 3; g.beginPath(); g.arc(x + rnd(), y + rnd(), 34 + rnd() * 1.5, rnd() * 6, 4 + rnd() * 6); g.stroke(); } }
  { const v = g.createRadialGradient(PX / 2, PX / 2, PX * 0.38, PX / 2, PX / 2, PX * 0.74); v.addColorStop(0, "rgba(90,55,15,0)"); v.addColorStop(1, "rgba(80,46,12,.55)"); g.fillStyle = v; g.fillRect(0, 0, PX, PX); }
  // header
  g.fillStyle = "rgba(31,44,51,.08)"; g.fillRect(0, 0, PX, HEAD);
  drawText(g, run.pod ? `POD ${act.num}` : `ACT ${run.act + 1}`, 10, 10, AMBER, 2);
  drawTextC(g, (act.short || act.name).toUpperCase(), PX / 2, 10, INK, 2);
  if (levelsOf(run) > 1) drawTextR(g, `LEVEL ${levelOf(run) + 1}/${levelsOf(run)}`, PX - 10, 10, RED, 2);
  else drawTextR(g, `${depthOf(run, 0)}-${depthOf(run, ROWS - 1)}M`, PX - 10, 10, "rgba(31,44,51,.6)", 2);
  g.fillStyle = INK; g.fillRect(0, HEAD, PX, 2);
  // depth marks down the left edge
  for (let r = 0; r < ROWS; r++) { const y = rowY(r); drawText(g, `${depthOf(run, r)}`, 8, y - 7, "rgba(31,44,51,.5)", 2); g.fillStyle = "rgba(31,44,51,.25)"; g.fillRect(70, y, 14, 2); }
  const visited = new Set(run.visited.map(([r, l]) => r + ":" + l));
  const reach = reachable(run);
  // routes
  run.map.edges.forEach((edges, r) => {
    for (const [a, b] of edges) {
      const done = visited.has(r + ":" + a) && visited.has(r + 1 + ":" + b);
      const open = reach.has(r + ":" + a) && reach.has(r + 1 + ":" + b) && r >= run.row;
      const x0 = laneX(a), y0 = rowY(r), x1 = laneX(b), y1 = rowY(r + 1);
      if (done) pline(g, x0, y0, x1, y1, AMBER, { w: 4 });
      else if (open) pline(g, x0, y0, x1, y1, INK, { dash: 4, w: 2 });
      else pline(g, x0, y0, x1, y1, "rgba(31,44,51,.22)", { dash: 3, w: 2 });
    }
  });
  // where you can go next: an amber halo
  for (const n of nextNodes(run)) {
    const x = laneX(n.lane), y = rowY(n.row);
    const v = g.createRadialGradient(x, y, 12, x, y, 27); v.addColorStop(0, "rgba(240,160,40,.75)"); v.addColorStop(1, "rgba(240,160,40,0)"); g.fillStyle = v; g.fillRect(x - 28, y - 28, 56, 56);
    g.strokeStyle = AMBER; g.lineWidth = 2.4; g.beginPath(); g.arc(x, y, 18.5, 0, 7); g.stroke();
  }
  // stops
  run.map.rows.forEach((row, r) => {
    for (const n of row) {
      const x = laneX(n.lane), y = rowY(r), key = r + ":" + n.lane;
      const been = visited.has(key);
      const live = reach.has(key) && !(r === run.row && n.lane === run.lane);
      const boss = n.type === "boss" || n.type === "gate";
      const rad = boss ? 17 : 14;
      const col = live || boss ? TINT[n.type] : FADED;
      disc(g, x, y, rad, live || boss ? (boss ? "#ead9b0" : "#f2ead0") : "#d4cbad", col, live ? 2 : 1);
      drawIcon(g, ICON_OF[n.type], x - 11, y - 11, col, 2);
      if (been && r < run.row) { pline(g, x - 9, y - 9, x + 9, y + 9, AMBER, { w: 3 }); pline(g, x + 9, y - 9, x - 9, y + 9, AMBER, { w: 3 }); }
    }
  });
  // the boss is named beside its stop, clear of the routes and the key below
  if (!unseen(run, run.map.rows[ROWS - 1]?.[0] || { type: "boss" })) { const b = run.map.rows[ROWS - 1]?.[0], bx = laneX(b ? b.lane : 2), name = nodeInfo(run, { type: b?.type || "boss" }).name.toUpperCase();
    const w = textWidth(name, 2), right = bx + 26 + w <= PX - 6;
    drawText(g, name, right ? bx + 26 : bx - 26 - w, rowY(ROWS - 1) - 6, RED, 2); }
  // legend
  g.fillStyle = "rgba(31,44,51,.08)"; g.fillRect(0, LEG - 8, PX, PX - LEG + 8);
  g.fillStyle = INK; g.fillRect(0, LEG - 8, PX, 2);
  // the key: each entry as wide as its word, wrapping onto a new line when the paper runs out
  let cx = 8, cy = LEG;
  // a pod's key lists only what's on its chart
  const onChart = new Set(run.map.rows.flat().map((n) => n.type));
  const podKey = [...POD_LEGEND.filter(([t]) => t !== "boss"), ...LEGEND.filter(([t]) => !POD_LEGEND.some(([u]) => u === t))].filter(([t]) => onChart.has(t));
  for (const [t, word] of run.pod ? [...podKey, onChart.has("gate") ? ["gate", "guard"] : ["boss", "boss"]] : LEGEND) {
    const w = 28 + textWidth(word, 2);
    if (cx + w > PX - 6) { cx = 8; cy += 24; }
    drawIcon(g, ICON_OF[t], cx, cy, TINT[t], 2);
    drawText(g, word, cx + 28, cy + 4, INK, 2);
    cx += w + 12;
  }
  C.tex.needsUpdate = true;
}

function nodeWorld(run, row, lane) { return toWorld(laneX(lane), rowY(row)); }

function clearPicks() {
  for (const m of C.picks) { unpick(m); C.group.remove(m); m.geometry.dispose(); }
  for (const m of C.rings) { C.group.remove(m); m.geometry.dispose(); }
  C.picks = []; C.rings = [];
}

// The nodes you can go to next get a pick target and a pulsing ring.
function armNext(run, next) {
  clearPicks();
  for (const n of next) {
    const p = nodeWorld(run, n.row, n.lane);
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.02, 12), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.copy(p);
    pickable(hit, { kind: "node", lane: n.lane, node: n });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.005, 4, 18), new THREE.MeshBasicMaterial({ color: 0xffb84a }));
    ring.rotation.x = -Math.PI / 2; ring.position.copy(p); ring.position.y += 0.003;
    C.group.add(hit, ring); C.picks.push(hit); C.rings.push(ring);
  }
}

export function showChart(run, next) {
  C.open = true; C.token.visible = true;
  C.group.visible = true;
  drawChart(run);
  C.token.position.copy(nodeWorld(run, run.row, run.lane));
  armNext(run, next);
}
// The Corridor behind the hatch: a row of round doors, drawn on the same paper.
// doors: [{ num, short, state: "cleared" | "open" | "sealed" }]
export function showCorridor(doors) {
  C.open = true; C.group.visible = true; clearPicks(); C.token.visible = false;
  const g = C.cv.getContext("2d"); g.imageSmoothingEnabled = false;
  g.fillStyle = "#d8d2c4"; g.fillRect(0, 0, PX, PX);
  let s = 77; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 1600; i++) { g.fillStyle = rnd() < 0.5 ? "rgba(80,60,30,.07)" : "rgba(255,255,240,.12)"; g.fillRect(Math.floor(rnd() * PX), Math.floor(rnd() * PX), 2, 2); }
  g.fillStyle = "rgba(31,44,51,.08)"; g.fillRect(0, 0, PX, HEAD);
  drawTextC(g, "THE CORRIDOR", PX / 2, 10, INK, 2);
  g.fillStyle = INK; g.fillRect(0, HEAD, PX, 2);
  // the corridor itself, running away from the hatch
  g.fillStyle = "rgba(31,44,51,.12)"; g.fillRect(PX / 2 - 40, HEAD + 2, 80, PX - HEAD - 60);
  pline(g, PX / 2 - 40, HEAD + 2, PX / 2 - 40, PX - 58, INK, { w: 2 }); pline(g, PX / 2 + 40, HEAD + 2, PX / 2 + 40, PX - 58, INK, { w: 2 });
  drawTextC(g, "HATCH 7", PX / 2, PX - 48, AMBER, 2);
  doors.forEach((d, i) => {
    const left = i % 2 === 0, y = PX - 110 - i * 72, x = left ? PX / 2 - 92 : PX / 2 + 92;
    const col = d.state === "sealed" ? FADED : d.state === "cleared" ? AMBER : INK;
    disc(g, x, y, 26, d.state === "open" ? "#f2ead0" : "#d4cbad", col, d.state === "open" ? 3 : 2);
    drawTextC(g, String(d.num), x, y - 7, col, 2);
    const lx = left ? 14 : PX - 14, label = d.short.toUpperCase();
    (left ? drawText : drawTextR)(g, label, lx, y - 22, col, 2);
    (left ? drawText : drawTextR)(g, d.state === "cleared" ? "DONE" : d.state === "open" ? "OPEN" : "SEALED", lx, y + 4, d.state === "open" ? RED : col, 2);
    if (d.state === "open") for (let a = 0; a < 64; a++) { const t = (a / 64) * Math.PI * 2; g.fillStyle = AMBER; g.fillRect(Math.round(x + Math.cos(t) * 33) - 1, Math.round(y + Math.sin(t) * 33) - 1, 3, 3); }
  });
  C.tex.needsUpdate = true;
}
export function hideChart() { C.open = false; C.group.visible = false; clearPicks(); }
export const chartOpen = () => C.open;

// Hop the token to the node just chosen (run.row is already the new row).
export async function advance(run, fromLane, next) {
  clearPicks();
  const p0 = nodeWorld(run, run.row - 1, fromLane), p1 = nodeWorld(run, run.row, run.lane);
  await tween(620, (k) => { C.token.position.lerpVectors(p0, p1, k); C.token.position.y += Math.sin(k * Math.PI) * 0.05; }, ease.inOut);
  drawChart(run);
  if (next) armNext(run, next);
}

export function frame(now) {
  for (const r of C.rings) { const s = 1 + Math.sin(now * 0.006) * 0.15; r.scale.set(s, s, s); }
  if (C.open && C.token) C.token.rotation.y = Math.sin(now * 0.001) * 0.3;
}

// ---------- cards laid out on the table ----------
let BACK;
const spread = new Map(); // uid → rec
function cardMesh(card, { foe = false } = {}) {
  BACK ||= cardBack();
  const cv = newCardCanvas(); paintCard(cv, card, { foe });
  const tex = toTex(cv);
  const g = new THREE.Group();
  const faceMat = mat({ map: tex });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(CW, CH), faceMat);
  face.rotation.x = -Math.PI / 2; face.position.y = 0.0016;
  const back = new THREE.Mesh(new THREE.PlaneGeometry(CW, CH), mat({ map: BACK }));
  back.rotation.x = Math.PI / 2; back.position.y = -0.0016;
  const edge = new THREE.Mesh(new THREE.BoxGeometry(CW, 0.003, CH), mat({ color: 0xbdb39a }));
  g.add(face, back, edge);
  const rec = { uid: card.uid, card, group: g, cv, tex, faceMat, meshes: [face, back, edge], home: null, scale: 1 };
  for (const m of rec.meshes) pickable(m, { kind: "spread", uid: card.uid });
  return rec;
}

// Positions for n cards in a grid on the felt, nearest rows to you.
export function gridLayout(n, { zTop = -0.3, zBottom = 0.44, maxScale = 0.75, width = 1.02 } = {}) {
  // as many columns as make the cards biggest in the space there is
  let cols = 1, scale = 0;
  for (let c = 1; c <= Math.max(1, n); c++) {
    const rws = Math.ceil(n / c), sc = Math.min(maxScale, width / (c * CW * 1.08), (zBottom - zTop) / (rws * CH * 1.06));
    if (sc > scale + 1e-6) { scale = sc; cols = c; }
  }
  const rows = Math.ceil(n / cols);
  const dx = CW * scale * 1.08, dz = CH * scale * 1.06;
  const out = [];
  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / cols), c = i % cols;
    const inRow = Math.min(cols, n - r * cols);
    out.push({ x: (c - (inRow - 1) / 2) * dx, z: zBottom - (rows - r - 0.5) * dz, scale });
  }
  return out;
}

export async function spreadCards(cards, places, { from = new THREE.Vector3(0.6, TOP + 0.05, 0.2), stagger = 45, foe = false } = {}) {
  // a card dealt again replaces the one already out, so nothing is left behind on the table
  for (const card of cards) { const old = spread.get(card.uid); if (old) disposeRec(old); }
  const jobs = cards.map((card, i) => {
    const rec = cardMesh(card, { foe });
    spread.set(card.uid, rec);
    const pl = places[i];
    rec.home = new THREE.Vector3(pl.x, TOP + 0.004 + i * 0.0003, pl.z); rec.scale = pl.scale;
    rec.group.position.copy(from); rec.group.scale.setScalar(pl.scale * 0.8);
    rec.group.rotation.set(0, 0, Math.PI);
    W.scene.add(rec.group);
    return new Promise((res) => setTimeout(res, i * stagger)).then(() => flyRec(rec, rec.home, pl.scale, 380, 0.08, 0));
  });
  await Promise.all(jobs);
}

function flyRec(rec, pos, scale, ms = 320, arc = 0.05, rz = 0) {
  const g = rec.group, p0 = g.position.clone(), s0 = g.scale.x, r0 = g.rotation.z, rx0 = g.rotation.x;
  return tween(ms, (k) => {
    g.position.lerpVectors(p0, pos, k); g.position.y += Math.sin(k * Math.PI) * arc;
    g.scale.setScalar(lerp(s0, scale, k)); g.rotation.z = lerp(r0, rz, k); g.rotation.x = lerp(rx0, 0, k);
  }, ease.inOut);
}

export const spreadRec = (uid) => spread.get(uid);
export const spreadOpen = () => spread.size > 0;

export function lift(uid, on) {
  const rec = spread.get(uid); if (!rec || !rec.home) return;
  const g = rec.group, y0 = g.position.y, y1 = rec.home.y + (on ? 0.05 : 0);
  tween(160, (k) => { g.position.y = lerp(y0, y1, k); });
}
export function dim(pred) {
  for (const rec of spread.values()) rec.faceMat.color.setScalar(pred(rec.card) ? 0.42 : 1);
}
export async function moveTo(uid, x, z, scale = 1) {
  const rec = spread.get(uid); if (!rec) return;
  rec.home = new THREE.Vector3(x, TOP + 0.006, z); rec.scale = scale;
  await flyRec(rec, rec.home, scale, 420, 0.1);
}
export function repaint(uid, card) {
  const rec = spread.get(uid); if (!rec) return;
  rec.card = card; paintCard(rec.cv, card); rec.tex.needsUpdate = true;
}
export async function shake(uid, amount = 0.01, ms = 500) {
  const rec = spread.get(uid); if (!rec) return;
  const g = rec.group, x0 = g.position.x;
  await tween(ms, (k) => { g.position.x = x0 + Math.sin(k * 60) * amount * (1 - k * 0.5); g.scale.setScalar(rec.scale * (1 - Math.sin(k * Math.PI) * 0.06)); });
  g.position.x = x0;
}
export async function glow(uid, rgb = [1.6, 1.3, 0.6], ms = 600) {
  const rec = spread.get(uid); if (!rec) return;
  const m = rec.faceMat;
  await tween(ms, (k) => { const t = Math.sin(k * Math.PI); m.color.setRGB(lerp(1, rgb[0], t), lerp(1, rgb[1], t), lerp(1, rgb[2], t)); });
  m.color.setScalar(1);
}
// Crushed, burned or thrown away: the card crumples and is gone.
export async function destroy(uid, how = "crush") {
  const rec = spread.get(uid); if (!rec) return;
  const g = rec.group, p0 = g.position.clone(), s0 = g.scale.x;
  rec.faceMat.transparent = true;
  if (how === "crush") await tween(520, (k) => { g.scale.set(s0 * (1 - k * 0.9), s0, s0 * (1 - k * 0.6)); g.rotation.y = k * 0.8; rec.faceMat.color.setRGB(1 - k * 0.6, 1 - k * 0.7, 1 - k * 0.7); }, ease.inOut);
  else if (how === "drop") await tween(600, (k) => { g.position.set(p0.x + k * 0.5, p0.y + Math.sin(k * Math.PI) * 0.1 - k * k * 0.8, p0.z + k * 0.3); g.rotation.z = k * 3; });
  else await tween(600, (k) => { rec.faceMat.opacity = 1 - k; g.position.y = p0.y + k * 0.08; rec.faceMat.color.setRGB(1.5, 1 - k * 0.5, 0.4); });
  disposeRec(rec);
}
// Send a card into the deck stack (taken) or away (left behind).
export async function stow(uid, to = new THREE.Vector3(0.6, TOP + 0.1, 0.2)) {
  const rec = spread.get(uid); if (!rec) return;
  await flyRec(rec, to, rec.scale * 0.8, 420, 0.12, Math.PI);
  disposeRec(rec);
}
function disposeRec(rec) {
  rec.group.parent?.remove(rec.group);
  for (const m of rec.meshes) { unpick(m); m.geometry.dispose(); }
  rec.tex.dispose();
  if (spread.get(rec.uid) === rec) spread.delete(rec.uid);
}
export async function clearSpread(to) {
  const jobs = [...spread.values()].map((rec, i) => new Promise((r) => setTimeout(r, i * 25)).then(() => (to ? stow(rec.uid, to) : stow(rec.uid))));
  await Promise.all(jobs);
}

// Markers chalked on the felt for a station's chambers.
const marks = [];
export function mark(text, x, z, w = 0.24) {
  const box = new THREE.Mesh(new THREE.PlaneGeometry(CW * 1.08, CH * 1.08), new THREE.MeshBasicMaterial({ map: TEX.slot(), transparent: true, opacity: 0.85 }));
  box.rotation.x = -Math.PI / 2; box.position.set(x, TOP + 0.002, z);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.19), new THREE.MeshBasicMaterial({ map: TEX.label(text, 128, 24, "#d9a441"), transparent: true, opacity: 0.85 }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, TOP + 0.003, z - CH * 0.62);
  W.scene.add(m, box); marks.push(m, box);
  return box.position.clone();
}
export function clearMarks() { for (const m of marks) { W.scene.remove(m); m.geometry.dispose(); } marks.length = 0; }
