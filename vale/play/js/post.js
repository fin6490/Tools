// post.js — what the camera sees, finished: the scene goes into a float
// buffer, the bright parts bleed (bloom), then it's tone-mapped, graded,
// vignetted and given a little film grain. Plain three.js, no add-ons.
/* global THREE */

const VERT = `varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const BRIGHT = `uniform sampler2D tSrc; uniform float uThresh; uniform float uMax; varying vec2 vUv;
void main() {
  vec3 c = texture2D(tSrc, vUv).rgb; if (!(c.r + c.g + c.b < 1e5)) c = vec3(0.0); // not a number: it'd spread
  c *= min(1.0, uMax / max(0.001, max(c.r, max(c.g, c.b)))); // one hot pixel mustn't bloom into a block
  float l = max(c.r, max(c.g, c.b));
  float k = smoothstep(uThresh, uThresh + 0.6, l);
  gl_FragColor = vec4(c * k, 1.0);
}`;
const BLUR = `uniform sampler2D tSrc; uniform vec2 uDir; varying vec2 vUv;
void main() {
  vec3 c = texture2D(tSrc, vUv).rgb * 0.2270270;
  c += texture2D(tSrc, vUv + uDir * 1.3846154).rgb * 0.3162162;
  c += texture2D(tSrc, vUv - uDir * 1.3846154).rgb * 0.3162162;
  c += texture2D(tSrc, vUv + uDir * 3.2307692).rgb * 0.0702703;
  c += texture2D(tSrc, vUv - uDir * 3.2307692).rgb * 0.0702703;
  gl_FragColor = vec4(c, 1.0);
}`;
// The eye: one pixel that remembers how bright what you're looking at is, and drifts towards it.
const METER = `uniform sampler2D tSrc; uniform float uK; void main(){ float s = 0.0, w = 0.0;
  for (int i = 0; i < 9; i++) for (int j = 0; j < 9; j++) { vec2 u = (vec2(float(i), float(j)) + 0.5) / 9.0; float k = 1.0 - 0.6 * length(u - 0.5); vec3 c = min(texture2D(tSrc, u).rgb, vec3(4.0)); s += k * log(max(dot(c, vec3(0.3, 0.6, 0.1)), 0.004)); w += k; }
  gl_FragColor = vec4(vec3(exp(s / w)), uK); }`;
const COMP = `uniform sampler2D tEye; uniform float uKey; uniform sampler2D tScene; uniform sampler2D tB1; uniform sampler2D tB2; uniform float uBloom; uniform float uExpo; uniform float uTime; uniform vec3 uTint; uniform float uVig; uniform float uGrit; uniform float uFlash; uniform float uCut; varying vec2 vUv;
vec3 aces(vec3 x) { x *= 0.6; return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
vec3 toSRGB(vec3 c) { return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c)); }
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec3 c = texture2D(tScene, vUv).rgb;
  // a fight's seen through a worse camera: the colours come apart at the edges
  if (uGrit > 0.01) { vec2 o = (vUv - 0.5) * dot(vUv - 0.5, vUv - 0.5) * 0.020 * uGrit; c.r = texture2D(tScene, vUv + o).r; c.b = texture2D(tScene, vUv - o).b; }
  if (!(c.r + c.g + c.b < 1e5)) c = vec3(0.0);
  vec3 b = texture2D(tB1, vUv).rgb * 0.7 + texture2D(tB2, vUv).rgb * 0.9;
  c += b * uBloom;
  c = aces(c * uExpo * clamp(pow(uKey / max(texture2D(tEye, vec2(0.5)).r, 0.002), 0.45), 0.5, 1.65));
  // grade: cool shadows, warm the mids a touch
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  c = mix(c, c * uTint, (1.0 - l) * 0.35);
  c = toSRGB(c);
  // vignette and grain
  vec2 q = vUv - 0.5; float v = 1.0 - dot(q, q) * uVig;
  c *= clamp(v, 0.0, 1.0);
  c += (hash(vUv * 977.0 + uTime) - 0.5) * (0.035 + 0.045 * uGrit);
  if (uGrit > 0.01) {
    float g = dot(c, vec3(0.3, 0.59, 0.11)); vec3 d = mix(vec3(g), c, 0.80); d = mix(d * vec3(0.90, 1.02, 0.94), d, smoothstep(0.1, 0.6, g)); d = (d - 0.5) * 1.10 + 0.485;
    vec2 q4 = mod(gl_FragCoord.xy, 4.0); float th = fract(dot(floor(q4), vec2(0.5, 0.25)) + 0.125 * mod(floor(q4.x * 0.5) + floor(q4.y * 0.5) * 3.0, 4.0)); // a cheap ordered dither
    d = floor(d * 26.0 + th) / 26.0; c = mix(c, d, uGrit);
  }
  c = mix(c, vec3(1.0, 0.96, 0.86), clamp(uFlash, 0.0, 1.0)) * uCut;
  gl_FragColor = vec4(c, 1.0);
}`;

export function makePost(renderer) {
  const gl2 = renderer.capabilities.isWebGL2;
  const type = gl2 ? THREE.HalfFloatType : THREE.UnsignedByteType;
  const mobile = matchMedia("(pointer: coarse)").matches;
  // the scene's buffer has a stencil only because that's what makes its depth 24 bits deep
  const rt = (w, h, samples = 0, deep = false) => { const t = new THREE.WebGLRenderTarget(w, h, { type, samples: gl2 ? samples : 0, stencilBuffer: deep, depthBuffer: deep }); t.texture.minFilter = t.texture.magFilter = THREE.LinearFilter; t.texture.generateMipmaps = false; return t; };
  const tri = new THREE.BufferGeometry(); tri.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(tri, null); quad.frustumCulled = false;
  const sc = new THREE.Scene(); sc.add(quad);
  const mat = (frag, u) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms: u, depthTest: false, depthWrite: false });
  const bright = mat(BRIGHT, { tSrc: { value: null }, uThresh: { value: 0.85 }, uMax: { value: 60 } });
  const blur = mat(BLUR, { tSrc: { value: null }, uDir: { value: new THREE.Vector2() } });
  const comp = mat(COMP, { tEye: { value: null }, uKey: { value: 0.11 }, tScene: { value: null }, tB1: { value: null }, tB2: { value: null }, uBloom: { value: 0.9 }, uExpo: { value: 1.15 }, uTime: { value: 0 }, uTint: { value: new THREE.Vector3(0.86, 0.95, 1.12) }, uVig: { value: 1.25 }, uGrit: { value: 0 }, uFlash: { value: 0 }, uCut: { value: 1 } });
  const meter = mat(METER, { tSrc: { value: null }, uK: { value: 1 } }); meter.transparent = true;
  const eye = rt(1, 1); let lastT = -1; comp.uniforms.tEye.value = eye.texture;
  const P = { eye, scene: null, a1: null, b1: null, a2: null, b2: null, w: 1, h: 1, on: true, comp, bright };
  P.setSize = (w, h) => {
    for (const k of ["scene", "a1", "b1", "a2", "b2"]) P[k]?.dispose();
    P.w = w; P.h = h;
    P.scene = rt(w, h, mobile ? 0 : 4, true);
    const hw = Math.max(1, w >> 1), hh = Math.max(1, h >> 1), qw = Math.max(1, w >> 2), qh = Math.max(1, h >> 2);
    P.a1 = rt(hw, hh); P.b1 = rt(hw, hh); P.a2 = rt(qw, qh); P.b2 = rt(qw, qh);
  };
  const pass = (m, target) => { quad.material = m; renderer.setRenderTarget(target); renderer.render(sc, cam); };
  P.render = (scene, camera, t) => {
    if (!P.on) { renderer.setRenderTarget(null); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.render(scene, camera); return; }
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.setRenderTarget(P.scene); renderer.render(scene, camera);
    meter.uniforms.tSrc.value = P.scene.texture; meter.uniforms.uK.value = lastT < 0 || P.blink ? 1 : Math.min(1, Math.max(0, t - lastT) * 2.2); lastT = t; P.blink = false;
    const ac = renderer.autoClear; renderer.autoClear = false; pass(meter, eye); renderer.autoClear = ac;
    bright.uniforms.tSrc.value = P.scene.texture; pass(bright, P.a1);
    blur.uniforms.tSrc.value = P.a1.texture; blur.uniforms.uDir.value.set(1 / P.a1.width, 0); pass(blur, P.b1);
    blur.uniforms.tSrc.value = P.b1.texture; blur.uniforms.uDir.value.set(0, 1 / P.a1.height); pass(blur, P.a1);
    blur.uniforms.tSrc.value = P.a1.texture; blur.uniforms.uDir.value.set(2 / P.a2.width, 0); pass(blur, P.a2);
    blur.uniforms.tSrc.value = P.a2.texture; blur.uniforms.uDir.value.set(0, 2 / P.a2.height); pass(blur, P.b2);
    comp.uniforms.tScene.value = P.scene.texture; comp.uniforms.tB1.value = P.a1.texture; comp.uniforms.tB2.value = P.b2.texture; comp.uniforms.uTime.value = t % 100;
    pass(comp, null);
  };
  return P;
}

// a soft room for reflections: dark walls, a few bright panels, so steel and
// gloss pick up highlights wherever they are
export function makeEnv(renderer, tint = 0xffffff) {
  const s = new THREE.Scene();
  const room = new THREE.Mesh(new THREE.BoxGeometry(20, 8, 20), new THREE.MeshBasicMaterial({ color: 0x1a1c20, side: THREE.BackSide }));
  room.position.y = 2; s.add(room);
  const panel = (w, h, x, y, z, rx, ry, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(tint).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); s.add(m); };
  for (const z of [-6, 0, 6]) panel(1.2, 5, 0, 5.9, z, Math.PI / 2, 0, 6);
  panel(8, 2, -9.9, 2, 0, 0, Math.PI / 2, 1.2); panel(8, 2, 9.9, 2, 0, 0, -Math.PI / 2, 0.8);
  panel(20, 20, 0, -1.9, 0, -Math.PI / 2, 0, 0.12);
  const pm = new THREE.PMREMGenerator(renderer);
  const tex = pm.fromScene(s, 0.04).texture;
  pm.dispose();
  return tex;
}
