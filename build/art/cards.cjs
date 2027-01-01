// Share pictures (what WhatsApp, Discord and Google show for a link), 1200 × 630.
//   node build/art/cards.cjs      writes assets/og/<page>.jpg   (needs Playwright)
// plus the dailies' thumbnails on the game cards (THUMBS=<folder>, for assets/shots).
// Bump the ?v= on og images in build/generate.mjs when they change.
const path = require("path"), fs = require("fs");
let pw; try { pw = require("playwright"); } catch { pw = require(process.env.PLAYWRIGHT || "/opt/node-tools/node_modules/playwright/index.js"); }
const ROOT = path.join(__dirname, "..", ".."), art = (n) => "data:image/webp;base64," + fs.readFileSync(path.join(ROOT, "assets", "art", n + ".webp")).toString("base64");
// The submarine with a pal at the window (left/top/width as in .hub-dive-pal).
const subOf = (pal = "lobster") => ({ sea: "dive", hero: `<div class="sub"><img src="${art("sub")}"><span class="port"><img src="${art("pals/" + pal)}"></span></div>` });
const sub = subOf();
// A start-screen picture (assets/art/<name>.webp) in a frame beside the words; "wide" shows nearly all of it.
const pic = (name, at = "50%", wide = "") => ({ sea: name, pic: at, hero: `<div class="pic"${wide && ' style="height:322px;top:146px"'}><img src="${art(name)}" style="object-position:${at} 50%"></div>` });
const FISH = [[0, 0], [118, -62], [122, 44], [236, -108], [240, 0], [244, 104], [356, -150], [360, -48], [366, 60], [362, 160]];
const shoal = { sea: "reef", hero: `<div class="shoal">${FISH.map(([x, y], i) => `<img src="${art("fish")}" style="left:${x}px;top:${y + 160}px;filter:hue-rotate(${(i * 23) % 30 - 6}deg) drop-shadow(0 8px 10px rgba(0,40,60,.35))">`).join("")}</div>` };
const CARDS = {
  "home": { ...sub, kick: "Free · no sign-up", ttl: "Five free puzzles, new every day", say: "Plus games, quizzes and more" },
  "deep-dive": { ...sub, kick: "Daily puzzle", ttl: "Deep Dive", say: "Name an answer nobody else will", alt: "a maths Krillion" },
  "math-krillion": { ...sub, kick: "Daily puzzle", ttl: "Deep Dive", say: "Name an answer nobody else will", alt: "a math Krillion" },
  "maths-hivemind": { ...shoal, kick: "Daily puzzle", ttl: "Shoal", say: "The most common answer wins", alt: "a maths Noillirk" },
  "maths-connections": { ...pic("connections", "80%"), kick: "Daily puzzle", ttl: "Maths Connections", say: "Find four hidden groups of four" },
  "daily-angle": { ...pic("angle", "55%"), kick: "Daily puzzle", ttl: "Daily Angle", say: "Guess it, draw it, spot it" },
  "maths-1-percent-quiz": { ...pic("ladder", "100%"), kick: "Daily puzzle", ttl: "Percentile", say: "Can you reach the 1% question?", alt: "a maths 1% Club" },
  "maths-daily-quiz": { ...pic("axiom", "100%", "wide"), kick: "Daily puzzle", ttl: "Axiom Daily", say: "A crossword made of sums", alt: "a maths daily quiz" },
  "maths-grid": { ...pic("mathsgrid", "90%", "wide"), kick: "Daily puzzle", ttl: "Maths Grid", say: "Fit nine numbers to six rules" },
  "emoji-algebra": { ...pic("emojialgebra", "20%"), kick: "Daily puzzle", ttl: "Emoji Algebra", say: "What is each fruit worth?" },
  "maths-pips": { ...pic("pips", "90%", "wide"), kick: "Daily puzzle", ttl: "Maths Pips", say: "Dominoes with rules to keep" },
  "mystery-number": { ...pic("locker", "30%"), kick: "Daily puzzle", ttl: "Davy's Locker", say: "Find the mystery number in six goes" },
  "chess-puzzle": { ...pic("chess", "50%"), kick: "Daily puzzle", ttl: "Daily Chess Puzzle", say: "Find the best move" },
  "daily": { ...sub, kick: "New every day", ttl: "Five daily puzzles", say: "Deep Dive, Shoal, Connections, Angle and Percentile" },
  "gcse-maths-krillion": { ...subOf("turtle"), kick: "GCSE maths", ttl: "GCSE Deep Dive", say: "The rarest right answer wins", alt: "a GCSE maths Krillion" },
  "a-level-maths-krillion": { ...subOf("octopus"), kick: "A-level maths", ttl: "A-level Deep Dive", say: "The rarest right answer wins", alt: "an A-level maths Krillion" },
  "ks3-maths-krillion": { ...subOf("seahorse"), kick: "KS3 maths", ttl: "KS3 Deep Dive", say: "The rarest right answer wins", alt: "a KS3 maths Krillion" },
  "new-year-maths-quiz": { ...subOf("penguin"), kick: "New Year 2027", ttl: "New Year Dive 2027", say: "The rarest right answer wins" },
  "league": { ...subOf("crab"), kick: "Play with friends", ttl: "Friend leagues", say: "One link, a new Deep Dive every day" },
};
const LOGO = `<svg viewBox="0 0 32 32" width="58" height="58"><rect x=".6" y=".6" width="30.8" height="30.8" rx="7" fill="#1b0f12"/><g transform="rotate(-27 16 25)"><rect x="12" y="7.4" width="8" height="16.2" rx="1.7" fill="#3fd0c9" stroke="#150c0e" stroke-width=".9"/></g><g transform="rotate(27 16 25)"><rect x="12" y="7.4" width="8" height="16.2" rx="1.7" fill="#ffcf4d" stroke="#150c0e" stroke-width=".9"/></g><rect x="12" y="6.4" width="8" height="16.2" rx="1.7" fill="#ff5b52" stroke="#150c0e" stroke-width=".9"/></svg>`;
const page = (c) => `<!doctype html><meta charset="utf-8"><style>*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;overflow:hidden;position:relative;font-family:Inter,'DejaVu Sans',sans-serif;color:#fff}
.bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:60% 80%}.sh{position:absolute;inset:0;background:linear-gradient(90deg,${c.sea === "reef" ? "rgba(2,58,78,.9),rgba(2,58,78,.55) 46%" : "rgba(4,22,62,.9),rgba(4,22,62,.55) 46%"},transparent 72%)}
.sub{position:absolute;right:-8px;top:104px;width:610px}.sub>img{display:block;width:100%}.port{position:absolute;left:41.4%;top:46.6%;width:18.6%;aspect-ratio:1;border-radius:50%;overflow:hidden}.port img{display:block;width:100%}.port::after{content:"";position:absolute;inset:0;border-radius:50%;background:radial-gradient(circle at 34% 26%,rgba(255,255,255,.6),rgba(255,255,255,0) 38%)}
.pic{position:absolute;right:44px;top:112px;width:640px;height:392px;border-radius:30px;overflow:hidden;border:5px solid rgba(255,255,255,.85);box-shadow:0 26px 60px rgba(0,10,40,.55);transform:rotate(1.6deg)}.pic img{width:100%;height:100%;object-fit:cover}${c.pic ? ".bg{filter:blur(16px) brightness(.62);transform:scale(1.1)}.t{width:440px!important}" : ""}.shoal{position:absolute;right:60px;top:96px;width:480px;height:460px}.shoal img{position:absolute;width:128px}
.t{position:absolute;left:60px;top:0;bottom:0;width:600px;display:flex;flex-direction:column;justify-content:center;gap:18px;padding-bottom:60px}.k{font:800 26px 'DejaVu Sans Mono',monospace;letter-spacing:3px;text-transform:uppercase;color:#9ff0e2}
h1{font-size:${c.pic ? (c.ttl.length > 14 ? 64 : 76) : c.ttl.length > 20 ? 66 : c.ttl.length > 14 ? 78 : 104}px;line-height:1.02;font-weight:900;letter-spacing:-2px;text-shadow:0 6px 24px rgba(0,20,50,.5)}.s{font-size:35px;line-height:1.25;font-weight:700}.a{font-size:25px;color:#cfe6f7;font-weight:600}
.b{position:absolute;left:60px;bottom:46px;display:flex;align-items:center;gap:16px;font:800 28px 'DejaVu Sans Mono',monospace;letter-spacing:3px}</style>
<img class="bg" src="${art(c.sea)}"><div class="sh"></div>${c.hero}<div class="t"><div class="k">${c.kick}</div><h1>${c.ttl}</h1><div class="s">${c.say}</div>${c.alt ? `<div class="a">${c.alt}</div>` : ""}</div><div class="b">${LOGO}spindecks.app</div>`;
(async () => {
  const only = process.argv.slice(2), b = await pw.chromium.launch({ args: ["--no-sandbox"] }), p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  for (const [n, c] of Object.entries(CARDS)) {
    if (only.length && !only.includes(n)) continue;
    if (n !== "home" && !fs.existsSync(path.join(ROOT, n))) { console.log("no such page:", n); continue; }
    await p.setContent(page(c), { waitUntil: "load" }); const f = path.join(ROOT, "assets", "og", n + ".jpg");
    await p.screenshot({ path: f, type: "jpeg", quality: 84 }); console.log(n, Math.round(fs.statSync(f).size / 1024) + " KB");
  }
  // Thumbnails: the scene alone, saved as PNG for pack.py's WebP step.
  const out = process.env.THUMBS;
  if (out) for (const [n, c, x] of [["deep-dive", sub, "right:215px;top:30px;width:760px"], ["maths-hivemind", shoal, "right:330px;top:70px;transform:scale(1.25)"]]) {
    await p.setContent(page({ ...c, kick: "", ttl: "", say: "" }).replace("</style>", `.t,.b,.sh{display:none}.sub,.shoal{${x}!important}</style>`), { waitUntil: "load" });
    await p.screenshot({ path: path.join(out, n + ".png") });
  }
  if (out) for (const [n, name, at] of [["maths-connections", "connections", "75%"], ["daily-angle", "angle", "50%"], ["maths-1-percent-quiz", "ladder", "80%"], ["maths-daily-quiz", "axiom", "60%"], ["maths-grid", "mathsgrid", "60%"], ["emoji-algebra", "emojialgebra", "20%"], ["maths-pips", "pips", "60%"], ["chess-puzzle", "chess", "50%"], ["mystery-number", "locker", "30%"]]) {
    await p.setContent(`<style>*{margin:0}img{display:block;width:1200px;height:630px;object-fit:cover;object-position:${at} 50%}</style><img src="${art(name)}">`, { waitUntil: "load" });
    await p.screenshot({ path: path.join(out, n + ".png") });
  }
  await b.close();
})();
