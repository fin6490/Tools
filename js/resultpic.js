// resultpic.js — your Deep Dive or Shoal result as a picture to share: the
// rendered sea with your depth, place and rarest-answer line, never an answer
// itself. Drawn on this device; nothing is uploaded.
//
//   pictureButton({ row, label, draw: () => opts, text }) adds a "Picture"
//   button to `row` and opens the picture, with Share and Save, under it.

import { el } from "./quizkit.js?v=20261217f";
import { artUrl } from "./deepsea-art.js?v=20261217f";
import { track } from "./track.js?v=20261217f";

const W = 1080, H = 1350, FONT = "Inter, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
const load = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
const svgUrl = (svg) => "data:image/svg+xml;charset=utf-8," + encodeURIComponent(/xmlns=/.test(svg) ? svg : svg.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"'));

// Break text into at most `max` lines that fit `w`; the last one is cut with an ellipsis.
function lines(c, text, w, max) {
  const out = []; let cur = "";
  const words = String(text).split(/\s+/);
  for (let i = 0; i < words.length; i++) {
    const next = cur ? cur + " " + words[i] : words[i];
    if (c.measureText(next).width <= w || !cur) { cur = next; continue; }
    if (out.length === max - 1) { let t = cur; while (t && c.measureText(t + "…").width > w) t = t.slice(0, -1); out.push(t.trimEnd() + "…"); return out; }
    out.push(cur); cur = words[i];
  }
  if (cur) out.push(cur);
  return out;
}
function put(c, text, x, y, size, weight, col, o = {}) {
  c.font = `${weight} ${size}px ${FONT}`; c.fillStyle = col; c.textAlign = o.align || "center"; c.textBaseline = "alphabetic";
  if ("letterSpacing" in c) c.letterSpacing = (o.space || 0) + "px";
  const ls = lines(c, text, o.w || W - 140, o.max || 1);
  ls.forEach((l, i) => c.fillText(l, x, y + i * size * 1.2));
  return y + (ls.length - 1) * size * 1.2;
}
const round = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); };

// o: { game: "dive" | "shoal", kick, big, sub, squares: [colour…], line: [small, strong] | null, ask, url, pal (svg) }
export async function drawResult(o) {
  const shoal = o.game === "shoal";
  const [bg, hero, pal] = await Promise.all([
    load(artUrl(shoal ? "reeftall" : "divetall")), load(artUrl(shoal ? "fish" : "sub")), !shoal && o.pal ? load(svgUrl(o.pal)).catch(() => null) : null,
    document.fonts && document.fonts.load ? document.fonts.load(`900 100px Inter`).catch(() => null) : null,
  ]);
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const c = cv.getContext("2d");
  c.drawImage(bg, 0, 0, W, H);
  const g = c.createLinearGradient(0, 0, 0, H);
  (shoal ? [[0, "rgba(3,62,84,.78)"], [.5, "rgba(3,62,84,.4)"], [.62, "rgba(3,62,84,0)"]] : [[0, "rgba(4,22,62,.74)"], [.5, "rgba(4,22,62,.42)"], [.62, "rgba(4,22,62,0)"]]).forEach(([p, col]) => g.addColorStop(p, col));
  c.fillStyle = g; c.fillRect(0, 0, W, H);

  put(c, o.kick.toUpperCase(), W / 2, 118, 36, 800, shoal ? "#c9fff0" : "#9ff0e2", { space: 4 });
  c.shadowColor = "rgba(0,20,50,.5)"; c.shadowBlur = 24; c.shadowOffsetY = 6;
  let size = 200; c.font = `900 ${size}px ${FONT}`; if ("letterSpacing" in c) c.letterSpacing = "0px";
  while (size > 90 && c.measureText(o.big).width > W - 120) { size -= 6; c.font = `900 ${size}px ${FONT}`; }
  put(c, o.big, W / 2, 128 + size, size, 900, "#ffffff", { w: W });
  let y = 128 + size + 92;
  if (o.sub) { put(c, o.sub, W / 2, y, 46, 700, "#e8f6ff"); y += 38; }
  c.shadowColor = "transparent"; c.shadowBlur = 0; c.shadowOffsetY = 0;
  const s = 66, gap = 16, n = o.squares.length, x0 = (W - n * s - (n - 1) * gap) / 2;
  o.squares.forEach((col, i) => { round(c, x0 + i * (s + gap), y, s, s, 16); c.fillStyle = col; c.fill(); c.lineWidth = 3; c.strokeStyle = "rgba(255,255,255,.55)"; c.stroke(); });
  y += s + 34;
  if (o.line) {
    c.font = `600 34px ${FONT}`; const a = lines(c, o.line[0], W - 200, 2);
    const h = 40 + a.length * 42 + 62; round(c, 60, y, W - 120, h, 26); c.fillStyle = "rgba(3,16,44,.62)"; c.fill();
    a.forEach((t, i) => put(c, t, W / 2, y + 56 + i * 42, 34, 600, "#cfe6f7", { w: W - 180 }));
    put(c, o.line[1], W / 2, y + 56 + a.length * 42 + 14, 44, 900, "#ffd65c", { w: W - 180 });
  }
  if (shoal) {
    // Your shoal: more fish for a bigger score.
    const k = Math.max(3, Math.min(17, o.fish || 9)), fw = 122, fh = fw * hero.height / hero.width;
    for (let i = 0; i < k; i++) { const col = Math.floor(Math.sqrt(i * 2.2)), row = i - Math.round(col * col / 2.2); c.drawImage(hero, 205 + col * 116 + ((i * 37) % 30), 880 + (row - col / 2) * 74 + ((i * 53) % 22), fw, fh); }
  } else {
    const w = 540, k = w / hero.width, x = (W - w) / 2 - 20, top = 742, lx = x + 500 * k, ly = top + 264 * k;
    const b = c.createLinearGradient(lx, 0, W, 0); b.addColorStop(0, "rgba(255,247,207,.6)"); b.addColorStop(1, "rgba(255,247,207,0)");
    c.fillStyle = b; c.beginPath(); c.moveTo(lx, ly - 22); c.lineTo(W, ly - 130); c.lineTo(W, ly + 150); c.lineTo(lx, ly + 26); c.fill();
    c.drawImage(hero, x, top, w, w * hero.height / hero.width);
    const cx = x + 263.5 * k, cy = top + 234.5 * k, r = 49 * k;
    if (pal) { c.save(); c.beginPath(); c.arc(cx, cy, r, 0, 7); c.clip(); c.drawImage(pal, cx - r * .96, cy - r * .92, r * 1.92, r * 1.92); c.restore(); }
    const gl = c.createRadialGradient(cx - r * .3, cy - r * .5, 0, cx - r * .3, cy - r * .5, r * 1.5); gl.addColorStop(0, "rgba(255,255,255,.6)"); gl.addColorStop(.35, "rgba(255,255,255,.06)"); gl.addColorStop(1, "rgba(190,234,255,.25)");
    c.fillStyle = gl; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill();
  }
  round(c, 60, H - 168, W - 120, 116, 28); c.fillStyle = "rgba(20,14,30,.86)"; c.fill();
  put(c, o.ask, W / 2, H - 116, 38, 800, "#ffffff", { w: W - 160 }); put(c, o.url, W / 2, H - 72, 32, 700, "#5fe0cf", { w: W - 160 });
  return cv;
}

export function pictureButton({ row, name, draw, text, game }) {
  const btn = el("button", "btn ghost", "Picture"); btn.title = "Your result as a picture";
  let box = null;
  btn.addEventListener("click", async () => {
    if (box) { box.remove(); box = null; return; }
    track("result_picture", { game, step: "open" });
    box = el("div", "rp"); const mine = box; row.after(box); btn.disabled = true;
    try {
      const cv = await drawResult(draw());
      const blob = await new Promise((r) => cv.toBlob(r, "image/jpeg", .9)); if (!blob) throw new Error("no picture");
      if (box !== mine) return;
      const file = new File([blob], name, { type: "image/jpeg" }), url = URL.createObjectURL(blob);
      const img = el("img", "rp-img"); img.src = url; img.alt = "Your result as a picture"; img.width = W; img.height = H; box.appendChild(img);
      const btns = el("div", "rp-btns"); let can = false; try { can = !!(navigator.canShare && navigator.canShare({ files: [file] })); } catch {}
      if (can) {
        const sh = el("button", "btn primary", "Share picture");
        sh.addEventListener("click", async () => { track("share", { game, kind: "picture" }); try { await navigator.share({ files: [file], text: text() }); } catch {} });
        btns.appendChild(sh);
      }
      const save = el("a", "btn " + (can ? "ghost" : "primary"), "Save picture"); save.href = url; save.download = name;
      save.addEventListener("click", () => track("result_picture", { game, step: "save" })); btns.appendChild(save); box.appendChild(btns);
      box.appendChild(el("p", "rp-tip muted", "No answers shown, so it's safe to post."));
      try { box.scrollIntoView({ block: "nearest", behavior: "smooth" }); } catch {}
    } catch { if (box === mine) box.innerHTML = '<p class="muted">Couldn\'t make the picture. Check your connection and try again.</p>'; }
    btn.disabled = false;
  });
  return btn;
}
