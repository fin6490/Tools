// room17.js — Pod 17. Not a pod: a bedsit over a bookmaker's, eleven kilometres
// down. MOTHER rebuilt it from the first occupant's memory, so the first copy would
// wake up somewhere it knew. You can leave the bedroom. Downstairs the bookmaker's
// is underwater, and past it the street of a town you've only ever dreamed about,
// and at the end of the street, a door with two keyholes.
// First person, one spot per place, turn and tap (it works the same on a phone).
// Uses the page's global THREE; draws into its own canvas over the cabin.

const PI = Math.PI;
const FACE = ["north", "east", "south", "west"];

// ---- textures, drawn on small canvases and kept crisp ----
function canvasTex(w, h, draw) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d"); g.imageSmoothingEnabled = false;
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter;
  t.userData = { c, g, draw };
  return t;
}
function noise(g, w, h, base, amt, n = 600) {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${amt},${amt},${amt},${Math.random() * 0.12})`; g.fillRect(Math.random() * w | 0, Math.random() * h | 0, 2, 2); }
}
function label(g, text, x, y, { size = 10, col = "#222", font = "monospace", align = "center" } = {}) {
  g.fillStyle = col; g.font = `bold ${size}px ${font}`; g.textAlign = align; g.textBaseline = "middle"; g.fillText(text, x, y);
}
function lines(g, list, x, y, { size = 7, col = "#333", lh = 9 } = {}) {
  g.fillStyle = col; g.font = `${size}px monospace`; g.textAlign = "left"; g.textBaseline = "top";
  list.forEach((l, i) => g.fillText(l, x, y + i * lh));
}
const mat = (tex, extra = {}) => new THREE.MeshLambertMaterial({ map: tex, ...extra });
const flat = (col, extra = {}) => new THREE.MeshLambertMaterial({ color: col, ...extra });
function box(w, h, d, m) { return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); }
function plane(w, h, m) { return new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); }
function at(o, x, y, z, ry = 0) { o.position.set(x, y, z); o.rotation.y = ry; return o; }
function tap(o, id) { o.userData.id = id; o.traverse?.((c) => { c.userData.id = id; }); return o; }

// a four-walled room, open where you ask, with each wall's texture
function room(g, { w = 4, d = 4, h = 2.6, wall, floor, ceil }) {
  const walls = [[0, h / 2, -d / 2, 0, w], [w / 2, h / 2, 0, -PI / 2, d], [0, h / 2, d / 2, PI, w], [-w / 2, h / 2, 0, PI / 2, d]];
  for (const [x, y, z, ry, len] of walls) g.add(at(plane(len, h, wall), x, y, z, ry));
  const f = plane(w, d, floor); f.rotation.x = -PI / 2; g.add(f);
  const c = plane(w, d, ceil); c.rotation.x = PI / 2; c.position.y = h; g.add(c);
}

export function buildRoom17({ copyNo = 4111, onSay, sfx = {} }) {
  // ---- DOM ----
  const root = document.createElement("div"); root.id = "room17";
  root.innerHTML = `<style>
#room17{position:fixed;inset:0;z-index:60;background:#000;color:#e8e0cc;font-family:var(--mono,monospace);display:none;touch-action:none}
#room17 canvas{position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated}
#r17cap{position:absolute;left:50%;bottom:92px;transform:translateX(-50%);width:min(680px,92vw);background:rgba(6,10,12,.86);border:1px solid #3a4a4a;border-radius:8px;padding:12px 16px;font-size:14px;line-height:1.5;display:none}
#r17cap b{color:#d9a441}
#r17where{position:absolute;left:14px;top:12px;font-size:12px;letter-spacing:.18em;color:#9fb8b8;text-transform:uppercase}
#r17bar{position:absolute;left:0;right:0;bottom:18px;display:flex;justify-content:center;gap:10px;flex-wrap:wrap;padding:0 10px}
#room17 button{font:inherit;font-size:14px;background:#0e1a1c;color:#e8e0cc;border:1px solid #3a5a5a;border-radius:8px;padding:10px 14px;cursor:pointer}
#room17 button.go{background:#c89a3a;color:#120c02;border-color:#c89a3a;font-weight:bold}
#r17leave{position:absolute;right:12px;top:8px;font-size:12px!important;padding:6px 10px!important}
#r17pad{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);background:#14100a;border:2px solid #8a6a3a;border-radius:10px;padding:16px;display:none;text-align:center}
#r17pad .disp{font-size:28px;letter-spacing:.3em;background:#000;color:#ffb040;padding:6px 10px;margin-bottom:10px;border-radius:4px;min-height:36px}
#r17pad .keys{display:grid;grid-template-columns:repeat(3,56px);gap:6px;justify-content:center}
#r17pad .keys button{padding:12px 0}
</style>
<div id="r17where"></div><button id="r17leave">Leave Pod 17</button>
<div id="r17cap"></div><div id="r17bar"></div>
<div id="r17pad"><div class="disp"></div><div class="keys"></div><div style="margin-top:10px"><button data-k="x">Close</button></div></div>`;
  document.body.append(root);
  const $ = (s) => root.querySelector(s);
  const cap = $("#r17cap"), bar = $("#r17bar"), where = $("#r17where");

  // ---- three ----
  const renderer = new THREE.WebGLRenderer({ antialias: false });
  renderer.setPixelRatio(1);
  root.prepend(renderer.domElement);
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(68, 1, 0.05, 60);
  cam.rotation.order = "YXZ";
  const amb = new THREE.AmbientLight(0xffffff, 0.35); scene.add(amb);
  const bulb = new THREE.PointLight(0xffd8a0, 1.3, 9, 1.6); scene.add(bulb);
  scene.fog = new THREE.FogExp2(0x000000, 0.08);
  const SCALE = 3; // render at a third of the size, then blow it up: pixels
  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(Math.ceil(w / SCALE), Math.ceil(h / SCALE), false);
    cam.aspect = w / h; cam.fov = w < h ? 86 : 68; cam.updateProjectionMatrix();
  }
  addEventListener("resize", resize);

  const places = {};
  const anim = []; // per-frame things

  // ---------- the bedsit ----------
  {
    const g = new THREE.Group();
    const wall = mat(canvasTex(64, 64, (c, w, h) => { noise(c, w, h, "#6a6248", 30, 300); c.fillStyle = "rgba(60,50,30,.25)"; for (let x = 0; x < w; x += 16) c.fillRect(x, 0, 2, h); c.fillStyle = "rgba(40,30,20,.3)"; c.fillRect(0, 50, w, 14); }));
    wall.map.wrapS = wall.map.wrapT = THREE.RepeatWrapping; wall.map.repeat.set(3, 2);
    const floor = mat(canvasTex(64, 64, (c, w, h) => { noise(c, w, h, "#4a3424", 20, 500); c.fillStyle = "rgba(0,0,0,.2)"; c.fillRect(10, 30, 30, 20); }));
    room(g, { wall, floor, ceil: flat(0x5a5448) });
    // door 17 (north)
    const door = tap(at(box(0.9, 2.0, 0.06, mat(canvasTex(48, 96, (c, w, h) => { noise(c, w, h, "#5a3a22", 10, 200); c.strokeStyle = "#3a2414"; c.lineWidth = 2; c.strokeRect(6, 8, 36, 36); c.strokeRect(6, 52, 36, 36); c.fillStyle = "#c8a040"; c.fillRect(17, 22, 14, 10); label(c, "17", 24, 27, { size: 9, col: "#3a2410" }); c.fillStyle = "#b0b0a8"; c.fillRect(36, 50, 6, 10); c.fillStyle = "#8a8a80"; c.fillRect(34, 60, 10, 12); }))), 0.6, 1.0, -1.97), "door");
    g.add(door);
    const mat1 = tap(at(plane(0.7, 0.45, mat(canvasTex(64, 40, (c, w, h) => { c.fillStyle = "#3a2a1a"; c.fillRect(0, 0, w, h); for (const [x, y, r] of [[8, 8, .2], [26, 14, -.3], [40, 6, .1], [20, 24, .4]]) { c.save(); c.translate(x + 10, y + 6); c.rotate(r); c.fillStyle = "#e8e2d0"; c.fillRect(-10, -6, 22, 14); c.fillStyle = "#c0302a"; c.fillRect(-8, -4, 6, 2); c.restore(); } }), { transparent: true })), 0.55, 0.01, -1.5), "letters");
    mat1.rotation.x = -PI / 2; g.add(mat1);
    g.add(tap(at(plane(0.42, 0.55, mat(canvasTex(42, 56, (c, w, h) => { c.fillStyle = "#f2eee2"; c.fillRect(0, 0, w, h); c.fillStyle = "#2a5a8a"; c.fillRect(0, 0, w, 12); label(c, "MARCH", 21, 6, { size: 7, col: "#fff" }); for (let i = 0; i < 28; i++) { const x = 3 + (i % 7) * 5.6, y = 16 + Math.floor(i / 7) * 9; label(c, String(i + 1), x + 2, y + 3, { size: 4, col: "#555" }); if (i === 16) { c.strokeStyle = "#c0302a"; c.beginPath(); c.arc(x + 2, y + 3, 3.5, 0, 7); c.stroke(); } } }))), -0.55, 1.55, -1.98), "calendar"));
    // window (east): the sea
    const sea = canvasTex(64, 48, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#061a24"); gr.addColorStop(1, "#010406"); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
    const winGroup = new THREE.Group();
    winGroup.add(plane(1.2, 0.9, new THREE.MeshBasicMaterial({ map: sea })));
    const frame = flat(0xd8d0c0);
    for (const [x, y, ww, hh] of [[0, 0.47, 1.3, 0.06], [0, -0.47, 1.3, 0.06], [-0.62, 0, 0.06, 1.0], [0.62, 0, 0.06, 1.0], [0, 0, 0.04, 0.9], [0, 0, 1.2, 0.04]]) winGroup.add(at(box(ww, hh, 0.05, frame), x, y, 0.01));
    g.add(tap(at(winGroup, 1.97, 1.5, -0.2, -PI / 2), "window"));
    let fishX = -20, lure = 0;
    anim.push((t) => {
      if (Math.floor(t / 120) % 2) return;
      const c = sea.userData.g; sea.userData.draw(c, 64, 48);
      fishX += 0.6; if (fishX > 90) { fishX = -40 - Math.random() * 60; lure = Math.random() < 0.5; }
      if (lure) { c.fillStyle = "#fff0a0"; c.fillRect(fishX + 18, 18 + Math.sin(t / 400) * 2, 2, 2); c.fillStyle = "#0a1418"; c.fillRect(fishX, 20, 16, 8); }
      else { c.fillStyle = "#1a3a44"; c.fillRect(fishX, 26, 10, 4); c.fillRect(fishX - 3, 25, 3, 6); }
      for (let i = 0; i < 6; i++) { c.fillStyle = "rgba(160,220,230,.5)"; c.fillRect((i * 11 + t / 90) % 64, 47 - ((t / 30 + i * 13) % 48), 1, 1); }
      sea.needsUpdate = true;
    });
    g.add(tap(at(plane(0.5, 0.5, mat(canvasTex(48, 48, (c, w, h) => { c.fillStyle = "#1a1a1a"; c.beginPath(); c.arc(24, 24, 23, 0, 7); c.fill(); for (let i = 0; i < 20; i++) { c.fillStyle = i % 2 ? "#e8dcc0" : "#1a1a1a"; c.beginPath(); c.moveTo(24, 24); c.arc(24, 24, 18, i * PI / 10, (i + 1) * PI / 10); c.fill(); } c.fillStyle = "#c0302a"; c.beginPath(); c.arc(24, 24, 3, 0, 7); c.fill(); c.fillStyle = "#e0c060"; for (const [x, y] of [[14, 10], [30, 36], [36, 14]]) c.fillRect(x, y, 2, 2); }), { transparent: true })), 1.97, 1.55, 1.2, -PI / 2), "darts"));
    g.add(tap(at(box(0.36, 0.2, 0.14, flat(0x6a5a40)), 1.8, 0.95, -0.2), "radio"));
    g.add(at(box(0.5, 0.05, 1.4, flat(0x5a4a34)), 1.75, 0.83, -0.2));
    // bed and the television (south)
    const bed = new THREE.Group();
    bed.add(at(box(1.0, 0.4, 1.9, flat(0x5a4a3a)), 0, 0.2, 0));
    bed.add(at(box(0.96, 0.12, 1.86, mat(canvasTex(32, 64, (c, w, h) => { noise(c, w, h, "#7a6a5a", 40, 200); c.fillStyle = "#8a2a2a"; c.fillRect(0, 20, w, 44); c.fillStyle = "#e8e0d0"; c.fillRect(4, 2, 24, 12); }))), 0, 0.46, 0));
    g.add(tap(at(bed, -1.4, 0, 1.0), "bed"));
    const tv = new THREE.Group();
    tv.add(at(box(0.8, 0.5, 0.45, flat(0x4a3a2a)), 0, 0.25, 0));
    tv.add(at(box(0.62, 0.48, 0.42, flat(0x2a2a2a)), 0, 0.75, 0));
    const tvScreen = canvasTex(48, 36, (c, w, h) => { c.fillStyle = "#0a0a0a"; c.fillRect(0, 0, w, h); });
    tv.add(at(plane(0.5, 0.36, new THREE.MeshBasicMaterial({ map: tvScreen })), 0, 0.77, -0.215, PI));
    g.add(tap(at(tv, 0.8, 0, 1.7), "tv"));
    anim.push((t) => {
      if (Math.floor(t / 90) % 3) return;
      const c = tvScreen.userData.g;
      for (let i = 0; i < 260; i++) { const v = Math.random() * 200 | 0; c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(Math.random() * 48 | 0, Math.random() * 36 | 0, 2, 1); }
      if (Math.floor(t / 2500) % 2) { c.fillStyle = "#000"; c.fillRect(4, 12, 40, 12); label(c, "THE 17TH CARD", 24, 18, { size: 5, col: "#e0c060" }); }
      tvScreen.needsUpdate = true;
    });
    // fridge, laptop, mirror (west)
    const fridge = new THREE.Group();
    fridge.add(at(box(0.62, 1.5, 0.6, flat(0xd8d4c8)), 0, 0.75, 0));
    fridge.add(at(plane(0.5, 0.62, mat(canvasTex(40, 52, (c, w, h) => { c.fillStyle = "#f4f0e0"; c.fillRect(0, 0, w, h); lines(c, ["THE LIST", "1 pay them", "  back", "2 ring the", "  number", "3 the lock:", "  who you", "  are"], 3, 2, { size: 5, lh: 6, col: "#2a2a6a" }); c.fillStyle = "#c0302a"; c.fillRect(17, 0, 6, 3); }))), 0.311, 1.05, 0.05, PI / 2));
    fridge.add(at(plane(0.18, 0.13, mat(canvasTex(24, 16, (c, w, h) => { c.fillStyle = "#6ab0c8"; c.fillRect(0, 0, w, h); c.fillStyle = "#e8d890"; c.fillRect(0, 10, w, 6); label(c, "17", 12, 5, { size: 6, col: "#fff" }); }))), 0.311, 1.4, -0.18, PI / 2));
    g.add(tap(at(fridge, -1.66, 0, -1.3), "fridge"));
    g.add(at(box(0.7, 0.05, 1.0, flat(0x6a5038)), -1.62, 0.75, 0.15));
    for (const [x, z] of [[-1.9, -0.3], [-1.35, -0.3], [-1.9, 0.6], [-1.35, 0.6]]) g.add(at(box(0.04, 0.75, 0.04, flat(0x4a3424)), x, 0.375, z));
    const lap = new THREE.Group();
    lap.add(at(box(0.36, 0.02, 0.26, flat(0x2a2a2a)), 0, 0.79, 0));
    const lapScreen = canvasTex(48, 32, (c, w, h) => { c.fillStyle = "#0a1a10"; c.fillRect(0, 0, w, h); c.fillStyle = "#1e6a3a"; c.fillRect(0, 0, w, 7); label(c, "LuckyStrike.bet", 24, 4, { size: 5, col: "#f0e8a0" }); lines(c, ["balance £0.00", "session 4111 d", "> deposit"], 3, 10, { size: 5, lh: 6, col: "#8ae0a0" }); });
    const ls = at(plane(0.34, 0.22, new THREE.MeshBasicMaterial({ map: lapScreen })), 0.13, 0.91, 0, PI / 2); ls.rotation.z = 0; lap.add(ls);
    g.add(tap(at(lap, -1.66, 0, 0.15), "laptop"));
    const mirror = new THREE.Group();
    mirror.add(at(box(0.55, 0.8, 0.03, flat(0x8a7a5a)), 0, 0, 0));
    const face = canvasTex(40, 60, (c, w, h) => {
      c.fillStyle = "#3a4a4a"; c.fillRect(0, 0, w, h);
      c.fillStyle = "#6a7a7a"; c.fillRect(6, 34, 28, 26); c.fillStyle = "#c8b8a0"; c.beginPath(); c.arc(20, 22, 10, 0, 7); c.fill();
      c.fillStyle = "#101818"; c.fillRect(15, 20, 3, 2); c.fillRect(23, 20, 3, 2);
      c.save(); c.translate(w, 0); c.scale(-1, 1); label(c, "COPY", 20, 42, { size: 6, col: "#f0f0e0" }); label(c, String(copyNo), 20, 50, { size: 7, col: "#f0f0e0" }); c.restore();
      c.fillStyle = "rgba(255,255,255,.12)"; c.fillRect(2, 2, 8, 50);
    });
    mirror.add(at(plane(0.48, 0.72, mat(face)), 0, 0, 0.02));
    g.add(tap(at(mirror, -1.97, 1.5, 1.2, PI / 2), "mirror"));
    places.bedsit = { g, name: "Pod 17 · the bedsit", light: [0, 2.3, 0], fog: [0x000000, 0.08], bulb: 0xffd8a0 };
    g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff0c0 })), 0, 2.35, 0));
  }

  // ---------- the landing ----------
  {
    const g = new THREE.Group();
    const wet = mat(canvasTex(64, 64, (c, w, h) => { noise(c, w, h, "#3a4a44", 40, 400); for (let i = 0; i < 12; i++) { c.fillStyle = "rgba(20,40,40,.5)"; c.fillRect(Math.random() * w | 0, 0, 2, 20 + Math.random() * 44); } }));
    wet.map.wrapS = wet.map.wrapT = THREE.RepeatWrapping; wet.map.repeat.set(2, 2);
    room(g, { w: 2, d: 4, wall: wet, floor: flat(0x3a3028), ceil: flat(0x2a2a28) });
    // the stairs down, into black water (north)
    for (let i = 0; i < 6; i++) g.add(at(box(1.6, 0.2, 0.35, flat(0x4a3a2a)), 0, -0.1 - i * 0.2, -1.6 - i * 0.35));
    const water = plane(1.9, 1.6, new THREE.MeshLambertMaterial({ color: 0x0a2a30, transparent: true, opacity: 0.85 })); water.rotation.x = -PI / 2; at(water, 0, -0.45, -1.4); g.add(tap(water, "stairs"));
    anim.push((t) => { water.position.y = -0.45 + Math.sin(t / 900) * 0.01; });
    // the door back (south): 17 from this side
    g.add(tap(at(box(0.9, 2.0, 0.06, mat(canvasTex(48, 96, (c, w, h) => { noise(c, w, h, "#5a3a22", 10, 200); c.fillStyle = "#c8a040"; c.fillRect(17, 22, 14, 10); label(c, "17", 24, 27, { size: 9, col: "#3a2410" }); }))), 0, 1.0, 1.97, PI), "back"));
    // the cupboard (west)
    g.add(tap(at(box(0.1, 1.8, 1.0, mat(canvasTex(48, 80, (c, w, h) => { noise(c, w, h, "#7a7a70", 30, 200); c.fillStyle = "#c0302a"; c.fillRect(0, 10, w, 10); label(c, "DIVE STORE", 24, 15, { size: 6, col: "#fff" }); label(c, "THALASSA", 24, 28, { size: 6, col: "#333" }); c.fillStyle = "#4a4a44"; c.fillRect(38, 40, 4, 12); }))), -0.95, 0.9, 0.2), "cupboard"));
    // a payphone (east), and the leaflet number
    g.add(tap(at(box(0.08, 0.6, 0.4, mat(canvasTex(32, 48, (c, w, h) => { noise(c, w, h, "#2a3a6a", 30, 100); c.fillStyle = "#c8c8c0"; c.fillRect(6, 20, 20, 18); for (let i = 0; i < 9; i++) c.fillStyle = "#333", c.fillRect(9 + (i % 3) * 6, 23 + Math.floor(i / 3) * 5, 3, 3); label(c, "PHONE", 16, 8, { size: 6, col: "#fff" }); }))), 0.95, 1.3, -0.3), "phone"));
    places.landing = { g, name: "Pod 17 · the landing", light: [0, 2.2, 0.5], fog: [0x020606, 0.14], bulb: 0xc8d8c0 };
  }

  // ---------- the bookmaker's, underwater ----------
  {
    const g = new THREE.Group();
    const wall = mat(canvasTex(64, 64, (c, w, h) => { noise(c, w, h, "#1a4a3a", 60, 300); c.fillStyle = "rgba(200,190,140,.15)"; for (let i = 0; i < 14; i++) c.fillRect(Math.random() * w | 0, Math.random() * h | 0, 8, 5); }));
    wall.map.wrapS = wall.map.wrapT = THREE.RepeatWrapping; wall.map.repeat.set(3, 2);
    room(g, { w: 6, d: 6, h: 3, wall, floor: mat(canvasTex(32, 32, (c, w, h) => noise(c, w, h, "#2a3a30", 60, 200))), ceil: flat(0x0a1a18) });
    // the counter and the man behind it (north)
    g.add(at(box(3.4, 1.1, 0.6, mat(canvasTex(64, 24, (c, w, h) => { noise(c, w, h, "#4a3a2a", 30, 200); label(c, "LUCKYSTRIKE", 32, 12, { size: 8, col: "#e0c060" }); }))), 0, 0.55, -2.0));
    const bookie = plane(1.1, 1.5, new THREE.MeshLambertMaterial({ transparent: true, map: canvasTex(44, 60, (c, w, h) => {
      c.fillStyle = "#5a6a5a"; c.fillRect(8, 24, 28, 36);
      for (let i = 0; i < 26; i++) { c.fillStyle = ["#e8e2d0", "#d8d0b8", "#f0e8c8"][i % 3]; c.fillRect(8 + (i * 7) % 26, 24 + (i * 5) % 34, 7, 4); }
      c.fillStyle = "#b8b0a0"; c.beginPath(); c.arc(22, 14, 10, 0, 7); c.fill();
      c.fillStyle = "#1a8a3a"; c.fillRect(10, 6, 24, 5); c.fillStyle = "#e8f0a0"; c.fillRect(16, 12, 3, 2); c.fillRect(25, 12, 3, 2);
      c.fillStyle = "#3a2a2a"; c.fillRect(17, 19, 10, 2);
    }) }));
    g.add(tap(at(bookie, 0, 1.55, -2.45), "bookie"));
    anim.push((t) => { bookie.position.y = 1.55 + Math.sin(t / 1300) * 0.04; });
    // screens on the wall, still showing races
    for (let i = 0; i < 3; i++) {
      const sc = canvasTex(32, 20, (c) => { c.fillStyle = "#0a2a1a"; c.fillRect(0, 0, 32, 20); });
      const m = at(plane(0.8, 0.5, new THREE.MeshBasicMaterial({ map: sc })), -1.2 + i * 1.2, 2.4, -2.97); g.add(m);
      anim.push((t) => { if (Math.floor(t / 150) % 2) return; const c = sc.userData.g; c.fillStyle = "#0a2a1a"; c.fillRect(0, 0, 32, 20); c.fillStyle = "#3a8a3a"; c.fillRect(0, 14, 32, 6); for (let k = 0; k < 4; k++) { c.fillStyle = ["#e0c060", "#c0302a", "#e8e8e8", "#6ab0e0"][k]; c.fillRect(((t / (40 + k * 7 + i * 5)) + k * 9) % 36 - 4, 4 + k * 2.5, 4, 2); } sc.needsUpdate = true; });
    }
    // floating slips
    const slipM = new THREE.MeshLambertMaterial({ color: 0xe8e2d0, side: THREE.DoubleSide });
    for (let i = 0; i < 26; i++) {
      const s = at(plane(0.14, 0.09, slipM), (Math.random() - 0.5) * 5, 0.3 + Math.random() * 2.4, (Math.random() - 0.5) * 5); s.rotation.set(Math.random() * 6, Math.random() * 6, 0); g.add(s);
      const p = Math.random() * 6; anim.push((t) => { s.position.y += Math.sin(t / 1500 + p) * 0.0008; s.rotation.x += 0.002; });
    }
    // fruit machine (east), the street door (south)
    g.add(tap(at(box(0.6, 1.6, 0.6, mat(canvasTex(32, 64, (c, w, h) => { noise(c, w, h, "#8a2a2a", 40, 100); c.fillStyle = "#000"; c.fillRect(4, 18, 24, 12); for (let i = 0; i < 3; i++) label(c, "7", 8 + i * 8, 24, { size: 8, col: "#e0c060" }); label(c, "HOLD", 16, 40, { size: 5, col: "#fff" }); }))), 2.6, 0.8, 0.5), "fruit"));
    g.add(tap(at(box(1.1, 2.2, 0.08, mat(canvasTex(48, 96, (c, w, h) => { noise(c, w, h, "#2a3a3a", 20, 200); c.fillStyle = "#4a8a9a"; c.fillRect(8, 8, 32, 40); label(c, "PUSH", 24, 70, { size: 7, col: "#ccc" }); }))), 0, 1.1, 2.96, PI), "street"));
    // the stairs back up (west)
    for (let i = 0; i < 5; i++) g.add(at(box(0.6, 0.2, 1.2, flat(0x3a3020)), -2.7 + i * 0.0, 0.1 + i * 0.2, -0.4 + i * 0.0));
    g.add(tap(at(plane(1.2, 2, new THREE.MeshBasicMaterial({ color: 0x000000 })), -2.97, 1.2, -0.4, PI / 2), "upstairs"));
    places.shop = { g, name: "Pod 17 · downstairs", light: [0, 2.6, 0], fog: [0x05261f, 0.16], bulb: 0x80e0c0, under: true };
  }

  // ---------- the street ----------
  {
    const g = new THREE.Group();
    const sand = plane(30, 30, mat(canvasTex(64, 64, (c, w, h) => noise(c, w, h, "#2a2a22", 70, 900)))); sand.rotation.x = -PI / 2; g.add(sand);
    const shop = (x, z, ry, w, h, col, sign, signCol, id, neon) => {
      const b = new THREE.Group();
      b.add(at(box(w, h, 2, flat(col)), 0, h / 2, 0));
      const st = canvasTex(96, 20, (c) => { c.fillStyle = "#101010"; c.fillRect(0, 0, 96, 20); label(c, sign, 48, 10, { size: 10, col: signCol }); });
      const sm = at(plane(w * 0.9, w * 0.18, new THREE.MeshBasicMaterial({ map: st })), 0, h * 0.78, 1.01); b.add(sm);
      for (let i = 0; i < 3; i++) b.add(at(plane(w * 0.18, h * 0.22, new THREE.MeshBasicMaterial({ color: 0x0a1a1a })), -w * 0.3 + i * w * 0.3, h * 0.4, 1.01));
      if (neon) anim.push((t) => { sm.visible = Math.sin(t / 170) > -0.6 || Math.random() < 0.3; });
      g.add(tap(at(b, x, 0, z, ry), id));
    };
    shop(-5, -4, PI / 2.6, 4, 5, 0x3a2a3a, "THE MERIDIAN", "#ff60c0", "meridian", true);
    shop(5, -4, -PI / 2.6, 3, 3, 0x3a3a2a, "DOLORES'S", "#80e0ff", "diner", true);
    shop(-5.5, 3, PI / 2, 3, 3.5, 0x2a3a2a, "PAWN", "#e0c060", "pawn", false);
    shop(5.5, 3, -PI / 2, 3, 4, 0x2a2a3a, "HOTEL", "#e04040", "hotel", true);
    // the door at the end of the street (north), lit from behind
    const end = new THREE.Group();
    end.add(at(box(2.4, 3.4, 0.4, flat(0x1a1a1a)), 0, 1.7, 0));
    const doorTex = canvasTex(40, 72, (c, w, h) => { noise(c, w, h, "#3a3020", 20, 100); c.fillStyle = "#c8a040"; c.beginPath(); c.arc(14, 38, 3, 0, 7); c.fill(); c.fillRect(13, 38, 2, 6); c.beginPath(); c.arc(26, 38, 3, 0, 7); c.fill(); c.fillRect(25, 38, 2, 6); c.fillStyle = "#fff4c0"; c.fillRect(0, h - 3, w, 3); });
    end.add(at(plane(1.3, 2.5, mat(doorTex)), 0, 1.3, 0.21));
    const glow = new THREE.PointLight(0xfff0c0, 1.6, 5, 2); glow.position.set(0, 0.3, 0.8); end.add(glow);
    anim.push((t) => { glow.intensity = 1.2 + Math.sin(t / 700) * 0.4; });
    const halo = at(plane(3.2, 4, new THREE.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: 0.18 })), 0, 1.9, -0.05); end.add(halo);
    anim.push((t) => { halo.material.opacity = 0.14 + Math.sin(t / 700) * 0.06; });
    g.add(tap(at(end, 0, 0, -5.5), "third"));
    // the way back: the bookmaker's front (south)
    shop(0, 7, PI, 4, 3.2, 0x2a3a30, "LUCKYSTRIKE", "#60e080", "back", false);
    // a lure passing overhead
    const lureL = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), new THREE.MeshBasicMaterial({ color: 0xfff0a0 })); g.add(lureL);
    anim.push((t) => { lureL.position.set(Math.sin(t / 5000) * 8, 4 + Math.sin(t / 900) * 0.3, -4 + Math.cos(t / 5000) * 4); });
    places.street = { g, name: "Pod 17 · the street", light: [0, 6, 0], fog: [0x05202a, 0.06], bulb: 0x8ad0e0, under: true, amb: 0.75 };
  }
  for (const k in places) { places[k].g.visible = false; scene.add(places[k].g); }

  // ---------- running it ----------
  let state = null, here = "bedsit", facing = 0, yaw = 0, raf = 0, last = 0, onDone = null;
  const fx = (n) => { try { sfx[n]?.(); } catch (e) { } };
  function go(place, face = 0) {
    for (const k in places) places[k].g.visible = k === place;
    here = place; facing = face; yaw = targetYaw();
    const p = places[place];
    bulb.position.set(...p.light); bulb.color.setHex(p.bulb); bulb.distance = p.under ? 16 : 9;
    scene.fog.color.setHex(p.fog[0]); scene.fog.density = p.fog[1]; renderer.setClearColor(p.fog[0]);
    amb.color.setHex(p.under ? 0x80c0c0 : 0xffffff); amb.intensity = p.amb ?? (p.under ? 0.4 : 0.35);
    const eye = place === "street" ? [0, 1.7, 3.5] : place === "landing" ? [0, 1.6, 0.6] : [0, 1.6, 0];
    cam.position.set(...eye);
    where.textContent = p.name;
    state.at = place; save();
    renderBar();
  }
  const targetYaw = () => -facing * PI / 2;
  function turn(d) { facing = (facing + d + 4) % 4; fx("slide"); renderBar(); }
  function say(html, ms = 0) { cap.innerHTML = html; cap.style.display = html ? "block" : "none"; if (ms) setTimeout(() => { if (cap.innerHTML === html) cap.style.display = "none"; }, ms); }
  function save() { onSave?.(state); }
  let onSave = null, fight = null, gate = null;

  // what you can do from where you're looking
  function exits() {
    const e = [];
    if (here === "bedsit" && facing === 0) e.push(state.unlocked ? { label: "Open the door", act: () => { fx("unlock"); go("landing", 0); say("The landing. It's wet. The stairs go down into black water, and the water is very still.", 6000); } } : { label: "Try the door", act: () => use("door") });
    if (here === "landing" && facing === 0) e.push({ label: "Go down the stairs", act: () => use("stairs") });
    if (here === "landing" && facing === 2) e.push({ label: "Back into the bedsit", act: () => go("bedsit", 2) });
    if (here === "shop" && facing === 3) e.push({ label: "Back up the stairs", act: () => go("landing", 2) });
    if (here === "shop" && facing === 2) e.push({ label: "Go out into the street", act: () => use("street") });
    if (here === "street" && facing === 2) e.push({ label: "Back into the bookmaker's", act: () => go("shop", 2) });
    if (here === "street" && facing === 0) e.push(state.thirdOpen ? { label: "Go through the door", act: () => through() } : { label: "Walk to the door", act: () => use("third") });
    return e;
  }
  function renderBar() {
    bar.innerHTML = "";
    const b = (t, f, cls = "") => { const el = document.createElement("button"); el.textContent = t; if (cls) el.className = cls; el.onclick = f; bar.append(el); };
    b("◀", () => turn(-1));
    for (const e of exits()) b(e.label, e.act, "go");
    b("▶", () => turn(1));
  }

  // ---- the padlock: four digits, and the answer is who you are ----
  const pad = $("#r17pad"), disp = pad.querySelector(".disp"), keys = pad.querySelector(".keys");
  let code = "";
  for (const k of ["1", "2", "3", "4", "5", "6", "7", "8", "9", "<", "0", "ok"]) { const el = document.createElement("button"); el.textContent = k; el.dataset.k = k; keys.append(el); }
  pad.addEventListener("click", (e) => {
    const k = e.target.dataset.k; if (!k) return;
    if (k === "x") { pad.style.display = "none"; return; }
    fx("click");
    if (k === "<") code = code.slice(0, -1);
    else if (k === "ok") {
      if (code === String(copyNo)) { state.unlocked = true; save(); pad.style.display = "none"; fx("unlock"); say(`The padlock opens. Of course it does: <b>${copyNo}</b> is who you are.`, 6000); renderBar(); }
      else { fx("creak"); say("The padlock doesn't move. Not that number.", 3000); code = ""; }
    } else if (code.length < 4) code += k;
    disp.textContent = code.padEnd(4, "·");
  });
  function openPad() { code = ""; disp.textContent = "····"; pad.style.display = "block"; }

  // ---- the story is in the things ----
  const TEXT = {
    letters: () => { state.read = (state.read || 0) | 1; save(); return `<b>Letters on the mat.</b> Red-topped ones: VALE HOLDINGS LTD, t/a LUCKYSTRIKE.BET · FINAL DEMAND · £500,000.00. Under them, a cream one: <i>THALASSA DEEP HABITATS · CONTINUITY STUDY. In consideration of the discharge of your debts in full, the volunteer consents to the recording and restoration of his person. Volunteer: 7-HADAL. Ref 17.</i> It's signed. It's your signature.`; },
    calendar: () => `<b>The calendar.</b> March. The 17th is circled in red. In biro: <i>Thalassa. 9am. Bring passport. DON'T BE LATE.</i> Nothing written after it. Nothing on any page after it.`,
    window: () => `<b>The window.</b> It should look down on a high street. It looks out at the deep: black water, and now and then something with a light on its head, going past. The glass is cold. There's a little brass plate on the frame: <i>RECONSTRUCTED FROM OCCUPANT MEMORY · UNIT 7</i>.`,
    darts: () => `<b>The dartboard.</b> Three darts, all in the treble 17. Somebody was very good at this once, or very lonely.`,
    radio: () => `<b>The radio.</b> The shipping forecast, very faint. <i>"...Thalassa, Hadal. No ships. No ships. No ships..."</i>`,
    bed: () => `<b>The bed.</b> It's still warm. There's a dent in the pillow the shape of your head. On the bedside table, a tin with the lid off. PROTEIN, RECLAIMED.`,
    tv: () => `<b>The television.</b> Static, and every so often a title card: <i>THE SEVENTEENTH CARD</i>. You've seen this film. You've seen it so many times you could tell them how it ends.`,
    fridge: () => `<b>The fridge.</b> A list in blue biro: <i>1. Pay them back. 2. Ring the number. 3. The lock: who you are.</i> A postcard of a pier, signed only <b>17</b>: <i>Wish you were here. You are.</i> Inside, four cans and a tin with a lot number on the bottom.`,
    laptop: () => `<b>The laptop.</b> LuckyStrike.bet, still logged in. Balance £0.00. Session time: 4,111 days. A pop-up nobody closed: <i>Congratulations! Your debt has been sold to our partner, Thalassa Deep Habitats. No further action is required.</i>`,
    mirror: () => `<b>The mirror.</b> Your face, in Thalassa overalls. Something is stencilled across your chest, back to front, the way mirrors do: you read it slowly. <b>COPY ${copyNo}</b>.`,
    door: () => state.unlocked ? "" : `<b>The door.</b> Brass 17 on the outside, you'd guess, though you've never seen the outside. A padlock on this side, four wheels. Somebody locked himself in.`,
    cupboard: () => { if (state.helmet) return `<b>The dive store.</b> Empty hooks now.`; state.helmet = true; save(); fx("take"); return `<b>The dive store.</b> One helmet on a hook, the same model as the ones in the cabin. THALASSA on the brow. You take it. It fits you exactly. Of course it does.`; },
    phone: () => { if (state.rang) return `<b>The payphone.</b> Dead now.`; state.rang = true; save(); return `<b>The payphone.</b> There's a number scratched into the paint, the helpline from the leaflet. You ring it. It rings for a long time. Then a woman's voice, very calm: <i>"Thalassa Deep Habitats. You're through to Unit 7. Hello, Occupant. You're out of bed."</i> You put it down.`; },
    stairs: () => { if (!state.helmet) return `<b>The stairs.</b> They go down into water so black it looks solid. You'd need a helmet. Somebody would keep those somewhere.`; fx("splash"); go("shop", 0); return `You put the helmet on and walk down into the water. At the bottom of the stairs: the bookmaker's. Of course. You always lived over the bookmaker's.`; },
    bookie: () => state.beat ? `<b>The man behind the counter.</b> He's made of betting slips, and he's stopped moving. In his hand, a slip for you: <i>Ref 17. Stake: one life. Odds 4111/1. Result: PAID.</i>` : null,
    fruit: () => `<b>The fruit machine.</b> 7, 7, 7. It's been paying out for years and there's nobody to collect.`,
    street: () => { if (!state.beat) return `<b>The street door.</b> Locked. The key is on a chain round the neck of the man behind the counter.`; go("street", 0); fx("creak"); return `You push the door. Outside isn't the high street. It's a street at the bottom of the sea, and you know every building on it.`; },
    upstairs: () => { go("landing", 2); return ""; },
    meridian: () => `<b>THE MERIDIAN.</b> A casino, its sign still flickering pink under eleven kilometres of water. You know this place. You've never been here. You've dreamed about it every night in that bed.`,
    diner: () => `<b>DOLORES'S.</b> A diner. Through the window, a cup still on the counter, and someone's usual, poured and waiting.`,
    pawn: () => `<b>The pawnbroker's.</b> In the window, a wedding ring, a watch, a dartboard. All tagged REF 17.`,
    hotel: () => `<b>The hotel.</b> Every window dark except one, on the seventeenth floor. Somebody up there is watching the street.`,
    back: () => { go("shop", 2); return ""; },
    third: () => gate(),
  };
  async function use(id) {
    if (id === "bookie" && !state.beat) {
      say("<b>The man behind the counter</b> looks up. He's made of betting slips, and they rustle when he talks. <i>\"Street door key? You'll have to win it. Sit down. I'll deal.\"</i>");
      bar.innerHTML = "";
      const b = document.createElement("button"); b.className = "go"; b.textContent = "Sit down at the counter"; b.onclick = async () => {
        root.style.display = "none"; cancelAnimationFrame(raf);
        const r = await fight();
        root.style.display = "block"; loop();
        if (r === "win") { state.beat = true; save(); fx("take"); say("He pushes the key across the counter, and a betting slip with it: <i>Ref 17. Stake: one life. Odds 4111/1. Result: PAID.</i> <b>The street door is open.</b>"); }
        else say("He gathers the cards. <i>\"House wins. It always does. Sit down again whenever you like.\"</i>");
        renderBar();
      };
      const n = document.createElement("button"); n.textContent = "Not yet"; n.onclick = () => { say(""); renderBar(); };
      bar.append(b, n);
      return;
    }
    if (id === "door" && !state.unlocked) { say(TEXT.door()); openPad(); return; }
    const t = TEXT[id]?.();
    if (t) say(t);
    if (t === undefined || t === null) return;
  }

  // tapping things
  const ray = new THREE.Raycaster(), v2 = new THREE.Vector2();
  let downAt = null;
  renderer.domElement.addEventListener("pointerdown", (e) => { downAt = [e.clientX, e.clientY]; });
  renderer.domElement.addEventListener("pointerup", (e) => {
    if (!downAt) return;
    const dx = e.clientX - downAt[0]; downAt = null;
    if (Math.abs(dx) > 60) return turn(dx > 0 ? -1 : 1); // a swipe turns you
    const r = renderer.domElement.getBoundingClientRect();
    v2.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(v2, cam);
    const hit = ray.intersectObjects(places[here].g.children, true).find((h) => h.object.userData.id);
    if (hit) use(hit.object.userData.id); else say("");
  });
  addEventListener("keydown", (e) => { if (root.style.display !== "block") return; if (e.key === "ArrowLeft" || e.key === "a") turn(-1); if (e.key === "ArrowRight" || e.key === "d") turn(1); });
  $("#r17leave").onclick = () => close();

  function loop() {
    raf = requestAnimationFrame((t) => {
      const dt = Math.min(50, t - (last || t)); last = t;
      const ty = targetYaw();
      let d = ty - yaw; while (d > PI) d -= 2 * PI; while (d < -PI) d += 2 * PI;
      yaw += d * Math.min(1, dt / 140);
      cam.rotation.y = yaw; cam.rotation.x = here === "street" ? 0.05 : -0.04 + Math.sin(t / 2600) * 0.006;
      bulb.intensity = (places[here].under ? 1.1 : 1.3) + (Math.random() < 0.01 ? -0.6 : 0);
      for (const a of anim) a(t);
      renderer.render(scene, cam);
      loop();
    });
  }
  // the third door doesn't open onto anything new: it opens into the mirror of the room you woke in, the real one
  function through() {
    fx("unlock"); say("You step through. The water lets go of you all at once. <i>Somewhere above a bookmaker's, a mirror over a basin goes soft as a held breath.</i>", 4000);
    setTimeout(() => { location.href = "../../high-roller/play/?vale=1"; }, 2600);
  }
  function close() { root.style.display = "none"; cancelAnimationFrame(raf); say(""); pad.style.display = "none"; const d = onDone; onDone = null; d?.(); }

  return {
    open({ saved, onSave: s, fight: f, gate: gt }) {
      state = saved || {}; onSave = s; fight = f;
      gate = () => { const r = gt(); say(r.text); if (r.open) { fx("unlock"); if (!state.thirdOpen) { state.thirdOpen = true; save(); renderBar(); } } return ""; };
      root.style.display = "block"; resize(); go(state.at || "bedsit", state.at ? 0 : 2); loop();
      if (!state.woke) { state.woke = true; save(); say("You wake up in a bed. Not a bunk: a bed, with a dent in the pillow. A bare bulb. A fridge humming. A television hissing to itself. You know this room. You've never been in it. <b>Tap things to look at them. Turn with the arrows, or swipe.</b>"); }
      return new Promise((r) => { onDone = r; });
    },
    say, close, TEXT, state: () => state, go, use,
  };
}
