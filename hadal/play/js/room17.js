// room17.js — Pod 17. Not a pod: a bedsit over a bookmaker's, eleven kilometres
// down. MOTHER rebuilt it from the first occupant's memory, so the first copy would
// wake up somewhere it knew. You can leave the bedroom. Downstairs the bookmaker's
// is underwater, and past it the street of a town you've only ever dreamed about,
// and at the end of the street, a door with two keyholes.
// First person, one spot per place, turn and tap (it works the same on a phone).
// Uses the page's global THREE; draws into its own canvas over the cabin.

import { fine } from "./font.js?v=n0v";
const PI = Math.PI;
const SLAB = '"Zilla Slab", Rockwell, Georgia, serif', HAND = '"Special Elite", "Courier New", monospace';
const FACE = ["north", "east", "south", "west"];

// ---- textures: drawn in small units on fine canvases ----
function canvasTex(w, h, draw) {
  const c = fine(w, h), g = c.getContext("2d");
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; t.encoding = THREE.sRGBEncoding;
  t.userData = { c, g, draw };
  return t;
}
function label(g, text, x, y, { size = 10, col = "#222", font = SLAB, align = "center" } = {}) {
  g.fillStyle = col; g.font = `bold ${size}px ${font}`; g.textAlign = align; g.textBaseline = "middle"; g.fillText(text, x, y);
}
function lines(g, list, x, y, { size = 7, col = "#333", lh = 9 } = {}) {
  g.fillStyle = col; g.font = `${size}px ${HAND}`; g.textAlign = "left"; g.textBaseline = "top";
  list.forEach((l, i) => g.fillText(l, x, y + i * lh));
}
// ---- the places: each is one picture all the way round, modelled and lit in Blender (hadal/art/room17.py) from
// exactly where you stand, with holes in it where something behind it moves. Positions are metres, y up. ----
const V = "r1", DIR = "assets/room17/";
const LAT = 65 * PI / 180;                       // how far up and down the pictures go
const PANO = {
  uniforms: () => ({ base: { value: null }, pulse: { value: null }, k: { value: 1 }, t: { value: 0 }, wet: { value: 0 }, dim: { value: 1 } }),
  vertexShader: "varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); }",
  fragmentShader: `uniform sampler2D base, pulse; uniform float k, t, wet, dim; varying vec3 d;
void main(){
  vec3 n = normalize(d); float lon = atan(n.x, -n.z), lat = asin(clamp(n.y, -1.0, 1.0));
  // the water moves everything a little, never by the same amount
  lon += wet * (sin(lat * 23.0 + t * 0.9) * 0.0022 + sin(lat * 57.0 - t * 1.4 + lon * 3.0) * 0.0009); lat += wet * sin(lon * 19.0 + t * 0.7) * 0.0018;
  vec2 u = vec2(lon / ${(2 * PI).toFixed(6)} + 0.5, lat / ${(2 * LAT).toFixed(6)} + 0.5);
  vec4 a = texture2D(base, u); vec3 b = texture2D(pulse, u).rgb * k;
  float c = sin(n.x * 21.0 + sin(n.z * 17.0 + t * 0.8) * 1.7 + t * 0.6) * sin(n.z * 19.0 + sin(n.x * 13.0 - t * 0.7) * 1.9);
  vec3 o = (1.0 - (1.0 - a.rgb) * (1.0 - b)) * (1.0 + wet * 0.10 * c * step(n.y, 0.35)) * dim;
  gl_FragColor = vec4(o, a.a);
}`,
};
const live = (tex, extra = {}) => new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, ...extra });
function plane(w, h, m, order) { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.renderOrder = order; return o; }
function at(o, x, y, z, ry = 0) { o.position.set(x, y, z); o.rotation.y = ry; return o; }

export function buildRoom17({ copyNo = 4111, onSay, sfx = {} }) {
  // ---- DOM ----
  const root = document.createElement("div"); root.id = "room17";
  root.innerHTML = `<style>
#room17{position:fixed;inset:0;z-index:60;background:#000;color:#e8e0cc;font-family:var(--mono,monospace);display:none;touch-action:none}
#room17 canvas{position:absolute;inset:0;width:100%;height:100%;}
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
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.NoToneMapping;
  root.prepend(renderer.domElement);
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(68, 1, 0.05, 60);
  cam.rotation.order = "YXZ";
  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    cam.aspect = w / h; cam.fov = w < h ? 86 : 68; cam.updateProjectionMatrix();
  }
  addEventListener("resize", resize);

  const sky = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), new THREE.ShaderMaterial({ uniforms: PANO.uniforms(), vertexShader: PANO.vertexShader, fragmentShader: PANO.fragmentShader, side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false }));
  sky.renderOrder = 5; sky.frustumCulled = false; scene.add(sky); const U = sky.material.uniforms;
  const loader = new THREE.TextureLoader(), pics = {};
  // each place's two pictures: what's always lit, and what flickers
  function picture(k) {
    return pics[k] || (pics[k] = Promise.all(["", "_p"].map((n) => new Promise((ok) => loader.load(`${DIR}r17_${k}${n}.webp?v=${V}`, (t) => { t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.wrapS = THREE.RepeatWrapping; renderer.initTexture(t); ok(t); }, undefined, () => ok(null))))));
  }

  const places = {}, unseen = new THREE.MeshBasicMaterial({ visible: false });
  // somewhere to stand, what's in reach of it, and what moves there
  function place(k, name, eye, looks, things, { under = 0, pulse = () => 1 } = {}) {
    const g = new THREE.Group(); g.visible = false; scene.add(g);
    for (const [id, x, y, z, w, h, d] of things) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), unseen); m.position.set(x, y, z); m.userData.id = id; g.add(m); }
    return places[k] = { g, name, eye, looks, under, pulse, anim: [], add(o) { g.add(o); return o; } };
  }

  // ---------- the bedsit: the same one, to the inch ----------
  {
    let tv = 1;
    const p = place("bedsit", "Pod 17 · the bedsit", [3, 1.6, 2.4], { door: [4.75, 1.15, 4.5], mirror: [2.55, 1.3, 4.5], tv: [1.0, 1.0, 4.25], window: [0, 1.35, 3.1], bed: [0.7, 0.75, 0.9], desk: [2.6, 1.05, 0], darts: [4.1, 1.45, 0], fridge: [5.6, 1.1, 1.9] }, [
      ["door", 5.05, 1.05, 4.47, 0.98, 2.1, 0.1], ["letters", 5.03, 0.06, 3.96, 0.9, 0.12, 0.72], ["calendar", 3.6, 1.53, 0.03, 0.38, 0.52, 0.06], ["window", -0.02, 1.55, 3.3, 0.1, 1.15, 1.3],
      ["darts", 4.4, 1.73, 0.05, 1.25, 0.68, 0.1], ["radio", 1.5, 1.52, 0.15, 0.42, 0.3, 0.2], ["bed", 0.52, 0.45, 1.1, 1.05, 0.9, 2.05], ["bed", 1.26, 0.35, 0.62, 0.36, 0.7, 0.36], ["tv", 1.1, 0.7, 4.22, 1.05, 1.05, 0.5],
      ["fridge", 5.7, 0.8, 2.05, 0.62, 1.6, 0.66], ["laptop", 2.7, 0.86, 0.34, 0.44, 0.32, 0.36], ["mirror", 3, 1.52, 4.48, 0.68, 0.96, 0.06],
    ], { pulse: () => tv });
    // the window: the sea, and what lives in it
    const sea = canvasTex(256, 236, (c, w, h) => {});
    p.add(at(plane(1.35, 1.24, live(sea), 1), -0.25, 1.55, 3.3, PI / 2));
    const fish = ["angler", "lanternfish", "barreleye", "gulper", "dragonfish", "hatchetfish"].map((n) => { const i = new Image(); i.src = `../../art/creatures/${n}.webp`; return i; });
    let fx = 1.4, who = 0, dir = -1, deep = 0.5, seaT = 0; const motes = Array.from({ length: 46 }, () => [Math.random(), Math.random(), 0.4 + Math.random()]);
    p.anim.push((t) => {
      if (t - seaT < 40) return; const dt = Math.min(0.1, (t - seaT) / 1000); seaT = t; const c = sea.userData.g, w = 256, h = 236;
      const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#0b3a4a"); gr.addColorStop(0.45, "#06212e"); gr.addColorStop(1, "#010609"); c.fillStyle = gr; c.fillRect(0, 0, w, h);
      fx += dir * dt * (0.10 + deep * 0.06); if (fx < -0.6 || fx > 1.6) { dir = Math.random() < 0.5 ? 1 : -1; fx = dir > 0 ? -0.55 - Math.random() * 1.5 : 1.55 + Math.random() * 1.5; who = Math.floor(Math.random() * fish.length); deep = Math.random(); fx = Math.max(-1.9, Math.min(2.9, fx)); if (fx < -0.6 || fx > 1.6) fx = dir > 0 ? -0.58 : 1.58; }
      const im = fish[who];
      if (im.complete && im.naturalWidth) { const s = 0.62 + deep * 0.5, x = fx * w, y = h * (0.42 + deep * 0.16) + Math.sin(t / 900) * 5; c.save(); c.translate(x, y); c.scale(dir < 0 ? s : -s, s); c.globalAlpha = 0.45 + deep * 0.5; c.drawImage(im, -152 * 0.8, -112 * 0.8, 304 * 0.8, 224 * 0.8); c.restore(); }
      c.fillStyle = "#a8dce4"; for (const m of motes) { m[1] = (m[1] + dt * 0.03 * m[2]) % 1; m[0] = (m[0] + dt * 0.012) % 1; c.globalAlpha = 0.10 + 0.22 * m[2]; c.fillRect(m[0] * w, m[1] * h, 0.7 * m[2] + 0.3, 0.7 * m[2] + 0.3); } c.globalAlpha = 1;
      sea.needsUpdate = true;
    });
    // the television: snow, and every so often the title of the film
    const scr = canvasTex(192, 106, () => {}), sn = document.createElement("canvas"); sn.width = 192; sn.height = 106; const sg = sn.getContext("2d"), noise = sg.createImageData(192, 106); let tvT = 0;
    p.add(at(plane(0.90, 0.50, live(scr), 1), 1.10, 0.91, 4.30, PI));
    p.anim.push((t) => {
      if (t - tvT < 55) return; tvT = t; const c = scr.userData.g, d = noise.data, title = Math.floor(t / 2600) % 4 === 3, bar = (t / 14) % 140 - 20;
      for (let i = 0, y = 0; y < 106; y++) for (let x = 0; x < 192; x++, i += 4) { const v = (Math.random() * 150 + (Math.abs(y - bar) < 9 ? 70 : 0)) * (title ? 0.32 : 1); d[i] = v * 0.86; d[i + 1] = v * 0.95; d[i + 2] = v * 1.08; d[i + 3] = 255; }
      sg.putImageData(noise, 0, 0); c.drawImage(sn, 0, 0, 192, 106);
      if (title) { const j = Math.random() < 0.15 ? 3 : 0; label(c, "THE", 96 + j, 34, { size: 11, col: "#d9c890" }); label(c, "SEVENTEENTH", 96 - j, 53, { size: 19, col: "#f0dc98" }); label(c, "CARD", 96, 73, { size: 19, col: "#f0dc98" }); }
      scr.needsUpdate = true; tv = (title ? 0.45 : 0.75) + Math.random() * 0.3;
    });
    const lap = canvasTex(160, 104, (c, w, h) => { c.fillStyle = "#07140c"; c.fillRect(0, 0, w, h); c.fillStyle = "#1c6a39"; c.fillRect(0, 0, w, 17); label(c, "LuckyStrike.bet", 6, 9, { size: 11, col: "#f3e9a6", align: "left" }); label(c, "£0.00", 152, 9, { size: 10, col: "#fff", align: "right" }); lines(c, ["session  4,111 days", "last bet  £500,000", "result  lost"], 8, 25, { size: 9, lh: 12, col: "#8fe6a8" }); c.fillStyle = "#e9e4d4"; c.fillRect(24, 62, 112, 34); label(c, "CONGRATULATIONS!", 80, 71, { size: 8.5, col: "#8a1c16" }); label(c, "Your debt has been sold.", 80, 81, { size: 7, col: "#333" }); c.fillStyle = "#1c6a39"; c.fillRect(66, 86, 28, 8); label(c, "OK", 80, 90, { size: 6, col: "#fff" }); });
    { const o = plane(0.36, 0.24, live(lap), 1); o.position.set(2.70, 0.774, 0.235); o.rotation.x = -0.28; o.translateY(0.122); o.translateZ(-0.004); p.add(o); }
    // across his chest, back to front, the way mirrors do: he's as far behind the glass as you are in front of it
    const chest = canvasTex(120, 56, (c, w, h) => { c.clearRect(0, 0, w, h); c.translate(w, 0); c.scale(-1, 1); label(c, "COPY", 60, 14, { size: 20, col: "rgba(236,226,196,.92)" }); label(c, String(copyNo), 60, 38, { size: 28, col: "rgba(236,226,196,.92)" }); });
    p.add(at(plane(0.33, 0.154, live(chest), 8), 3, 1.29, 6.45, PI));
  }

  // ---------- the landing: stairs, going down into black water ----------
  place("landing", "Pod 17 · the landing", [0, 1.6, 0.6], { stairs: [0, 0.85, -1.6], phone: [0.95, 1.4, -0.35], meter: [1, 1.4, 0.9], back: [0, 1.25, 2], corner: [-0.95, 1.4, 1.3], cupboard: [-0.75, 1.3, 0.3] }, [
    ["stairs", 0, -0.55, -2.3, 1.95, 1.3, 2.4], ["back", 0, 1.05, 1.97, 0.95, 2.1, 0.1], ["cupboard", -0.82, 0.95, 0.3, 0.38, 1.9, 1.08], ["phone", 0.86, 1.42, -0.35, 0.3, 1.0, 0.66], ["phone", 0.98, 1.42, 0.28, 0.05, 0.28, 0.22],
  ], { pulse: (t) => 0.75 + Math.sin(t / 1700) * 0.18 + Math.sin(t / 610) * 0.07 });

  // things adrift in the water: specks, and in the shop, slips
  const speck = canvasTex(16, 16, (c) => { const r = c.createRadialGradient(8, 8, 0, 8, 8, 8); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = r; c.fillRect(0, 0, 16, 16); });
  function snow(p, n, R, size, col) {
    const a = new Float32Array(n * 3), [ex, ey, ez] = p.eye; for (let i = 0; i < n; i++) { a[i * 3] = ex + (Math.random() - 0.5) * R * 2; a[i * 3 + 1] = ey + (Math.random() - 0.5) * R * 1.2; a[i * 3 + 2] = ez + (Math.random() - 0.5) * R * 2; }
    const ge = new THREE.BufferGeometry(); ge.setAttribute("position", new THREE.BufferAttribute(a, 3)); const o = new THREE.Points(ge, new THREE.PointsMaterial({ map: speck, color: col, size, sizeAttenuation: true, transparent: true, opacity: 0.55, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending })); o.renderOrder = 9; o.frustumCulled = false; p.add(o); let last = 0;
    p.anim.push((t) => { const dt = Math.min(0.05, (t - last) / 1000); last = t; for (let i = 0; i < n; i++) { a[i * 3] += (Math.sin(t / 3100 + i) * 0.05 + 0.03) * dt; a[i * 3 + 1] -= (0.03 + (i % 7) * 0.008) * dt; if (a[i * 3 + 1] < ey - R * 0.6) a[i * 3 + 1] += R * 1.2; if (a[i * 3] > ex + R) a[i * 3] -= R * 2; } ge.attributes.position.needsUpdate = true; });
  }

  // ---------- the bookmaker's, under water ----------
  {
    const p = place("shop", "Pod 17 · downstairs", [0, 1.6, 0.35], { counter: [0, 1.5, -2.3], screens: [2.9, 1.7, -0.9], fruit: [2.6, 1.2, 0.55], street: [0, 1.35, 3], pages: [-2.9, 1.6, 1.4], stairs: [-3, 1.35, -0.4] }, [
      ["bookie", 0, 1.5, -2.35, 1.3, 1.0, 0.6], ["bookie", 0, 0.55, -1.95, 4.3, 1.12, 0.7], ["fruit", 2.62, 0.86, 0.55, 0.62, 1.75, 0.8], ["street", 0, 1.12, 2.98, 1.2, 2.3, 0.1], ["upstairs", -3, 1.2, -0.4, 0.1, 2.35, 1.35],
    ], { under: 0.8, pulse: (t) => (Math.sin(t / 90) + Math.sin(t / 37) > 1.55 || (t % 7400) < 160 ? 0.35 : 0.92 + Math.sin(t / 240) * 0.08) });
    // three televisions, still showing the racing, though everybody's long gone home
    const horse = (c, x, y, s, col, ph) => {
      c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = col; c.strokeStyle = col; c.lineCap = "round";
      c.beginPath(); c.ellipse(0, 0, 7.5, 3.1, -0.06, 0, 7); c.fill(); c.lineWidth = 2.6; c.beginPath(); c.moveTo(6, -1.5); c.lineTo(10.5, -5.5); c.stroke(); c.beginPath(); c.ellipse(12, -5.6, 2.7, 1.3, 0.55, 0, 7); c.fill();
      c.lineWidth = 1.15; for (const [lx, o] of [[-5.5, 0], [-4.5, 0.6], [4.5, 2.6], [5.8, 3.2]]) { const a = Math.sin(ph + o) * 0.95; c.beginPath(); c.moveTo(lx, 1.5); c.lineTo(lx + Math.sin(a) * 4, 5); c.lineTo(lx + Math.sin(a) * 6.4 - Math.max(0, Math.cos(ph + o)) * 2.4, 8.2); c.stroke(); }
      c.beginPath(); c.moveTo(-7, -1); c.quadraticCurveTo(-11, -1.5 + Math.sin(ph) * 0.8, -12.5, 1.5); c.stroke(); c.restore();
    };
    const jock = ["#e8c04a", "#d23a2e", "#f0f0ea", "#58a8e0", "#7ad07a"];
    [[2.93, -1.35, -PI / 2], [2.93, -0.10, -PI / 2], [-2.93, 1.35, PI / 2]].forEach(([x, z, ry], i) => {
      const tx = canvasTex(180, 102, () => {}); p.add(at(plane(1.04, 0.60, live(tx), 1), x, 2.12, z, ry)); let last = i * 20;
      p.anim.push((t) => {
        if (t - last < 60) return; last = t; const c = tx.userData.g, T = t / 1000 + i * 31, w = 180, h = 102;
        c.fillStyle = "#0b2f38"; c.fillRect(0, 0, w, 40); c.fillStyle = "#123c2a"; for (let k = 0; k < 9; k++) { const q = ((k * 26 - T * 34) % 234 + 234) % 234 - 26; c.beginPath(); c.ellipse(q, 40, 16, 8 + (k % 3) * 3, 0, PI, 0); c.fill(); }
        c.fillStyle = "#1e6b34"; c.fillRect(0, 40, w, 62); c.fillStyle = "#26803f"; for (let k = 0; k < 8; k += 2) c.fillRect(((k * 30 - T * 95) % 240 + 240) % 240 - 30, 40, 30, 62);
        for (let k = 0; k < 5; k++) { const hx = 88 + Math.sin(T * 0.23 + k * 1.7 + i) * 46 + k * 3, hy = 47 + k * 8, ph = T * 11 + k * 1.9; horse(c, hx, hy, 1.05 + k * 0.09, ["#3a2212", "#24160e", "#5a3a20", "#1a1210", "#6a4a30"][k], ph); c.fillStyle = jock[k]; c.beginPath(); c.ellipse(hx + 0.5, hy - 5 - Math.abs(Math.sin(ph)) * 0.8, 3, 2.3, -0.5, 0, 7); c.fill(); }
        c.strokeStyle = "#e8e8e0"; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, 90); c.lineTo(w, 90); c.stroke(); for (let k = 0; k < 8; k++) { const q = ((k * 30 - T * 150) % 240 + 240) % 240 - 30; c.beginPath(); c.moveTo(q, 90); c.lineTo(q, 101); c.stroke(); }
        c.fillStyle = "rgba(6,10,12,.82)"; c.fillRect(0, 0, w, 12); label(c, ["17.17 THALASSA", "4.11 HADAL", "REPLAY"][i], 5, 6.5, { size: 8, col: "#f0dc98", align: "left" }); label(c, "REF 17  " + ["4111/1", "PAID", "LAST"][i], w - 5, 6.5, { size: 8, col: "#e8e8e0", align: "right" });
        c.fillStyle = "rgba(0,0,0,.16)"; for (let y = 0; y < h; y += 2) c.fillRect(0, y, w, 0.8); if (Math.random() < 0.06) { c.fillStyle = "rgba(180,255,220,.25)"; c.fillRect(0, Math.random() * h, w, 6); }
        tx.needsUpdate = true;
      });
    });
    const st = canvasTex(40, 62, (c, w, h) => { c.fillStyle = "#e8e0c8"; c.fillRect(0, 0, w, h); c.fillStyle = "#1d6a3a"; c.fillRect(0, 0, w, 9); label(c, "LUCKYSTRIKE", 20, 5, { size: 5, col: "#fff" }); c.fillStyle = "#6a6a88"; for (let i = 0; i < 6; i++) c.fillRect(5, 16 + i * 6, 30 - (i * 7) % 13, 1); label(c, "REF 17", 20, 55, { size: 7, col: "#23235a" }); });
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * 6.28 + 0.35, d = 1.25 + (i % 3) * 0.35, o = at(plane(0.075, 0.116, live(st, { side: THREE.DoubleSide, color: 0x9cc8b4 }), 8), Math.cos(a) * d, 0.7 + (i * 0.37) % 1.5, 0.35 + Math.sin(a) * d); p.add(o); const y0 = o.position.y;
      p.anim.push((t) => { o.position.y = y0 + Math.sin(t / 3300 + i * 2) * 0.12; o.rotation.set(t / 5200 + i, t / 4100 + i * 2, Math.sin(t / 2700 + i) * 0.5); });
    }
    snow(p, 170, 2.6, 0.014, 0xa8f0d8);
  }

  // ---------- the street at the bottom of the sea ----------
  {
    let sag = 0;
    const p = place("street", "Pod 17 · the street", [0, 1.7, 3.5], { third: [0, 2.6, -15.5], diner: [6, 3.0, -5.6], hotel: [6, 3.6, 2.2], corner: [4.6, 2.4, 9], back: [0, 2.6, 11.5], far: [-5, 2.4, 8.6], pawn: [-6, 2.8, 1.0], meridian: [-6, 4.4, -6.0] }, [
      ["meridian", -9.5, 7.5, -8.5, 7, 15, 12], ["diner", 9, 2.1, -7.2, 6, 4.4, 8], ["pawn", -9, 3, 1, 6, 6, 6], ["hotel", 9.5, 4.6, 1.6, 7, 9.2, 8], ["hotel", 5.4, 6.6, -1.6, 1, 5.6, 0.4], ["hotel", 26, 28, -33, 11, 58, 9], ["back", 0, 3, 14.5, 8, 6.4, 6], ["third", 0, 3.2, -15.5, 6, 6.8, 1.6],
    ], { under: 1, pulse: (t) => { if (!sag && Math.random() < 0.004) sag = t + 90 + Math.random() * 260; if (sag && t > sag) sag = 0; return (sag ? 0.35 + Math.random() * 0.3 : 1) * (0.93 + Math.sin(t / 700) * 0.07); } });
    // what goes by overhead
    ["angler", "gulper", "frilled", "lanternfish"].forEach((n, i) => {
      const m = live(loader.load(`../../art/creatures/${n}.webp`, (x) => { x.encoding = THREE.sRGBEncoding; }), { color: [0x7fb8c8, 0x5a8ca0, 0x4f8296, 0x8cc4d0][i], opacity: 0 }), s = [2.6, 5.2, 6.4, 1.5][i], o = plane(s * 304 / 224, s, m, 7), R = [9, 15, 18, 7][i], y = [4.2, 9.5, 11, 3.2][i], w = [26000, 41000, 53000, 19000][i]; p.add(o);
      p.anim.push((t) => { const a = t / w * 6.28 + i * 1.9; o.position.set(p.eye[0] + Math.sin(a) * R, y + Math.sin(t / 2300 + i) * 0.35, p.eye[2] - Math.cos(a) * R); o.lookAt(cam.position); o.scale.x = 1; m.opacity = 0.8 * Math.max(0, Math.min(1, (o.position.y - 1) / 2)) * (0.55 + 0.45 * Math.sin(t / 7000 + i * 2)); });
    });
    snow(p, 260, 7, 0.03, 0x9cd8e8);
  }

  // ---------- running it ----------
  let state = null, here = "bedsit", yaw = 0, pitch = 0, offered = "", raf = 0, last = 0, onDone = null;
  const aim = { yaw: 0, pitch: 0 }; let asking = false;
  const fx = (n) => { try { sfx[n]?.(); } catch (e) { } };
  // which way something is from where you stand
  const toward = ([x, y, z]) => { const e = places[here].eye, dx = x - e[0], dz = z - e[2]; return { yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(y - e[1], Math.hypot(dx, dz)) }; };
  const turnBy = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const maxPitch = () => Math.max(0.1, LAT - cam.fov * PI / 360 - 0.02);
  function look(name, now) { const q = toward(places[here].looks[name]); aim.yaw = q.yaw; aim.pitch = Math.max(-maxPitch(), Math.min(maxPitch(), q.pitch)); if (now) { yaw = aim.yaw; pitch = aim.pitch; } }
  let shown = null;
  function go(k, facing) {
    const p = places[k]; for (const n in places) places[n].g.visible = n === k;
    here = k; cam.position.set(...p.eye); look(p.looks[facing] ? facing : Object.keys(p.looks)[0], true);
    where.textContent = p.name; state.at = k; save(); offered = ""; renderBar(); U.wet.value = p.under; U.dim.value = 0; shown = null;
    picture(k).then(([a, b]) => { if (here !== k) return; U.base.value = a; U.pulse.value = b; shown = performance.now(); });
    for (const n of { bedsit: ["landing"], landing: ["shop"], shop: ["street"], street: [] }[k]) picture(k).then(() => picture(n)); // have the next one ready
  }
  // the arrows turn you to the next thing worth looking at, that way: further at a time on a wide screen
  function turn(d) {
    const step = cam.aspect > 1 ? 1.05 : 0.5, L = Object.keys(places[here].looks).map((n) => { const q = toward(places[here].looks[n]); let a = turnBy(q.yaw - aim.yaw) * -d; if (a < 0.03) a += 2 * PI; return [a, n]; }).sort((x, y) => x[0] - y[0]);
    const near = L.filter((x) => x[0] <= Math.max(step, L[0][0]) + 0.001); look(near[near.length - 1][1]); fx("slide");
  }
  function say(html, ms = 0) { cap.innerHTML = html; cap.style.display = html ? "block" : "none"; if (ms) setTimeout(() => { if (cap.innerHTML === html) cap.style.display = "none"; }, ms); }
  function save() { onSave?.(state); }
  let onSave = null, fight = null, gate = null;

  // what you can do from where you're looking
  function exits() {
    const e = [], facing = (n) => Math.abs(turnBy(toward(places[here].looks[n]).yaw - aim.yaw)) < (cam.aspect > 1 ? 0.62 : 0.36);
    if (here === "bedsit" && facing("door")) e.push(state.unlocked ? { label: "Open the door", act: () => { fx("unlock"); go("landing", "stairs"); say("The landing. It's wet. The stairs go down into black water, and the water is very still.", 6000); } } : { label: "Try the door", act: () => use("door") });
    if (here === "landing" && facing("stairs")) e.push({ label: "Go down the stairs", act: () => use("stairs") });
    if (here === "landing" && facing("back")) e.push({ label: "Back into the bedsit", act: () => use("back") });
    if (here === "shop" && facing("counter") && !state.beat) e.push({ label: "Go up to the counter", act: () => use("bookie") });
    if (here === "shop" && facing("stairs")) e.push({ label: "Back up the stairs", act: () => use("upstairs") });
    if (here === "shop" && facing("street")) e.push({ label: "Go out into the street", act: () => use("street") });
    if (here === "street" && facing("back")) e.push({ label: "Back into the bookmaker's", act: () => use("back") });
    if (here === "street" && facing("third")) e.push(state.thirdOpen ? { label: "Go through the door", act: () => through() } : { label: "Walk to the door", act: () => use("third") });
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
    door: () => state.unlocked ? "" : `<b>The door.</b> Brass 17 on the outside, you'd guess, though you've never seen the outside. A padlock on this side, four wheels. Somebody locked themselves in.`,
    cupboard: () => { if (state.helmet) return `<b>The dive store.</b> Empty hooks now.`; state.helmet = true; save(); fx("take"); return `<b>The dive store.</b> One helmet on a hook, the same model as the ones in the cabin. THALASSA on the brow. You take it. It fits you exactly. Of course it does.`; },
    phone: () => { if (state.rang) return `<b>The payphone.</b> Dead now.`; state.rang = true; save(); return `<b>The payphone.</b> There's a number scratched into the paint, the helpline from the leaflet. You ring it. It rings for a long time. Then a woman's voice, very calm: <i>"Thalassa Deep Habitats. You're through to Unit 7. Hello, Occupant. You're out of bed."</i> You put it down.`; },
    stairs: () => { if (!state.helmet) return `<b>The stairs.</b> They go down into water so black it looks solid. You'd need a helmet. Somebody would keep those somewhere.`; fx("splash"); go("shop", "counter"); return `You put the helmet on and walk down into the water. At the bottom of the stairs: the bookmaker's. Of course. You always lived over the bookmaker's.`; },
    bookie: () => state.beat ? `<b>The man behind the counter.</b> He's made of betting slips, and he's stopped moving. In his hand, a slip for you: <i>Ref 17. Stake: one life. Odds 4111/1. Result: PAID.</i>` : null,
    fruit: () => `<b>The fruit machine.</b> 7, 7, 7. It's been paying out for years and there's nobody to collect.`,
    street: () => { if (!state.beat) return `<b>The street door.</b> Locked. The key is on a chain round the neck of the man behind the counter.`; go("street", "third"); fx("creak"); return `You push the door. Outside isn't the high street. It's a street at the bottom of the sea, and you know every building on it.`; },
    upstairs: () => { go("landing", "back"); return ""; },
    meridian: () => `<b>THE MERIDIAN.</b> A casino, its sign still flickering pink under eleven kilometres of water. You know this place. You've never been here. You've dreamed about it every night in that bed.`,
    diner: () => `<b>DOLORES'S.</b> A diner. Through the window, a cup still on the counter, and someone's usual, poured and waiting.`,
    pawn: () => `<b>The pawnbroker's.</b> In the window, a wedding ring, a watch, a dartboard. All tagged REF 17.`,
    hotel: () => `<b>The hotel.</b> The lobby's dark, and so is the tower behind it. Every window except one, up on the seventeenth floor. Somebody up there is watching the street.`,
    back: () => { if (here === "landing") go("bedsit", "desk"); else go("shop", "street"); return ""; },
    third: () => gate(),
  };
  async function use(id) {
    if (id === "bookie" && !state.beat) {
      say("<b>The man behind the counter</b> looks up. He's made of betting slips, and they rustle when he talks. <i>\"Street door key? You'll have to win it. Sit down. I'll deal.\"</i>");
      bar.innerHTML = ""; asking = true;
      const b = document.createElement("button"); b.className = "go"; b.textContent = "Sit down at the counter"; b.onclick = async () => {
        asking = false;
        root.style.display = "none"; cancelAnimationFrame(raf);
        const r = await fight();
        root.style.display = "block"; loop();
        if (r === "win") { state.beat = true; save(); fx("take"); say("He pushes the key across the counter, and a betting slip with it: <i>Ref 17. Stake: one life. Odds 4111/1. Result: PAID.</i> <b>The street door is open.</b>"); }
        else say("He gathers the cards. <i>\"House wins. It always does. Sit down again whenever you like.\"</i>");
        renderBar();
      };
      const n = document.createElement("button"); n.textContent = "Not yet"; n.onclick = () => { asking = false; say(""); renderBar(); };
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
  let down = null;
  const cv = renderer.domElement;
  cv.addEventListener("pointerdown", (e) => { down = { x: e.clientX, y: e.clientY, yaw: aim.yaw, pitch: aim.pitch, far: 0 }; try { cv.setPointerCapture(e.pointerId); } catch (_) { } });
  cv.addEventListener("pointermove", (e) => { // drag to look about
    if (!down) return; const dx = e.clientX - down.x, dy = e.clientY - down.y; down.far = Math.max(down.far, Math.hypot(dx, dy)); if (down.far < 9) return;
    const k = cam.fov * PI / 180 / innerHeight; aim.yaw = down.yaw + dx * k; aim.pitch = Math.max(-maxPitch(), Math.min(maxPitch(), down.pitch + dy * k)); yaw += turnBy(aim.yaw - yaw) * 0.6; pitch += (aim.pitch - pitch) * 0.6;
  });
  cv.addEventListener("pointercancel", () => { down = null; });
  cv.addEventListener("pointerup", (e) => {
    const d = down; down = null; if (!d || d.far >= 9) return;
    const r = cv.getBoundingClientRect();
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
      yaw += turnBy(aim.yaw - yaw) * Math.min(1, dt / 140); pitch += (aim.pitch - pitch) * Math.min(1, dt / 140);
      const p = places[here], sw = p.under ? 1 : 0.4;
      cam.rotation.y = yaw + Math.sin(t / 3900) * 0.006 * sw; cam.rotation.x = pitch + Math.sin(t / 2600) * 0.006 * sw; cam.rotation.z = Math.sin(t / 4700) * 0.008 * (p.under ? 1 : 0);
      U.t.value = (t / 1000) % 6283; U.k.value = p.pulse(t); U.dim.value = shown ? Math.min(1, (performance.now() - shown) / 450) : 0;
      for (const a of p.anim) a(t);
      for (const o of p.g.children) if (o.material !== unseen) o.visible = !!shown;
      const w = exits().map((e) => e.label).join("|"); if (w !== offered && !asking) { offered = w; renderBar(); }
      renderer.render(scene, cam);
      loop();
    });
  }
  // the third door doesn't open onto anything new: it opens into the mirror of the room you woke in, the real one
  function through() {
    fx("unlock"); say("You step through. The water lets go of you all at once. <i>Somewhere above a bookmaker's, a mirror over a basin goes soft as a held breath.</i>", 4000);
    setTimeout(() => { location.href = "../../high-roller/play/?third=1"; }, 2600);
  }
  function close() { root.style.display = "none"; cancelAnimationFrame(raf); say(""); pad.style.display = "none"; const d = onDone; onDone = null; d?.(); }

  return {
    open({ saved, onSave: s, fight: f, gate: gt }) {
      state = saved || {}; onSave = s; fight = f;
      gate = () => { const r = gt(); say(r.text); if (r.open) { fx("unlock"); if (!state.thirdOpen) { state.thirdOpen = true; save(); renderBar(); } } return ""; };
      root.style.display = "block"; resize(); go(state.at || "bedsit", state.at ? "" : "bed"); loop();
      if (!state.woke) { state.woke = true; save(); say("You wake up in a bed. Not a bunk: a bed, with a dent in the pillow. A bare bulb. A fridge humming. A television hissing to itself. You know this room. You've never been in it. <b>Tap things to look at them. Drag to look about, or use the arrows.</b>"); }
      return new Promise((r) => { onDone = r; });
    },
    say, close, TEXT, state: () => state, go: (k, f) => go(k, f), look: (n) => look(n, true), use, places, cam, ready: () => !!shown,
  };
}
