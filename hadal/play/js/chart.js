// chart.js — between exercises the felt is covered by a transit chart of the
// Shelf. A little bathysphere marks where you are; you choose the next node.
// The same table is used for the stations on the chart: cards are spread out,
// lifted, moved into chambers, crushed, grafted and fused here.
/* global THREE */
import { W, tween, lerp, ease } from "./world.js?v=m3c";
import { paintCard, newCardCanvas, cardBack, toTex, TEX } from "./tex.js?v=m3c";
import { drawIcon, drawText, drawTextC, drawTextR } from "./font.js?v=m3c";

const TOP = 0.74, FZ = -0.04, FS = 1.06;   // the felt: height, centre z, size
const CW = 0.2, CH = 0.278;
const PX = 192, ROWH = 30;
const C = { open: false, picks: [], rings: [] };

function mat(o) { return new THREE.MeshLambertMaterial(o); }
function pickable(m, data) { m.userData = data; W.pickables.push(m); return m; }
function unpick(m) { const i = W.pickables.indexOf(m); if (i >= 0) W.pickables.splice(i, 1); }

// ---------- the chart ----------
export function buildChart() {
  C.cv = document.createElement("canvas"); C.cv.width = C.cv.height = PX;
  C.tex = toTex(C.cv);
  C.group = new THREE.Group();
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(FS, FS), mat({ map: C.tex }));
  sheet.rotation.x = -Math.PI / 2; sheet.position.set(0, TOP + 0.003, FZ);
  C.group.add(sheet);
  // the bathysphere: a little iron ball with an amber porthole
  const tok = new THREE.Group();
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), mat({ color: 0x8a8a7a }));
  ball.position.y = 0.032;
  const port = new THREE.Mesh(new THREE.CircleGeometry(0.012, 10), new THREE.MeshBasicMaterial({ color: 0xffc85a }));
  port.position.set(0, 0.036, 0.029);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.02, 0.03), mat({ color: 0x5a5a4a }));
  fin.position.set(0, 0.066, -0.004);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.004, 4, 12), mat({ color: 0x4a4a3a }));
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.004;
  tok.add(ball, port, fin, ring);
  C.token = tok; C.group.add(tok);
  C.group.visible = false;
  W.scene.add(C.group);
}

const laneX = (lane) => 40 + lane * 56;
const rowY = (row, cur, off) => PX - ((row - cur + 1 + off) * ROWH + 22);
const toWorld = (cx, cy) => new THREE.Vector3((cx / PX - 0.5) * FS, TOP + 0.004, FZ + (cy / PX - 0.5) * FS);

function pline(g, x0, y0, x1, y1, col, dash = 0) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  g.fillStyle = col;
  for (let i = 0; i <= n; i++) { if (dash && (i % (dash * 2)) >= dash) continue; g.fillRect(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), 1, 1); }
}

const ICON_OF = { battle: "n_battle", trawl: "n_trawl", graft: "n_graft", pressure: "n_pressure", brood: "n_brood", chute: "n_chute", boss: "n_boss", start: "n_start" };
const INK = "#24323a", PAPER = "#d6cdb0", FADED = "#9a937c", AMBER = "#a8641a";

export function drawChart(run, off = 0) {
  const g = C.cv.getContext("2d");
  g.imageSmoothingEnabled = false;
  // paper and depth contours
  g.fillStyle = PAPER; g.fillRect(0, 0, PX, PX);
  let s = run.seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 700; i++) { g.fillStyle = rnd() < 0.5 ? "rgba(80,60,30,.08)" : "rgba(255,255,240,.12)"; g.fillRect(Math.floor(rnd() * PX), Math.floor(rnd() * PX), 1, 1); }
  for (let k = 0; k < 7; k++) {
    const base = ((k * 31 + (run.row + off) * ROWH) % (PX + 40)) - 20, amp = 4 + k % 3 * 3;
    g.fillStyle = "rgba(60,90,110,.18)";
    for (let x = 0; x < PX; x++) g.fillRect(x, Math.round(PX - base + Math.sin(x * 0.05 + k) * amp), 1, 1);
  }
  // depth marks down the left edge
  for (let r = run.row - 1; r <= run.row + 6; r++) {
    if (r < 0 || r >= run.map.rows.length) continue;
    const y = rowY(r, run.row, off);
    drawText(g, `${900 + r * 40}`, 2, y - 3, "rgba(36,50,58,.45)");
  }
  // paths
  const visited = new Set(run.visited.map(([r, l]) => r + ":" + l));
  run.map.edges.forEach((edges, r) => {
    if (r < run.row - 2 || r > run.row + 6) return;
    for (const [a, b] of edges) {
      const done = visited.has(r + ":" + a) && visited.has(r + 1 + ":" + b);
      const fromHere = r === run.row && a === run.lane;
      pline(g, laneX(a), rowY(r, run.row, off), laneX(b), rowY(r + 1, run.row, off), done ? AMBER : fromHere ? INK : "rgba(36,50,58,.4)", done ? 0 : 2);
    }
  });
  // nodes
  run.map.rows.forEach((row, r) => {
    if (r < run.row - 2 || r > run.row + 6) return;
    for (const n of row) {
      const x = laneX(n.lane), y = rowY(r, run.row, off);
      if (y < -12 || y > PX + 12) continue;
      const past = r < run.row || (r === run.row && n.lane !== run.lane);
      const boss = n.type === "boss";
      const rad = boss ? 11 : 8;
      for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) {
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d <= rad) { g.fillStyle = d > rad - 1 ? (past ? FADED : INK) : boss ? "#e8d8b0" : "#efe6c8"; g.fillRect(x + dx, y + dy, 1, 1); }
      }
      drawIcon(g, ICON_OF[n.type], x - 5, y - 5, past ? FADED : boss ? "#7a1a12" : INK);
      if (visited.has(r + ":" + n.lane) && r < run.row) { pline(g, x - 6, y - 6, x + 6, y + 6, AMBER); }
    }
  });
  g.fillStyle = "rgba(214,205,176,.92)"; g.fillRect(0, 0, PX, 11);
  drawTextC(g, "TRANSIT CHART · THE SHELF", PX / 2, 2, INK);
  g.fillStyle = INK; g.fillRect(0, 11, PX, 1);
  C.tex.needsUpdate = true;
}

function nodeWorld(run, row, lane, off = 0) { return toWorld(laneX(lane), rowY(row, run.row, off)); }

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
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.006, 4, 18), new THREE.MeshBasicMaterial({ color: 0xffb84a }));
    ring.rotation.x = -Math.PI / 2; ring.position.copy(p); ring.position.y += 0.003;
    C.group.add(hit, ring); C.picks.push(hit); C.rings.push(ring);
  }
}

export function showChart(run, next) {
  C.open = true;
  C.group.visible = true;
  drawChart(run, 0);
  C.token.position.copy(nodeWorld(run, run.row, run.lane));
  armNext(run, next);
}
export function hideChart() { C.open = false; C.group.visible = false; clearPicks(); }
export const chartOpen = () => C.open;

// Hop the token to the node just chosen (run.row is already the new row),
// then roll the chart on so it sits near you.
export async function advance(run, fromLane, next) {
  clearPicks();
  const p0 = nodeWorld(run, run.row - 1, fromLane, 1), p1 = nodeWorld(run, run.row, run.lane, 1);
  await tween(520, (k) => { C.token.position.lerpVectors(p0, p1, k); C.token.position.y += Math.sin(k * Math.PI) * 0.06; }, ease.inOut);
  await tween(600, (k) => { const off = 1 - k; drawChart(run, off); C.token.position.copy(nodeWorld(run, run.row, run.lane, off)); }, ease.inOut);
  if (next) armNext(run, next);
}

export function frame(now) {
  for (const r of C.rings) { const s = 1 + Math.sin(now * 0.006) * 0.12; r.scale.set(s, s, s); }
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
export function gridLayout(n, { zTop = -0.3, zBottom = 0.44, maxScale = 0.75 } = {}) {
  const cols = n <= 4 ? Math.max(1, n) : n <= 8 ? 4 : n <= 12 ? 6 : n <= 21 ? 7 : 8;
  const rows = Math.ceil(n / cols);
  const scale = Math.min(maxScale, 0.98 / (cols * CW * 1.1), (zBottom - zTop) / (rows * CH * 1.08));
  const dx = CW * scale * 1.1, dz = CH * scale * 1.08;
  const out = [];
  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / cols), c = i % cols;
    const inRow = Math.min(cols, n - r * cols);
    out.push({ x: (c - (inRow - 1) / 2) * dx, z: zBottom - (rows - r - 0.5) * dz, scale });
  }
  return out;
}

export async function spreadCards(cards, places, { from = new THREE.Vector3(0.6, TOP + 0.05, 0.2), stagger = 45, foe = false } = {}) {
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
  spread.delete(rec.uid);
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
