// pack.js — loads a floor modelled and lit in Blender (see vale/art). The light
// is already in the textures; this adds what depends on where you stand:
// reflections, glass, glow. One draw call per room and kind of surface.
/* global THREE */
const K = 4; // texture value 1 is this much light; matches art/bake.py
const tl = new THREE.TextureLoader();
const loadTex = (url, srgb, rep) => new Promise((ok, no) => tl.load(url, (t) => {
  if (srgb) t.encoding = THREE.sRGBEncoding;
  if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = loadTex.aniso || 1; ok(t);
}, undefined, () => no(new Error("couldn't load " + url))));

export async function fetchPack(url) {
  const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`);
  const buf = await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  const n = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
  return { ...head, buf, base: 4 + n };
}

// ---- shaders: standard materials, with the diffuse light swapped for the baked light ----
const VS = (s) => {
  s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWP;\n#ifdef HAS_SPEC\nattribute vec4 spec;\nvarying vec4 vSpec;\n#endif")
    .replace("#include <project_vertex>", "#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;\n#ifdef HAS_SPEC\nvSpec = spec;\n#endif");
};
// reflections that know the size of the room, so a lamp's streak on the floor is under the lamp
const BOX = `
varying vec3 vWP; uniform vec3 uB0; uniform vec3 uB1; uniform vec3 uBc; uniform vec3 uTint;
#ifdef HAS_SPEC
varying vec4 vSpec;
#endif
vec3 roomRay(vec3 v) {
  vec3 p = clamp(vWP, uB0 + 0.02, uB1 - 0.02);
  vec3 m = max((uB1 - p) / v, (uB0 - p) / v);
  return p + v * min(min(m.x, m.y), m.z) - uBc;
}`;
const ENV = () => THREE.ShaderChunk.envmap_physical_pars_fragment.replace("vec4 envMapColor = textureCubeUV( envMap, reflectVec, roughness );", "reflectVec = normalize( roomRay( reflectVec ) ); vec4 envMapColor = textureCubeUV( envMap, reflectVec, roughness );\nenvMapColor.rgb *= uTint;");
function patch(m, room, frag, key) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uB0: { value: room.b0 }, uB1: { value: room.b1 }, uBc: { value: room.c }, uTint: { value: room.tint } });
    VS(s);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\n" + BOX).replace("#include <envmap_physical_pars_fragment>", ENV())
      .replace("#include <lights_fragment_maps>", THREE.ShaderChunk.lights_fragment_maps.replace("iblIrradiance += getIBLIrradiance( geometry.normal );", "").replace("* lightMapIntensity;", "* lightMapIntensity * uTint;"));
    s.fragmentShader = frag(s.fragmentShader);
  };
  m.customProgramCacheKey = () => key;
  m.envMap = room.env; room.mats.push(m); return m;
}
function litMat(tex, room) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: K, envMapIntensity: 1 });
  m.defines = { ...m.defines, HAS_SPEC: 1 };
  return patch(m, room, (f) => f.replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\nmaterial.specularColor = vSpec.rgb * vSpec.rgb; material.roughness = clamp(vSpec.a, 0.05, 1.0); vec3 bk = texture2D(emissiveMap, vUv).rgb; material.diffuseColor = 1.25 * bk / (0.28 + max(bk.r, max(bk.g, bk.b)));")
    .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance *= uTint;"), "vlit");
}
// the same material, darker: a plain clone would lose its shader
export function dimmed(m, r, g, b) {
  const c = m.clone(), k = `vec3(${r.toFixed(3)}, ${g.toFixed(3)}, ${b.toFixed(3)})`;
  c.defines = { ...m.defines };
  c.onBeforeCompile = (s, q) => { m.onBeforeCompile(s, q); s.fragmentShader = s.fragmentShader.replace("material.diffuseColor = 1.25", `material.specularColor *= 0.5 * ${k}; material.diffuseColor = ${k} * 1.25`).replace("totalEmissiveRadiance *= uTint;", `totalEmissiveRadiance *= uTint * ${k};`); };
  c.customProgramCacheKey = () => m.customProgramCacheKey() + k; return c;
}
function shellMat(set, lm, room) {
  const m = new THREE.MeshStandardMaterial({ map: set.c, normalMap: set.n, roughnessMap: set.r, metalnessMap: set.r, roughness: 1, metalness: 1, lightMap: lm, lightMapIntensity: K * Math.PI, envMapIntensity: 1 });
  return patch(m, room, (f) => f, "vshell");
}
function glassMat(room) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.04, metalness: 0, transparent: true, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.4 });
  m.defines = { ...m.defines, HAS_SPEC: 1 };
  return patch(m, room, (f) => f.replace("#include <color_fragment>", "float fr = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 3.0); diffuseColor = vec4(vSpec.rgb * vSpec.rgb * 0.03, clamp(vSpec.a * 0.7 + fr * 0.5, 0.0, 1.0));"), "vglass");
}
export function emitMat(room) {
  const m = new THREE.MeshBasicMaterial({ color: 0xffffff });
  m.onBeforeCompile = (s) => {
    s.uniforms.uTint = { value: room.tint };
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 spec; varying vec4 vSpec;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvSpec = spec;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec4 vSpec; uniform vec3 uTint;").replace("#include <color_fragment>", "diffuseColor.rgb *= vSpec.rgb * vSpec.rgb * (vSpec.a * 255.0 / 16.0) * 0.55;");
  };
  m.customProgramCacheKey = () => "vemit"; return m;
}
// a jar of glowing water, lit from below, dark at the rim
export function jarMat(col) {
  const c = new THREE.Color(col); c.r = Math.pow(c.r, 1.5); c.g = Math.pow(c.g, 1.5); c.b = Math.pow(c.b, 1.5);
  return new THREE.ShaderMaterial({
    uniforms: { uC: { value: c }, uK: { value: 1.5 } },
    vertexShader: "varying vec3 vN; varying vec3 vV; varying float vY; void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = -p.xyz; vY = position.y; gl_Position = projectionMatrix * p; }",
    fragmentShader: "uniform vec3 uC; uniform float uK; varying vec3 vN; varying vec3 vV; varying float vY; void main() { float f = max(0.0, dot(normalize(vN), normalize(vV))); float g = mix(1.7, 0.35, clamp(vY * 0.5 + 0.5, 0.0, 1.0)); gl_FragColor = vec4(uC * uK * g * mix(0.08, 1.0, smoothstep(0.15, 0.95, f)) + pow(f, 40.0) * 0.12 * step(0.01, uK), 1.0); }",
  });
}

// something growing: a wet skin lit from inside, veined, with whatever it is curled up in the middle
export function sacMat(time) {
  return new THREE.ShaderMaterial({
    uniforms: { uK: { value: 1 }, uT: time },
    vertexShader: "varying vec3 vN; varying vec3 vP; varying vec3 vO; void main() { vN = normalize(normal); vP = position; vO = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform float uK; uniform float uT; varying vec3 vN; varying vec3 vP; varying vec3 vO;
float h3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec2 e = vec2(0.0, 1.0);
  return mix(mix(mix(h3(i), h3(i + e.yxx), f.x), mix(h3(i + e.xyx), h3(i + e.yyx), f.x), f.y), mix(mix(h3(i + e.xxy), h3(i + e.yxy), f.x), mix(h3(i + e.xyy), h3(i + e.yyy), f.x), f.y), f.z); }
float vein(vec3 p, float w) { float r = abs(n3(p) + 0.35 * n3(p * 2.7) - 0.67); return 1.0 - smoothstep(0.0, w, r); }
void main() {
  vec3 n = normalize(vN), rd = normalize(vP - vO); float f = max(0.0, -dot(n, rd)), beat = 0.5 + 0.5 * sin(uT * 2.1 + vP.y * 1.5);
  float kick = max(0.0, sin(uT * 0.37) * 4.0 - 3.0) * 0.05, sway = 0.04 * sin(uT * 0.8);
  float s = 1.0;
  #define B(x, y, z, r) { vec3 q = vec3(x + sway, y, z) - vO; float d = length(cross(q, rd)); s *= mix(1.0, smoothstep(r * 0.72, r * 1.30, d), 0.93); }
  B(0.13, 0.24, 0.05, 0.20) B(-0.02, 0.10, 0.0, 0.13) B(-0.11, -0.03, 0.0, 0.16) B(-0.13, -0.20, 0.0, 0.17) B(-0.05, -0.36, 0.0, 0.15) B(0.12 + kick, -0.30, 0.06, 0.09) B(0.21 + kick, -0.20, 0.07, 0.07) B(0.10, -0.02, 0.10, 0.06) B(0.18, 0.04, 0.10, 0.05) B(0.17, -0.42 - kick, 0.04, 0.06)
  float deep = smoothstep(0.0, 0.9, f);
  vec3 c = mix(vec3(0.20, 0.018, 0.004), vec3(1.15, 0.36, 0.045), deep) * mix(1.25, 0.6, smoothstep(-0.9, 0.8, vP.y)) * (0.88 + 0.16 * beat);
  c *= 0.78 + 0.44 * n3(vP * 7.0);
  c *= mix(vec3(0.16, 0.035, 0.03), vec3(1.0), s);
  float v = max(vein(vP * vec3(3.4, 2.3, 3.4) + 7.0, 0.035), 0.6 * vein(vP * 6.5 + 3.0, 0.05)); c = mix(c, vec3(0.16, 0.008, 0.006), v * 0.62);
  vec3 r = reflect(rd, n); float wet = pow(max(0.0, dot(r, normalize(vec3(0.35, 0.85, 0.4)))), 48.0) + 0.4 * pow(max(0.0, dot(r, normalize(vec3(-0.6, 0.7, 0.35)))), 90.0);
  gl_FragColor = vec4(c * uK + vec3(1.0, 0.86, 0.66) * wet * (0.10 + 0.5 * uK) + vec3(0.10, 0.045, 0.02) * pow(1.0 - f, 3.0) * (0.15 + uK), 1.0);
}`,
  });
}

// ---- a pack in the scene ----
export async function buildPack(renderer, scene, base, name, v, rooms, onStep = () => {}) {
  loadTex.aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const pk = await fetchPack(`${base}${name}.bin?v=${v}`); onStep(0.4);
  const kinds = new Set(pk.meshes.map((m) => m.k)), sets = {}, baked = {};
  const jobs = [];
  for (const k of ["p", "u"]) if (kinds.has(k)) jobs.push(loadTex(`${base}${name}_${k}.webp?v=${v}`, true).then((t) => (baked[k] = t)));
  if (kinds.has("shell")) jobs.push(loadTex(`${base}${name}_l.webp?v=${v}`, true).then((t) => (baked.l = t)));
  for (const t of new Set(pk.meshes.map((m) => m.tex).filter(Boolean))) { sets[t] = {}; for (const c of "cnr") jobs.push(loadTex(`${base}tex/${t}_${c}.webp?v=${v}`, c === "c", true).then((x) => (sets[t][c] = x))); }
  let done = 0; const total = jobs.length; await Promise.all(jobs.map((j) => j.then(() => onStep(0.4 + (0.6 * ++done) / total))));
  const nodes = pk.nodes.map((n) => { const g = new THREE.Group(); g.name = n.n; g.position.fromArray(n.t); g.quaternion.fromArray(n.q); g.scale.fromArray(n.s); return g; });
  const root = new THREE.Group(); scene.add(root);
  pk.nodes.forEach((n, i) => (n.p >= 0 ? nodes[n.p] : root).add(nodes[i]));
  const cache = new Map(), mk = (key, f) => { if (!cache.has(key)) cache.set(key, f()); return cache.get(key); };
  for (const m of pk.meshes) {
    const at = (o, T, n) => new T(pk.buf, pk.base + o, n), g = new THREE.BufferGeometry(), nv = m.nv;
    g.setAttribute("position", new THREE.BufferAttribute(at(m.p, Int16Array, nv * 4), 4, true));
    g.setAttribute("normal", new THREE.BufferAttribute(at(m.q, Int8Array, nv * 4), 4, true));
    const uv = m.u !== undefined && new THREE.BufferAttribute(at(m.u, Uint16Array, nv * 2), 2, true);
    if (m.k === "shell") { g.setAttribute("uv", new THREE.BufferAttribute(at(m.u0, Float32Array, nv * 2), 2)); g.setAttribute("uv2", uv); } else if (uv) g.setAttribute("uv", uv);
    if (m.s !== undefined) g.setAttribute("spec", new THREE.BufferAttribute(at(m.s, Uint8Array, nv * 4), 4, true));
    g.setIndex(new THREE.BufferAttribute(at(m.i, nv < 65536 ? Uint16Array : Uint32Array, m.ni), 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1.74); // positions run -1..1
    const room = rooms[m.room] || Object.values(rooms)[0];
    const mat = m.k === "shell" ? mk("s" + m.room + m.tex, () => shellMat(sets[m.tex], baked.l, room)) : m.k === "glass" ? mk("g" + m.room, () => glassMat(room)) : m.k === "emit" ? (m.n >= 0 ? emitMat(room) : mk("e" + m.room, () => (room.emit = emitMat(room)))) : mk(m.k + m.room, () => litMat(baked[m.k], room));
    const o = new THREE.Mesh(g, mat); o.position.fromArray(m.c); o.scale.setScalar(m.r); o.userData = { room: m.room, k: m.k }; if (m.k === "glass") o.renderOrder = 3;
    (m.n >= 0 ? nodes[m.n] : root).add(o);
  }
  root.updateMatrixWorld(true);
  return { root, nodes, solids: pk.solids, strips: pk.strips, find: (n) => nodes.find((x) => x.name === n) };
}

// ---- what each room reflects: a picture taken from its middle ----
export function makeRooms(defs) {
  const out = {};
  for (const [k, [x0, z0, x1, z1]] of Object.entries(defs)) { const b0 = new THREE.Vector3(x0, 0, z0), b1 = new THREE.Vector3(x1, 3, z1); out[k] = { b0, b1, c: b0.clone().add(b1).multiplyScalar(0.5).setY(1.55), tint: new THREE.Vector3(1, 1, 1), env: null, mats: [], shot: false }; }
  return out;
}
let pm = null, rtc = null, cc = null;
export function shootRoom(renderer, scene, room, hide = []) {
  pm ||= new THREE.PMREMGenerator(renderer); rtc ||= new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType, generateMipmaps: false }); cc ||= new THREE.CubeCamera(0.05, 60, rtc);
  const was = hide.map((o) => o.visible); hide.forEach((o) => (o.visible = false)); const tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping;
  cc.position.copy(room.c); cc.update(renderer, scene); const env = pm.fromCubemap(rtc.texture).texture; renderer.toneMapping = tm; hide.forEach((o, i) => (o.visible = was[i])); renderer.setRenderTarget(null);
  room.env = env; room.shot = true; for (const m of room.mats) m.envMap = env; return env;
}
