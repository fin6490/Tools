// generate.mjs — builds the static multi-page site from content.mjs.
// Run: `node build/generate.mjs` (from the repo root). It writes:
//   index.html (hub), <slug>/index.html per tool, privacy/terms/about pages,
//   404.html, sitemap.xml, robots.txt. Commit the output — the Pages deploy
//   uploads static files as-is, so there is no build step in CI.
import { writeFileSync, mkdirSync, existsSync, readFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, resolve, join } from "node:path";
import { fileURLToPath } from "node:url";
import { SITE, TOOLS, HUB, PAGES, US_DIVE } from "./content.mjs";
import { VIEW_FILES } from "../js/views.js";
import { ico } from "../js/art.js";
import { LANDING, fold } from "./landing.mjs";
import { GK_BANK } from "./divebank.mjs";

// A picture's version comes from the picture itself, so people who come back
// only download the ones that changed.
const picTag = (file) => createHash("sha1").update(readFileSync(file)).digest("hex").slice(0, 8);
// Screenshot card image: small WebP, lazy-loaded so off-screen cards cost nothing.
const shotImg = (slug, cls = "card-shot") =>
  existsSync(`assets/shots/${slug}.webp`)
    ? `<img class="${cls}" src="/assets/shots/${slug}.webp?v=${picTag(`assets/shots/${slug}.webp`)}" alt="" loading="lazy" decoding="async" width="720" height="381" />`
    : "";


const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const T = SITE.token;
// A script asking for another version's copy of a file makes everyone download
// that file twice (and run it twice), so stop here rather than publish it.
for (const f of [...readdirSync(resolve(ROOT, "js")).filter((x) => x.endsWith(".js")).map((x) => "js/" + x), "sw.js"]) {
  const old = [...readFileSync(resolve(ROOT, f), "utf8").matchAll(/\.js\?v=(\d{8}[a-z])/g)].find((m) => m[1] !== T);
  if (old) throw new Error(`${f} asks for version ${old[1]}, but the site is on ${T}`);
}
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/* ---------- shared fragments ---------- */

// Favicon (inline SVG "fan of cards" mark) — same across all pages.
const FAVICON =
  `<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect x='.6' y='.6' width='30.8' height='30.8' rx='7' fill='%231b0f12'/%3E%3Cg transform='rotate(-27 16 25)'%3E%3Crect x='12' y='7.4' width='8' height='16.2' rx='1.7' fill='%233fd0c9' stroke='%23150c0e' stroke-width='.9'/%3E%3C/g%3E%3Cg transform='rotate(27 16 25)'%3E%3Crect x='12' y='7.4' width='8' height='16.2' rx='1.7' fill='%23ffcf4d' stroke='%23150c0e' stroke-width='.9'/%3E%3C/g%3E%3Crect x='12' y='7.4' width='8' height='16.2' rx='1.7' fill='%23ff5b52' stroke='%23150c0e' stroke-width='.9'/%3E%3Ccircle cx='16' cy='12.4' r='1.5' fill='%232b0b09'/%3E%3C/svg%3E" />`;

// Runs before CSS paints so the saved theme applies with no flash. No app.js needed.
// Grow (grow.me) by Mediavine: the site's "faves" initializer, on every generated page.
// Its script is added once the page has loaded (when the browser is idle), so it
// never competes with the game for the network or shifts the page as it loads.
const GROW = `<script data-grow-initializer="">!(function(){window.growMe||((window.growMe=function(e){window.growMe._.push(e);}),(window.growMe._=[]));var go=function(){var e=document.createElement("script");(e.type="text/javascript"),(e.src="https://faves.grow.me/main.js"),(e.defer=!0),e.setAttribute("data-grow-faves-site-id","U2l0ZToxNTUxYWFjNi1jZWUwLTQ0YjYtOTc3OC03YTMyYjhhMzk1MDE=");document.head.appendChild(e);};var later=function(){"requestIdleCallback" in window?requestIdleCallback(go,{timeout:4000}):setTimeout(go,1500);};document.readyState==="complete"?later():window.addEventListener("load",later,{once:true});})();</script>`;
// Google Analytics 4: js/consent.js asks once and loads it only after Allow.
const CONSENT = `<script src="/js/consent.js?v=${SITE.token}" defer></script>`;
// Never finished a daily puzzle: <html class="is-new">. Anything marked .not-new
// (leagues, boards, trophies) waits until they have, so a first visit is just the
// puzzles. Set here, before the page draws, so nothing jumps.
const FIRST_VISIT = `try{var j=function(k){return JSON.parse(localStorage.getItem("spindeck."+k)||"null")||{}},d=j("trophies").days,f=j("dailies").done;if(!(d&&d.length)&&!(f&&Object.keys(f).length)&&!j("dailyset").last)document.documentElement.classList.add("is-new")}catch(e){}`;
const THEME_INIT =
  `<script>try{var s=JSON.parse(localStorage.getItem("spindeck.v1"));if(s&&s.theme)document.documentElement.dataset.theme=s.theme;}catch(e){}${FIRST_VISIT}</script>`;

// SW registration (absolute path; works from any route).
const SW_REG =
  `<script>if("serviceWorker" in navigator){window.addEventListener("load",function(){navigator.serviceWorker.register("/sw.js").catch(function(){});});}</script>`;

// Lightweight bootstrap for the hub / legal pages (no full app.js): wires the
// theme toggle and the optional Account button.
const SITE_JS = `<script type="module" src="/js/site.js?v=${SITE.token}"></script>`;

// Pages that install as their own home-screen app (own name, icon and start page).
// Everything else installs as SpinDecks.
const APPS = {
  "/deep-dive/": { manifest: "/deep-dive/app.webmanifest", icon: "/assets/deep-dive-apple.png", title: "Deep Dive" },
};
APPS["/math-krillion/"] = APPS["/deep-dive/"];
// One game at two addresses, British and American: each names the other.
const ALTERNATES = `\n<link rel="alternate" hreflang="en-us" href="${SITE.origin}/math-krillion/" />\n<link rel="alternate" hreflang="en-gb" href="${SITE.origin}/deep-dive/" />\n<link rel="alternate" hreflang="x-default" href="${SITE.origin}/deep-dive/" />`;
const HREFLANG = { "/deep-dive/": ALTERNATES, "/math-krillion/": ALTERNATES };
function appHead(path) {
  const a = APPS[path];
  if (!a) return `<link rel="apple-touch-icon" href="/assets/apple-touch-icon.png" />\n<link rel="manifest" href="/site.webmanifest" />`;
  return `<link rel="apple-touch-icon" href="${a.icon}" />\n<meta name="apple-mobile-web-app-title" content="${a.title}" />\n<link rel="manifest" href="${a.manifest}" />`;
}

// The header picture each game draws first (js/deepsea-art.js), fetched early.
const HERO_ART = { "/deep-dive/": "dive", "/math-krillion/": "dive", "/maths-hivemind/": "reef", "/maths-connections/": "connections", "/daily-angle/": "angle", "/maths-1-percent-quiz/": "ladder", "/maths-daily-quiz/": "axiom", "/maths-grid/": "mathsgrid", "/emoji-algebra/": "emojialgebra", "/maths-pips/": "pips", "/mystery-number/": "locker", "/chess-puzzle/": "chess" };
const ART_V = { chess: 2 };   // redrawn since the first set; the same list is in js/dailies.js

function head({ title, description, canonicalPath, jsonld = [], noindex = false }) {
  const url = SITE.origin + canonicalPath;
  // Pages with their own share picture (assets/og/<slug>.jpg) use it; the rest
  // share the site-wide card.
  const slug = canonicalPath.replace(/^\/|\/$/g, "") || "home";
  const own = existsSync(join(ROOT, "assets", "og", slug + ".jpg"));
  const img = own ? `${SITE.origin}/assets/og/${slug}.jpg?v=5` : SITE.origin + "/assets/og-image.png?v=5";
  const ld = jsonld.map((o) => `<script type="application/ld+json">\n${JSON.stringify(o, null, 2)}\n</script>`).join("\n");
  return `<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}" />
${noindex ? '<meta name="robots" content="noindex, nofollow" />\n' : ""}<meta name="author" content="SpinDecks" />
<meta name="theme-color" content="#17131d" />
<link rel="canonical" href="${url}" />${HREFLANG[canonicalPath] || ""}

<meta property="og:type" content="website" />
<meta property="og:site_name" content="SpinDecks" />
<meta property="og:title" content="${esc(title)}" />
<meta property="og:description" content="${esc(description)}" />
<meta property="og:url" content="${url}" />
<meta property="og:image" content="${img}" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />

<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${esc(title)}" />
<meta name="twitter:description" content="${esc(description)}" />
<meta name="twitter:image" content="${img}" />

<link rel="stylesheet" href="/css/styles.css?v=${T}" />
${HERO_ART[canonicalPath] ? `<link rel="preload" as="image" fetchpriority="high" href="/assets/art/${HERO_ART[canonicalPath]}.webp?v=${ART_V[HERO_ART[canonicalPath]] || 1}" />\n` : ""}${FAVICON}
${appHead(canonicalPath)}
${THEME_INIT}
${GROW}
${CONSENT}
${ld}`;
}

// The header's menus, and the home page's folded lists: four plain names, each a
// short list. `also`: pages that belong to a menu without being listed in it.
// The Christmas games are in the menus and on the home page from November to
// Boxing Day: set SEASONAL to true, then back. Their pages, the footer and the
// sitemap have them all year.
const SEASONAL = false;
const TAB_GROUPS = [
  { label: "Daily puzzles", short: "Daily", slugs: [{ href: "/daily/", nav: "Today's puzzles" }, "deep-dive", "maths-hivemind", "daily-angle", "maths-1-percent-quiz", "maths-connections", { href: "/lobster-pots/", nav: "Lobster Pots" }, { href: "/league/", nav: "Friend leagues" }],
    also: ["maths-grid", "maths-daily-quiz", "maths-pips", "mystery-number", "emoji-algebra", "lobster-pots"] },
  { label: "Games", hint: "Chess, hangman, Numberwang…", slugs: [...(SEASONAL ? ["christmas-treasure", "great-elf-game"] : []), "axiom", "numberwang", "maths-pirates", "quiz-dash", "chess", "chess-puzzle", "countdown", "hangman", "noughts-and-crosses", "lexicon"], also: ["new-year-maths-quiz"] },
  { label: "Quizzes", hint: "For a class or a quiz night", slugs: [...(SEASONAL ? ["christmas-quiz"] : []), { href: "/class-live/", nav: "SpinDecks Live" }, "class-quiz", "bt-dojo", "reveal-cards", "codebreaker", "pairs", "bingo", "grid-claim", "ks3-maths-krillion", "gcse-maths-krillion", "a-level-maths-krillion"] },
  { label: "Tools", hint: "Wheel of names, dice, timers, scores", slugs: ["wheel-of-names", "random-team-generator", "first-player-picker", "slot-machine", "dice-roller", "random-number-generator", "scorepad", "darts-scoreboard", "chess-clock", "countdown-timer", "tally-counter", "tournament-bracket"] },
  // Only there for people who have it: an empty menu helps nobody.
  { label: "Premium", premium: true, slugs: [{ href: "/the-meridian/", nav: "The Meridian" }, { href: "/hadal/", nav: "HADAL" }] },
];
const TOOL_BY_SLUG = Object.fromEntries(TOOLS.map((t) => [t.slug, t]));
// What each game and tool is called in the menus and the footer. The bit in brackets
// (what people search for) is only for the footer.
const LABELS = {
  "wheel-of-names": "Wheel of names",
  "random-team-generator": "Team generator",
  "darts-scoreboard": "Darts scoreboard",
  "random-number-generator": "Random numbers",
  "countdown-timer": "Countdown timer",
  "tally-counter": "Tally counter",
  "slot-machine": "Slot reels",
  "dice-roller": "Dice roller",
  "first-player-picker": "First player",
  "scorepad": "Score pad",
  "chess-clock": "Chess clock",
  "tournament-bracket": "Tournament bracket",
  "bt-dojo": "The BT Dojo",
  "reveal-cards": "Reveal cards",
  "deep-dive": "Deep Dive (maths Krillion)",
  "ks3-maths-krillion": "KS3 Deep Dive",
  "gcse-maths-krillion": "GCSE Deep Dive",
  "a-level-maths-krillion": "A-level Deep Dive",
  "new-year-maths-quiz": "New Year Dive 2027",
  "maths-connections": "Maths Connections",
  "maths-pips": "Maths Pips",
  "chess": "Chess",
  "codebreaker": "Codebreaker",
  "pairs": "Pairs",
  "bingo": "Bingo",
  "class-quiz": "Class quiz",
  "grid-claim": "Grid claim",
  "countdown": "Countdown game",
  "hangman": "Hangman",
  "noughts-and-crosses": "Noughts & crosses",
  "lexicon": "Lexicon",
  "emoji-algebra": "Emoji Algebra",
  "mystery-number": "Davy's Locker (mystery number)",
  "chess-puzzle": "Daily chess puzzle",
  "maths-grid": "Maths Grid",
  "maths-1-percent-quiz": "Percentile (maths 1% Club)",
  "maths-daily-quiz": "Axiom Daily (maths daily quiz)",
  "maths-hivemind": "Shoal (maths Noillirk)",
  "numberwang": "Numberwang",
  "maths-pirates": "Maths Pirates",
  "christmas-treasure": "Christmas Treasure",
  "christmas-quiz": "Christmas Quiz",
  "lobster-pots": "Lobster Pots",
  "great-elf-game": "The Great Elf Game",
  "quiz-dash": "Quiz Dash",
  "class-clash": "Reef Rivals",
  "axiom": "Axiom",
};
const plainName = (slug) => (LABELS[slug] || TOOL_BY_SLUG[slug].nav).replace(/ \([^)]*\)$/, "");

// Render the grouped nav as compact dropdown menus — one button per group that
// opens a menu of tools. This keeps the header small even with many tools,
// especially on mobile. Each menu is a native <details>, so it works with no
// JS (hub/legal pages); on tool pages app.js adds open/close niceties and
// soft-navigation via the data-view-btn links. `interactive` adds those hooks
// and marks the active tool + its group.
const CHEVRON = `<svg class="navgroup-chev" viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
function tabGroups(active, interactive) {
  const groups = TAB_GROUPS.map((g) => {
    const views = [...g.slugs, ...(g.also || [])].filter((s) => TOOL_BY_SLUG[s]).map((s) => TOOL_BY_SLUG[s].view);
    const groupActive = interactive && views.includes(active);
    const items = g.slugs.map((slug) => {
      // A standalone page (not an SPA view): plain link.
      if (typeof slug === "object") return `          <a class="tab navlink" href="${slug.href}">${esc(slug.nav)}</a>`;
      const t = TOOL_BY_SLUG[slug];
      if (!t) return "";
      const on = interactive && t.view === active;
      const attrs = interactive
        ? ` data-view-btn="${t.view}"${on ? ' aria-current="page"' : ""}`
        : "";
      return `          <a class="tab${on ? " is-active" : ""}"${attrs} href="/${t.slug}/">${esc(plainName(slug))}</a>`;
    }).join("\n");
    // The shared name means opening one shuts the one before, at once and without a script.
    return `      <details name="menus" class="navgroup${groupActive ? " is-active" : ""}${g.premium ? " navgroup-premium" : ""}"${interactive && views.length ? ` data-views="${views.join(" ")}"` : ""}>
        <summary class="navgroup-btn">${g.short ? `<span class="ng-full">${esc(g.label)}</span><span class="ng-short">${esc(g.short)}</span>` : esc(g.label)}${CHEVRON}</summary>
        <div class="navgroup-menu${g.slugs.length > 8 ? " is-long" : ""}">
${items}
        </div>
      </details>`;
  }).join("\n");
  return `<nav class="tabs" aria-label="Tools">\n${groups}\n    </nav>`;
}

function tabs(active) {
  return tabGroups(active, true);
}

const BRAND = `<a class="brand" href="/" aria-label="SpinDecks home">
      <span class="brand-mark" aria-hidden="true">
        <svg viewBox="0 0 32 32"><g transform="rotate(-27 16 25)"><rect x="12" y="7.4" width="8" height="16.2" rx="1.7" fill="#3fd0c9" stroke="#150c0e" stroke-width=".9"/></g><g transform="rotate(27 16 25)"><rect x="12" y="7.4" width="8" height="16.2" rx="1.7" fill="#ffcf4d" stroke="#150c0e" stroke-width=".9"/></g><rect x="12" y="7.4" width="8" height="16.2" rx="1.7" fill="#ff5b52" stroke="#150c0e" stroke-width=".9"/><circle cx="16" cy="12.4" r="1.5" fill="#2b0b09"/></svg>
      </span>
      <span class="brand-name">SpinDecks</span>
    </a>`;

function topbar(active) {
  return `<header class="topbar">
    ${BRAND}
    ${tabs(active)}
    <div class="topbar-actions">
      <button id="themeToggle" class="icon-btn" title="Toggle theme" aria-label="Toggle light/dark theme">
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 3a9 9 0 0 0 0 18Z" fill="currentColor"/></svg>
      </button>
      <button id="presentBtn" class="icon-btn" title="Fullscreen focus mode (F)" aria-label="Fullscreen focus mode">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>
      </button>
      <div class="menu">
        <button id="menuBtn" class="icon-btn" title="More" aria-haspopup="true" aria-label="More options">⋯</button>
        <div id="menuPanel" class="menu-panel" hidden>
          <button id="installBtn" data-action="install" hidden>Install app</button>
          <button class="menu-phone" data-action="theme">Light / dark theme</button>
          <button class="menu-phone" data-action="focus">Fullscreen</button>
          <button id="greenBtn" class="menu-tools" data-action="greenscreen" title="Solid green background for OBS chroma key — best with fullscreen (G)">Green screen (chroma key)</button>
          <button class="menu-tools" data-action="export">Export all (JSON)</button>
          <button class="menu-tools" data-action="import">Import (JSON)</button>
          <button class="menu-tools" data-action="share">Copy share link (this wheel)</button>
          <button class="menu-tools" data-action="reset">Reset everything</button>
          <button data-action="support">SpinDecks Pro &amp; support</button>
          <a href="https://ko-fi.com/spindecks" target="_blank" rel="noopener">Buy me a coffee</a>
          <a href="/about/">About / help</a>
        </div>
      </div>
    </div>
  </header>`;
}

// A slimmer header for the hub and legal pages. Carries the theme toggle and
// (via site.js) the Account button, so people can sign in / go premium from the
// landing page. The heavier tool controls stay on the tool pages only.
function simpleHeader() {
  return `<header class="topbar topbar-simple">
    ${BRAND}
    ${tabGroups(null, false)}
    <div class="topbar-actions">
      <button id="themeToggle" class="icon-btn" title="Toggle theme" aria-label="Toggle light/dark theme">
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 3a9 9 0 0 0 0 18Z" fill="currentColor"/></svg>
      </button>
    </div>
  </header>`;
}

// Our other site: an AI maths tutor for GCSE and A level. Linked from the footer
// on every page, and with a line on the pages for those students (tripMaths: "GCSE").
const TRIP_MATHS = "https://www.tripmaths.com/";
const tripMathsLine = (level) => `<p class="trip-line">Want help with the maths? <a href="${TRIP_MATHS}" target="_blank" rel="noopener">Trip Maths</a> is our AI tutor for ${level}.</p>`;

function footer() {
  const toolLinks = TOOLS.filter((t) => !t.hidden).map((t) => `<a href="/${t.slug}/">${LABELS[t.slug] || t.nav}</a>`).join("\n        ");
  return `<footer class="site-footer">
    <div class="footer-cols">
      <nav class="footer-col footer-more" aria-label="More">
        <a href="/teachers/">For teachers</a>
        <a href="${TRIP_MATHS}" target="_blank" rel="noopener">Trip Maths: AI maths tutor</a>
        <a href="/about/">About</a>
        <a href="/privacy/">Privacy</a>
        <a href="/terms/">Terms</a>
        <a href="https://ko-fi.com/spindecks" target="_blank" rel="noopener">Support / tip</a>
      </nav>
    </div>
    <details class="footer-all footer-suggest">
      <summary>Suggest an idea</summary>
        <form id="suggestForm" class="suggest-form" action="https://formspree.io/f/xzdnlkjp" method="POST">
          <label for="suggestText" class="muted suggest-label">What else would you like to see?</label>
          <input type="hidden" name="_subject" value="SpinDecks suggestion" />
          <input type="hidden" name="source" value="footer-suggestion" />
          <div class="suggest-row">
            <input id="suggestText" name="suggestion" type="text" class="suggest-input" placeholder="A tool, a feature, anything…" maxlength="500" autocomplete="off" required />
            <button type="submit" class="btn suggest-send">Send</button>
          </div>
        </form>
        <p id="suggestNote" class="muted suggest-note" hidden></p>
    </details>
    <details class="footer-all">
      <summary>All games and tools</summary>
      <nav aria-label="All games and tools">
        ${toolLinks}
        <a href="/maths-quiz-questions/">Maths quiz questions</a>
        <a href="/emoji-maths-puzzles/">Emoji maths puzzles</a>
        <a href="/games-like-pointless/">Games like Pointless</a>
        <a href="/family-fortunes-game-online/">Family Fortunes-style game</a>
      </nav>
    </details>
    <p class="footer-legal muted">© ${new Date().getFullYear()} SpinDecks · free · no account needed</p>
  </footer>
  <script type="module" src="/js/suggest.js?v=${T}"></script>
  <script type="module" src="/js/topbar.js?v=${T}"></script>
  <script type="module" src="/js/pal.js?v=${T}"></script>`;
}

/* ---------- the app shell (all tool panels; app.js wires them) ---------- */

// Every tool page ships the full app so the existing app.js works unchanged.
// All panels carry `hidden`; the generator reveals the active one per route.
const PANELS = String.raw`  <!-- WHEEL -->
  <main class="view view-wheel" data-view-panel="wheel" hidden>
    <section class="panel editor" aria-label="Wheel entries and settings">
      <div class="wheel-switcher">
        <label class="sr-only" for="wheelSelect">Active wheel</label>
        <select id="wheelSelect" title="Switch wheel"></select>
        <button id="newWheelBtn" class="mini-btn" title="New wheel">New</button>
        <button id="renameWheelBtn" class="mini-btn" title="Rename wheel">Rename</button>
        <button id="deleteWheelBtn" class="mini-btn" title="Delete wheel">Delete</button>
      </div>
      <div class="editor-head">
        <span id="entryCount" class="entry-count">0 entries</span>
        <div class="editor-tools">
          <button id="imagesBtn" class="mini-btn" title="Add images to slices">Images</button>
          <button id="shuffleBtn" class="mini-btn" title="Shuffle order">Shuffle</button>
          <button id="sortBtn" class="mini-btn" title="Sort A to Z">Sort</button>
          <button id="dedupeBtn" class="mini-btn" title="Remove duplicates">Unique</button>
        </div>
      </div>
      <textarea id="entries" class="entries" spellcheck="false"
        placeholder="One name per line…&#10;&#10;Tips:&#10;Alice*3          weight (3× more likely)&#10;Bob #ff5a5f      custom colour&#10;Cara *2 #0af     both"></textarea>
      <div class="editor-options">
        <label class="opt"><input type="checkbox" id="eliminationMode" /> Elimination mode <span class="opt-hint">(spin to knock out — last one wins)</span></label>
        <label class="opt"><input type="checkbox" id="removeWinner" /> Remove winner after each spin</label>
        <label class="opt"><input type="checkbox" id="soundOn" checked /> Sound</label>
        <label class="opt"><input type="checkbox" id="confettiOn" checked /> Confetti</label>
        <label class="opt slider-opt">
          Spin length <output id="spinLenOut">5s</output>
          <input type="range" id="spinLen" min="2" max="12" step="1" value="5" />
        </label>
      </div>
    </section>
    <section class="panel stage" aria-label="The wheel">
      <div class="style-toggle seg-toggle" role="tablist" aria-label="Picker style">
        <button class="seg is-active" data-wheel-style="wheel" role="tab">Wheel</button>
        <button class="seg" data-wheel-style="reel" role="tab">Reel</button>
      </div>
      <div class="wheel-wrap">
        <canvas id="wheel" width="720" height="720" role="img" aria-label="Spinning wheel of names"></canvas>
        <div class="pointer" aria-hidden="true"></div>
        <button id="spinBtn" class="spin-hub" aria-label="Spin the wheel">SPIN</button>
      </div>
      <button id="spinReel" class="btn primary reel-spin" aria-label="Spin the reel">SPIN</button>
      <p class="hint">Press <kbd>Space</kbd> to spin · <kbd>F</kbd> for fullscreen</p>
    </section>
    <aside class="panel history" aria-label="Winner history">
      <div class="history-head">
        <h2>Results</h2>
        <button id="clearHistory" class="mini-btn" title="Clear results">clear</button>
      </div>
      <ol id="historyList" class="history-list" aria-live="polite"></ol>
    </aside>
  </main>

  <!-- SLOTS -->
  <main class="view view-slots" data-view-panel="slots" hidden>
    <section class="panel tool-panel slots-panel">
      <div class="slots-head"><h2>Slot reels</h2></div>
      <p class="muted">Spin several reels at once. Each can use any saved wheel.</p>
      <div class="slots-controls">
        <label>Reels <input type="number" id="slotCount" min="2" max="6" value="3" /></label>
        <button id="slotSameSource" class="mini-btn" title="Point every reel at the same wheel">Match all to first</button>
      </div>
      <div id="slotReels" class="slot-reels"></div>
      <div class="slots-footer">
        <button id="slotsSpin" class="btn primary slots-spin" aria-label="Spin all reels">Spin all</button>
      </div>
      <div class="slots-results">
        <div class="history-head">
          <h2>Results</h2>
          <button id="slotClear" class="mini-btn" title="Clear results">clear</button>
        </div>
        <ol id="slotHistory" class="history-list" aria-live="polite"></ol>
      </div>
    </section>
  </main>

  <!-- NUMBERS -->
  <main class="view view-numbers" data-view-panel="numbers" hidden>
    <section class="panel tool-panel numbers-panel">
      <div class="seg-toggle num-modes" role="tablist" aria-label="Mode">
        <button class="seg is-active" data-num-mode="gen" role="tab" aria-selected="true">Random numbers</button>
        <button class="seg" data-num-mode="thermo" role="tab" aria-selected="false">Thermostat game</button>
      </div>
      <div id="numGen">
      <div class="counter-head"><h2>Random numbers</h2></div>
      <p class="muted">Pick a range and how many to draw.</p>
      <div class="numbers-controls">
        <label class="score-setup-item">Min <input type="number" id="numMin" class="setup-num" value="1" /></label>
        <label class="score-setup-item">Max <input type="number" id="numMax" class="setup-num" value="100" /></label>
        <label class="score-setup-item">How many <input type="number" id="numCount" class="setup-num" min="1" value="1" /></label>
        <label class="opt"><input type="checkbox" id="numUnique" /> No repeats</label>
      </div>
      <div class="numbers-presets">
        <button class="chip" data-preset="dice">Dice (1–6)</button>
        <button class="chip" data-preset="d20">D20</button>
        <button class="chip" data-preset="coin">Coin flip</button>
        <button class="chip" data-preset="h100">1–100</button>
        <button class="chip" data-preset="lottery">Lottery (6 of 49)</button>
      </div>
      <button id="numGenerate" class="btn primary numbers-go">Generate</button>
      <div id="numResult" class="numbers-result" aria-live="polite"></div>
      <div class="numbers-foot">
        <span id="numMeta" class="muted"></span>
        <button id="numCopy" class="mini-btn" hidden>Copy</button>
      </div>
      </div>
      <div id="numThermo" class="thermo" hidden></div>
    </section>
  </main>

  <!-- TIMER -->
  <main class="view view-timer" data-view-panel="timer" hidden>
    <section class="panel tool-panel timer-panel">
      <div class="seg-toggle" role="tablist" aria-label="Timer mode">
        <button class="seg is-active" data-timer-mode="countdown" role="tab">Countdown</button>
        <button class="seg" data-timer-mode="stopwatch" role="tab">Stopwatch</button>
      </div>
      <div id="timerDisplay" class="big-clock">05:00</div>
      <div id="countdownSetup" class="timer-setup">
        <div class="preset-row">
          <button class="chip" data-secs="60">1:00</button>
          <button class="chip" data-secs="180">3:00</button>
          <button class="chip" data-secs="300">5:00</button>
          <button class="chip" data-secs="600">10:00</button>
          <button class="chip" data-secs="900">15:00</button>
        </div>
        <div class="custom-time">
          <input type="number" id="mmIn" min="0" max="599" value="5" aria-label="Minutes" /> :
          <input type="number" id="ssIn" min="0" max="59" value="0" aria-label="Seconds" />
          <button id="setTimeBtn" class="mini-btn">Set</button>
        </div>
      </div>
      <div class="timer-controls">
        <button id="timerStart" class="btn primary">Start</button>
        <button id="timerPause" class="btn">Pause</button>
        <button id="timerReset" class="btn">Reset</button>
      </div>
      <label class="opt"><input type="checkbox" id="timerBeep" checked /> Beep when countdown ends</label>
    </section>
  </main>

  <!-- GROUPS -->
  <main class="view view-groups" data-view-panel="groups" hidden>
    <section class="panel tool-panel groups-panel">
      <div class="counter-head">
        <h2>Team / group maker</h2>
        <button id="loadFromWheel" class="mini-btn" title="Copy the current wheel's names in here">Load current wheel</button>
      </div>
      <p class="muted">Split a list of names into random, balanced teams.</p>
      <textarea id="groupNames" class="entries" spellcheck="false" placeholder="One name per line…"></textarea>
      <div class="groups-controls">
        <div class="seg-toggle" role="tablist" aria-label="Split mode">
          <button class="seg is-active" data-group-mode="count" role="tab">By number of teams</button>
          <button class="seg" data-group-mode="size" role="tab">By team size</button>
        </div>
        <label class="group-num">
          <span id="groupNumLabel">How many teams?</span>
          <input type="number" id="groupNum" min="1" max="100" value="4" />
        </label>
        <button id="makeGroups" class="btn primary">Make teams</button>
      </div>
      <div class="groups-result-head" hidden>
        <span id="groupsSummary" class="muted"></span>
        <div class="editor-tools">
          <button id="rerollGroups" class="mini-btn" title="Shuffle again">Re-roll</button>
          <button id="copyGroups" class="mini-btn" title="Copy result as text">Copy</button>
          <button id="sendToWheels" class="mini-btn" title="Create a wheel for each team">To wheels</button>
        </div>
      </div>
      <div id="groupsGrid" class="counter-grid" aria-live="polite"></div>
    </section>
  </main>

  <!-- DARTS (scores view — darts X01 + cricket; general scoring lives in Score pad) -->
  <main class="view view-scores" data-view-panel="scores" hidden>
    <section class="panel tool-panel scores-panel">
      <div class="counter-head">
        <h2>Darts scoreboard</h2>
        <button id="addPlayer" class="btn primary">Add player</button>
      </div>
      <div class="seg-toggle scores-mode" role="tablist" aria-label="Darts game">
        <button class="seg is-active" data-score-mode="darts" role="tab">Darts (X01)</button>
        <button class="seg" data-score-mode="cricket" role="tab">Cricket</button>
      </div>
      <div id="scoreSetup" class="score-setup"></div>
      <p id="scoreHint" class="muted"></p>
      <div id="scoreGrid" class="score-grid"></div>
    </section>
  </main>

  <!-- SCORE PAD (generic multi-player, multi-round) -->
  <main class="view view-scorepad" data-view-panel="scorepad" hidden>
    <section class="panel tool-panel scorepad-panel">
      <div class="sp-toolbar">
        <label class="sr-only" for="spGame">Game</label>
        <select id="spGame" title="Switch game"></select>
        <button id="spNewGame" class="mini-btn">New game</button>
        <button id="spRenameGame" class="mini-btn">Rename</button>
        <button id="spDupGame" class="mini-btn">Duplicate</button>
        <button id="spDeleteGame" class="mini-btn">Delete</button>
      </div>
      <div class="sp-controls">
        <button id="spAddRound" class="btn primary">Add round</button>
        <button id="spAddPlayer" class="mini-btn">Add player</button>
        <button id="spUndo" class="mini-btn">Undo</button>
        <button id="spExport" class="mini-btn">Export CSV</button>
        <label class="opt"><input type="checkbox" id="spLowWins" /> Lowest wins</label>
        <label class="opt"><input type="checkbox" id="spWake" /> Keep screen awake</label>
      </div>
      <div id="spTableWrap" class="sp-table-wrap">
        <table id="spTable" class="sp-table"></table>
      </div>
    </section>
    <div id="spKeypad" class="sp-keypad" hidden>
      <div class="sp-keypad-head">
        <span id="spKeypadWho" class="sp-keypad-who"></span>
        <span id="spKeypadValue" class="sp-keypad-value">0</span>
      </div>
      <div class="sp-keys">
        <button data-key="1">1</button><button data-key="2">2</button><button data-key="3">3</button>
        <button data-key="4">4</button><button data-key="5">5</button><button data-key="6">6</button>
        <button data-key="7">7</button><button data-key="8">8</button><button data-key="9">9</button>
        <button data-key="sign">±</button><button data-key="0">0</button><button data-key="back">⌫</button>
        <button data-key="clear" class="sp-key-wide">Clear</button>
        <button data-key="next" class="sp-key-wide">Next</button>
        <button data-key="done" class="sp-key-wide primary">Done</button>
      </div>
    </div>
  </main>

  <!-- COUNTER -->
  <main class="view view-counter" data-view-panel="counter" hidden>
    <section class="panel tool-panel counter-panel">
      <div class="counter-head">
        <h2>Counters</h2>
        <button id="addCounter" class="btn primary">New counter</button>
      </div>
      <p class="muted">Track spins, slot pulls, score, deaths — anything. Saved locally.</p>
      <div id="counterGrid" class="counter-grid"></div>
    </section>
  </main>

  <!-- DICE -->
  <main class="view view-dice" data-view-panel="dice" hidden>
    <section class="panel tool-panel dice-panel">
      <div class="counter-head"><h2>Dice roller</h2></div>
      <p class="muted">Type dice like <code>3d6+2</code>, or tap one below.</p>
      <div class="dice-input-row">
        <input id="diceNotation" class="dice-input" type="text" spellcheck="false" autocomplete="off" placeholder="e.g. 3d6+2" aria-label="Dice notation" />
        <button id="diceRoll" class="btn primary">Roll</button>
      </div>
      <p id="diceError" class="dice-error" role="alert" hidden></p>
      <div class="dice-quick" aria-label="Quick dice">
        <button class="chip" data-die="4">d4</button>
        <button class="chip" data-die="6">d6</button>
        <button class="chip" data-die="8">d8</button>
        <button class="chip" data-die="10">d10</button>
        <button class="chip" data-die="12">d12</button>
        <button class="chip" data-die="20">d20</button>
        <button class="chip" data-die="100">d100</button>
      </div>
      <div class="dice-presets">
        <button class="chip" data-dice="4d6kh3">Stat roll</button>
        <button class="chip" data-dice="2d20kh1">Advantage</button>
        <button class="chip" data-dice="2d20kl1">Disadvantage</button>
      </div>
      <div id="diceResult" class="dice-result" aria-live="polite"></div>
      <div class="dice-history-wrap">
        <div class="history-head">
          <h2>Rolls</h2>
          <button id="diceClear" class="mini-btn" title="Clear roll history">clear</button>
        </div>
        <ol id="diceHistory" class="history-list" aria-live="polite"></ol>
      </div>
    </section>
  </main>

  <!-- FIRST PLAYER -->
  <main class="view view-firstplayer" data-view-panel="firstplayer" hidden>
    <section class="panel tool-panel fp-panel">
      <div class="seg-toggle" role="tablist" aria-label="Mode">
        <button class="seg is-active" data-fp-mode="count" role="tab">Count</button>
        <button class="seg" data-fp-mode="names" role="tab">Names</button>
        <button class="seg" data-fp-mode="touch" role="tab">Touch</button>
      </div>

      <div id="fpCount" class="fp-mode">
        <p class="fp-q">How many players?</p>
        <div class="fp-step-row">
          <button id="fpMinus" class="fp-step-btn" aria-label="Fewer players">–</button>
          <span id="fpNum" class="fp-num">4</span>
          <button id="fpPlus" class="fp-step-btn" aria-label="More players">+</button>
        </div>
      </div>

      <div id="fpNames" class="fp-mode" hidden>
        <textarea id="fpNameList" class="entries" spellcheck="false" placeholder="One name per line…"></textarea>
      </div>

      <div id="fpTouch" class="fp-mode" hidden>
        <div id="fpTouchPad" class="fp-touchpad"><p class="fp-touch-hint">Everyone press and hold a finger here</p></div>
      </div>

      <button id="fpPick" class="btn primary fp-pick">Pick first player</button>
      <button id="fpOrder" class="mini-btn fp-order-btn">…and full turn order</button>
      <div id="fpResult" class="fp-result" aria-live="polite"></div>
      <ol id="fpOrderList" class="fp-order-list" aria-live="polite" hidden></ol>
    </section>
  </main>

  <!-- CHESS CLOCK (multi-player game clock) -->
  <main class="view view-chessclock" data-view-panel="chessclock" hidden>
    <section class="panel tool-panel cc-panel">
      <div id="ccSetup" class="cc-setup">
        <label class="score-setup-item">Players <input type="number" id="ccCount" class="setup-num" min="2" max="6" value="2" /></label>
        <label class="score-setup-item">Minutes each <input type="number" id="ccMin" class="setup-num" min="1" max="180" value="5" /></label>
        <label class="score-setup-item">Increment (sec) <input type="number" id="ccInc" class="setup-num" min="0" max="60" value="0" /></label>
        <button id="ccStart" class="btn primary">Start clock</button>
        <p class="muted">Tap your area to end your turn.</p>
      </div>
      <div id="ccBoard" class="cc-board" hidden></div>
      <div id="ccControls" class="cc-controls" hidden>
        <button id="ccPause" class="btn">Pause</button>
        <button id="ccReset" class="btn">Reset</button>
        <label class="opt"><input type="checkbox" id="ccWake" /> Keep screen awake</label>
      </div>
    </section>
  </main>

  <!-- BRACKET (tournament generator: knockout / league / groups) -->
  <main class="view view-bracket" data-view-panel="bracket" hidden>
    <section class="panel tool-panel bracket-panel">
      <div class="bk-setup">
        <div class="seg-toggle" role="tablist" aria-label="Format">
          <button class="seg is-active" data-bk-format="knockout" role="tab">Knockout</button>
          <button class="seg" data-bk-format="league" role="tab">League</button>
          <button class="seg" data-bk-format="groups" role="tab">Groups</button>
        </div>
        <textarea id="bkEntrants" class="entries" spellcheck="false" placeholder="One player or team per line…"></textarea>
        <div class="bk-opts">
          <div class="seg-toggle" role="tablist" aria-label="Seeding">
            <button class="seg is-active" data-bk-seed="order" role="tab">Keep order</button>
            <button class="seg" data-bk-seed="random" role="tab">Random seeds</button>
          </div>
          <label id="bkGroupsOpt" class="score-setup-item" hidden>Groups <input type="number" id="bkGroupCount" class="setup-num" min="2" max="8" value="2" /></label>
          <label id="bkQualOpt" class="score-setup-item" hidden>Qualify <input type="number" id="bkQualify" class="setup-num" min="1" max="4" value="2" /></label>
          <div id="bkPointsOpt" class="bk-points" hidden>
            <span class="bk-points-label">Points</span>
            <label class="score-setup-item">Win <input type="number" id="bkPtsWin" class="setup-num" min="0" max="20" value="3" /></label>
            <label class="score-setup-item">Draw <input type="number" id="bkPtsDraw" class="setup-num" min="0" max="20" value="1" /></label>
            <label class="score-setup-item">Loss <input type="number" id="bkPtsLoss" class="setup-num" min="0" max="20" value="0" /></label>
          </div>
          <button id="bkGenerate" class="btn primary">Generate</button>
        </div>
      </div>
      <div id="bkResult" class="bk-result" aria-live="polite"></div>
    </section>
  </main>

  <!-- THE BT DOJO (head-to-head classroom quiz game; dojo.js builds the screens) -->
  <main class="view view-dojo" data-view-panel="dojo" hidden>
    <section class="panel dojo-panel" aria-label="The BT Dojo quiz game"></section>
  </main>
  <!-- REVEAL CARDS (teacher-paced flashcards; reveal.js builds the screens) -->
  <main class="view view-reveal" data-view-panel="reveal" hidden>
    <section class="panel reveal-panel" aria-label="Reveal cards flashcards"></section>
  </main>
  <!-- PAIRS (matching/memory game; pairs.js builds the screens) -->
  <main class="view view-pairs" data-view-panel="pairs" hidden>
    <section class="panel pairs-panel" aria-label="Pairs matching game"></section>
  </main>
  <!-- BINGO (whole-class caller + card maker; bingo.js builds the screens) -->
  <main class="view view-bingo" data-view-panel="bingo" hidden>
    <section class="panel bingo-panel" aria-label="Classroom bingo"></section>
  </main>
  <!-- CLASS QUIZ (team quiz; classquiz.js builds the screens) -->
  <main class="view view-classquiz" data-view-panel="classquiz" hidden>
    <section class="panel classquiz-panel" aria-label="Class team quiz"></section>
  </main>
  <!-- GRID CLAIM (two-team connect game; gridclaim.js builds the screens) -->
  <main class="view view-gridclaim" data-view-panel="gridclaim" hidden>
    <section class="panel gridclaim-panel" aria-label="Grid claim connect game"></section>
  </main>
  <!-- COUNTDOWN (letters/numbers/conundrum game; countdown.js builds the screens) -->
  <main class="view view-countdown" data-view-panel="countdown" hidden>
    <section class="panel countdown-panel" aria-label="Countdown letters and numbers game"></section>
  </main>
  <!-- HANGMAN (word guessing game; hangman.js builds the screens) -->
  <main class="view view-hangman" data-view-panel="hangman" hidden>
    <section class="panel hangman-panel" aria-label="Hangman word game"></section>
  </main>
  <!-- NOUGHTS & CROSSES (two-player / vs computer; noughts.js builds the screens) -->
  <main class="view view-noughts" data-view-panel="noughts" hidden>
    <section class="panel noughts-panel" aria-label="Noughts and crosses game"></section>
  </main>
  <!-- LEXICON (five-letter word puzzle; lexicon.js builds the screens) -->
  <main class="view view-lexicon" data-view-panel="lexicon" hidden>
    <section class="panel lexicon-panel" aria-label="Lexicon word puzzle"></section>
  </main>
  <!-- NUMBERWANG (nonsense maths game show; numberwang.js builds the screens) -->
  <main class="view view-numberwang" data-view-panel="numberwang" hidden>
    <section class="panel numberwang-panel" aria-label="Numberwang nonsense maths game"></section>
  </main>
  <!-- MATHS PIRATES (coordinates treasure game; pirates.js builds the screens) -->
  <main class="view view-pirates" data-view-panel="pirates" hidden>
    <section class="panel pirates-panel" aria-label="Maths Pirates coordinates treasure game"></section>
  </main>
  <!-- CHRISTMAS TREASURE (festive coordinates game; pirates.js builds the screens) -->
  <main class="view view-xmas" data-view-panel="xmas" hidden>
    <section class="panel xmas-panel" aria-label="Christmas Treasure coordinates game"></section>
  </main>
  <!-- CHRISTMAS QUIZ (host-run multi-round quiz; xquiz.js builds the screens) -->
  <main class="view view-xquiz" data-view-panel="xquiz" hidden>
    <section class="panel xquiz-panel" aria-label="Christmas Quiz"></section>
  </main>
  <!-- LOBSTER POTS (the game's own page; lobster.js builds the class version folded underneath) -->
  <main class="view view-lobster" data-view-panel="lobster" hidden>
    <a class="hub-dive lp-hero" href="/lobster-pots/play/" data-dl-to="lobster-pots" data-dl-from="lobster-page" data-dl-where="hero">
      <img class="hub-dive-bg" src="/assets/art/village.webp?v=1" width="1320" height="600" alt="A cartoon fishing village, with a lobster in a red boat" />
      <span class="hub-dive-txt"><img class="lp-logo" src="/assets/art/lp-logo.webp?v=1" width="560" height="262" alt="Lobster Pots" /><span class="hub-dive-ttl">Outfish four rivals in ten days</span><span class="btn primary hub-dive-go">Play free →</span></span>
    </a>
    <div class="lp-cards">
      <figure><img src="/assets/art/lp-fish.webp?v=1" width="800" height="600" alt="" loading="lazy" /><figcaption><b>Fish</b> Far out pays more, until a storm.</figcaption></figure>
      <figure><img src="/assets/art/lp-spend.webp?v=1" width="800" height="600" alt="" loading="lazy" /><figcaption><b>Spend</b> Hats, pets, even a cottage.</figcaption></figure>
      <figure><img src="/assets/art/lp-win.webp?v=1" width="800" height="600" alt="" loading="lazy" /><figcaption><b>Win</b> 17 medals, each with a prize.</figcaption></figure>
    </div>
    <details class="lp-class">
      <summary>Play it with a class <span>Print the sheets and run it from the board</span></summary>
      <section class="panel lobster-panel" aria-label="Lobster Pots for a class"></section>
    </details>
  </main>
  <!-- THE GREAT ELF GAME (print-and-play Christmas business game; elf.js builds the screens) -->
  <main class="view view-elf" data-view-panel="elf" hidden>
    <section class="panel elf-panel" aria-label="The Great Elf Game print-and-play Christmas game"></section>
  </main>
  <!-- QUIZ DASH (geometry-dash-style AI quiz runner; dash.js builds the screens) -->
  <main class="view view-dash" data-view-panel="dash" hidden>
    <section class="panel dash-panel" aria-label="Quiz Dash AI quiz runner"></section>
  </main>
  <!-- CLASS CLASH (classroom gamification arena; clash.js builds the screens) -->
  <main class="view view-clash" data-view-panel="clash" hidden>
    <section class="panel clash-panel" aria-label="Reef Rivals classroom reward arena"></section>
  </main>
  <!-- DEEP DIVE (Krillion-style maths rarity game; deepdive.js builds the screens) -->
  <main class="view view-deepdive" data-view-panel="deepdive" hidden>
    <section class="panel deepdive-panel" aria-label="Deep Dive maths rarity game"></section>
  </main>
  <!-- KS3 DEEP DIVE (same engine, KS3 maths prompts, practice only; deepdive.js builds the screens) -->
  <main class="view view-ks3dive" data-view-panel="ks3dive" hidden>
    <section class="panel ks3dive-panel" aria-label="KS3 Deep Dive maths rarity game"></section>
  </main>
  <!-- GCSE DEEP DIVE (same engine, GCSE maths prompts, practice only; deepdive.js builds the screens) -->
  <main class="view view-gcsedive" data-view-panel="gcsedive" hidden>
    <section class="panel gcsedive-panel" aria-label="GCSE Deep Dive maths rarity game"></section>
  </main>
  <!-- NEW YEAR DIVE (same engine, prompts about the new year's number, practice only; deepdive.js builds the screens) -->
  <main class="view view-newyeardive" data-view-panel="newyeardive" hidden>
    <section class="panel newyeardive-panel" aria-label="New Year Dive 2027 maths quiz"></section>
  </main>
  <!-- A-LEVEL DEEP DIVE (same engine, A-level maths prompts, practice only; deepdive.js builds the screens) -->
  <main class="view view-aleveldive" data-view-panel="aleveldive" hidden>
    <section class="panel aleveldive-panel" aria-label="A-level Deep Dive maths rarity game"></section>
  </main>
  <!-- DAILY ANGLE (daily angle-guessing puzzle; angle.js builds the screens) -->
  <main class="view view-angle" data-view-panel="angle" hidden>
    <section class="panel angle-panel" aria-label="Daily Angle puzzle"></section>
  </main>
  <!-- SHOAL (the maths Noillirk: Deep Dive in reverse, most common answer wins; shoal.js builds the screens) -->
  <main class="view view-shoal" data-view-panel="shoal" hidden>
    <section class="panel shoal-panel" aria-label="Shoal maths hivemind game (the maths version of Noillirk)"></section>
  </main>
  <!-- PERCENTILE (daily 1% Club-style maths ladder; percentile.js builds the screens) -->
  <main class="view view-percentile" data-view-panel="percentile" hidden>
    <section class="panel percentile-panel" aria-label="Percentile, the daily 1% Club-style maths quiz"></section>
  </main>
  <!-- AXIOM DAILY (the maths daily quiz: an equation crossword finished from a tile tray; axiomdaily.js builds the screens) -->
  <main class="view view-axiomdaily" data-view-panel="axiomdaily" hidden>
    <section class="panel axiomdaily-panel" aria-label="Axiom Daily, the maths daily quiz"></section>
  </main>
  <!-- EMOJI ALGEBRA (daily fruit-picture equations; emojialgebra.js builds the screens) -->
  <main class="view view-emojialgebra" data-view-panel="emojialgebra" hidden>
    <section class="panel emojialgebra-panel" aria-label="Emoji Algebra daily puzzle"></section>
  </main>

  <!-- DAVY'S LOCKER (the daily mystery number; locker.js builds the screens) -->
  <main class="view view-locker" data-view-panel="locker" hidden>
    <section class="panel locker-panel" aria-label="Davy's Locker, the daily mystery number puzzle"></section>
  </main>

  <!-- MATHS GRID (daily 3×3 number-property grid; mathsgrid.js builds the screens) -->
  <main class="view view-mathsgrid" data-view-panel="mathsgrid" hidden>
    <section class="panel mathsgrid-panel" aria-label="Maths Grid daily puzzle"></section>
  </main>
  <!-- MATHS CONNECTIONS (daily NYT-style grouping puzzle; connections.js builds the screens) -->
  <main class="view view-connections" data-view-panel="connections" hidden>
    <section class="panel connections-panel" aria-label="Maths Connections daily puzzle"></section>
  </main>
  <!-- MATHS PIPS (daily NYT-style domino-placement puzzle; pips.js builds the screens) -->
  <main class="view view-pips" data-view-panel="pips" hidden>
    <section class="panel pips-panel" aria-label="Maths Pips daily domino puzzle"></section>
  </main>
  <!-- CHESS (2-player chess on the chesslib.js engine; chess.js builds the screens) -->
  <main class="view view-chesspuzzle" data-view-panel="chesspuzzle" hidden>
    <section class="panel chesspuzzle-panel" aria-label="Daily chess puzzle"></section>
  </main>
  <main class="view view-chess" data-view-panel="chess" hidden>
    <section class="panel chess-panel" aria-label="Chess board game"></section>
  </main>
  <!-- CODEBREAKER (maths codebreaker worksheet generator; codebreaker.js builds the screens) -->
  <main class="view view-codebreaker" data-view-panel="codebreaker" hidden>
    <section class="panel codebreaker-panel" aria-label="Maths Codebreaker worksheet generator"></section>
  </main>
  <!-- AXIOM (2–4 player equation board game; axiom.js builds the screens) -->
  <main class="view view-axiom" data-view-panel="axiom" hidden>
    <section class="panel axiom-panel" aria-label="Axiom equation board game"></section>
  </main>`;

const MODALS = String.raw`  <div id="winnerModal" class="modal" hidden>
    <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="winnerName">
      <p id="modalEyebrow" class="modal-eyebrow">Winner</p>
      <p id="winnerName" class="modal-winner"></p>
      <p id="modalSub" class="modal-sub" hidden></p>
      <div class="modal-actions">
        <button id="winnerRemove" class="btn">Remove from wheel</button>
        <button id="winnerClose" class="btn primary">Close</button>
      </div>
    </div>
  </div>
  <div id="imagesModal" class="modal" hidden>
    <div class="modal-card images-card" role="dialog" aria-modal="true" aria-labelledby="imagesTitle">
      <div class="images-head">
        <h2 id="imagesTitle">Slice images</h2>
        <button id="imagesClose" class="icon-btn" aria-label="Close">✕</button>
      </div>
      <p class="muted">Add a picture to any name — it shows on that slice. Stored locally in your browser.</p>
      <div id="imagesList" class="images-list"></div>
    </div>
  </div>
  <div id="supportModal" class="modal" hidden>
    <div class="modal-card support-card" role="dialog" aria-modal="true" aria-labelledby="supportTitle">
      <div class="images-head">
        <h2 id="supportTitle">SpinDecks <span class="pro-badge">Pro</span></h2>
        <button id="supportClose" class="icon-btn" aria-label="Close">✕</button>
      </div>
      <p class="muted support-lead">SpinDecks is free, and always will be. Signing in is free too, and keeps your scores and streaks on every device. Premium adds extras for teachers and creators:</p>
      <ul class="pro-list">
        <li><span class="pro-live">Live</span> Your wheels, quiz sets and their leaderboards on every device</li>
        <li><span class="pro-live">Live</span> Custom branding — your accent colour and name on screen</li>
        <li><span class="pro-live">Live</span> Higher limits — unlimited saved wheels and question sets</li>
        <li><span class="pro-live">Live</span> Leaderboard export — download class results as CSV</li>
      </ul>
      <div class="pro-cta">
        <button class="btn primary" data-open-account>Sign in &amp; go Premium</button>
      </div>
      <div id="tipBlock" class="tip-block" hidden>
        <p class="muted">Enjoying it? A small tip helps keep it running — entirely optional.</p>
        <a id="tipBtn" class="btn tip-btn">Leave a tip</a>
      </div>
    </div>
  </div>
  <canvas id="confetti" class="confetti-canvas" aria-hidden="true"></canvas>
  <input type="file" id="importFile" accept="application/json" hidden />
  <input type="file" id="sliceImageFile" accept="image/*" hidden />
  <div id="toast" class="toast" role="status" aria-live="polite" hidden></div>`;

// Reveal the active panel by stripping its `hidden` attribute.
// Every page holds every panel, so pictures in the hidden ones wait until they're shown.
function activate(view) {
  const page = PANELS.replace(`data-view-panel="${view}" hidden`, `data-view-panel="${view}"`);
  return page.replace(/<main [^>]*\shidden>[\s\S]*?<\/main>/g, (m) => m.replace(/<img (?![^>]*loading=)/g, '<img loading="lazy" '));
}

/* ---------- tool-page prose ---------- */

// Tools rather than games: their fold says "How to use it".
const USE_IT = new Set(["wheel-of-names", "random-team-generator", "first-player-picker", "slot-machine", "dice-roller", "random-number-generator", "tournament-bracket", "scorepad", "darts-scoreboard", "chess-clock", "countdown-timer", "tally-counter", "reveal-cards", "codebreaker"]);

function toolCopy(t) {
  const steps = t.steps.map((s) => `<li>${s}</li>`).join("\n        ");
  const who = t.whoFor.map(([w, txt]) => `<li><strong>${w}:</strong> ${txt}</li>`).join("\n        ");
  const faq = t.faq
    .map(([q, a]) => `<details>\n          <summary>${q}</summary>\n          <p>${a}</p>\n        </details>`)
    .join("\n        ");
  // Only the heading shows: all the reading (intro, steps, who it's for, FAQ) sits
  // behind one link, in the HTML for search engines. On a game whose start screen
  // has its own rules fold, js/howto.js moves this text into that one.
  const how = USE_IT.has(t.slug) ? "How to use it" : "How to play";
  const related = relatedFor(t.base || t.slug)
    .map((s) => {
      const rt = TOOL_BY_SLUG[s];
      const nav = rt.nav || rt.h1.replace(/ —.*/, ""), name = t.lang === "en-US" ? nav.replace(/\bMaths\b/g, "Math").replace(/\bmaths\b/g, "math") : nav;
      const shot = shotImg(s);
      return `<a class="related-card${shot ? " has-shot" : ""}" href="/${s}/">${shot}<span class="related-card-name">${name}</span></a>`;
    })
    .join("\n          ");
  return `<section class="tool-copy" data-for="${t.view}"${t.ownHow ? ' data-own="1"' : ""}>
      <h1>${t.h1}</h1>${t.tripMaths ? "\n      " + tripMathsLine(t.tripMaths) : ""}
      <details class="tool-more">
        <summary>${how}</summary>
        <div class="tool-more-body">
          <p class="tool-intro">${t.intro}</p>
          <div class="tool-steps-box">
            <h2>${how}</h2>
            <ol class="tool-steps">
              ${steps}
            </ol>
          </div>
          <h2>Who it's for</h2>
          <ul class="tool-who">
            ${who}
          </ul>
          <h2>Questions</h2>
          <div class="tool-faq">
            ${faq}
          </div>
        </div>
      </details>
      ${DAILY_TOOLS.has(t.slug) ? `<nav class="tool-related is-daily" aria-label="More to play">
        ${lpBanner("game", "Fish, spend, build your village")}
        <p class="related-all"><a href="/daily/">All ten daily puzzles →</a></p>
      </nav>` : `<nav class="tool-related" aria-label="More games and tools">
        <h2>${t.slug === "lobster-pots" ? "Today's puzzles" : "More tools to try"}</h2>
        <div class="related-grid">
          ${related}
        </div>
      </nav>`}
    </section>`;
}

// Internal links to related tools — same hub category first (padded with other
// maths games). Keeps every tool page linked into the site rather than a dead end.
function relatedFor(slug) {
  if (slug === "lobster-pots") return ["deep-dive", "maths-hivemind", "daily-angle", "maths-1-percent-quiz"];
  const grp = HUB_CATS.find((c) => c.slugs.includes(slug));
  let sl = grp ? grp.slugs.filter((s) => s !== slug) : [];
  // Dailies link to the rest of the main five first, then the others.
  if (grp && /daily puzzles/i.test(grp.label)) sl = HUB_CATS.filter((c) => /daily puzzles/i.test(c.label)).flatMap((c) => c.slugs).filter((s) => s !== slug);
  if (sl.length < 4) sl = sl.concat(HUB_CATS[0].slugs.filter((s) => s !== slug && !sl.includes(s)));
  return sl.filter((s) => TOOL_BY_SLUG[s] && !TOOL_BY_SLUG[s].hidden).slice(0, 6);
}

function toolJsonLd(t) {
  const grp = HUB_CATS.find((c) => c.slugs.includes(t.base || t.slug));
  const isUtility = grp && (grp.label === "Classroom pickers" || grp.label === "Scoreboards & timers");
  const app = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: t.h1,
    description: t.description,
    url: `${SITE.origin}/${t.slug}/`,
    applicationCategory: isUtility ? "UtilitiesApplication" : "GameApplication",
    operatingSystem: "Any",
    browserRequirements: "Requires JavaScript",
    inLanguage: t.lang || "en-GB",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "GBP" },
    publisher: { "@type": "Organization", name: "SpinDecks", url: SITE.origin + "/" },
  };
  const faq = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: t.faq.map(([q, a]) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a.replace(/<[^>]+>/g, "") },
    })),
  };
  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "SpinDecks", item: SITE.origin + "/" },
      { "@type": "ListItem", position: 2, name: t.nav || t.h1.replace(/ —.*/, ""), item: `${SITE.origin}/${t.slug}/` },
    ],
  };
  return [app, faq, breadcrumb];
}

/* ---------- page assembly ---------- */

function write(path, html) {
  const full = resolve(ROOT, path);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, html.trimStart() + "\n");
  console.log("wrote", path);
}

// Every module a script pulls in through static imports (its whole import
// tree). Browsers only find these one level at a time, so on a phone the game
// appears after several round trips; listing them as modulepreloads fetches
// the lot in parallel.
const DEP_CACHE = new Map();
function moduleTree(file, out = new Set()) {
  if (out.has(file)) return out;
  out.add(file);
  if (!DEP_CACHE.has(file)) {
    const src = existsSync(join(ROOT, "js", file)) ? readFileSync(join(ROOT, "js", file), "utf8") : "";
    const deps = [...src.matchAll(/(?:^|\n)\s*import\s(?:[^;]*?from\s*)?["']\.\/([\w.-]+\.js)/g)].map((m) => m[1]);
    DEP_CACHE.set(file, deps);
  }
  DEP_CACHE.get(file).forEach((d) => moduleTree(d, out));
  return out;
}

// The general-knowledge bank (build/divebank.mjs) goes out in pieces: the
// questions, loaded with the game, and their answer lists, which are most of its
// weight, in GK_FILES small files. A game fetches only the ones it's dealt.
// `k` is a question's key: the file its lists are in is k (base 36) % GK_FILES.
const GK_FILES = 64;
function writeDiveBank() {
  const key = (t) => { let h = 0x811c9dc5; for (const c of t) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; } return h; };
  const seen = new Set(), qs = [], files = Array.from({ length: GK_FILES }, () => []);
  for (const { g, ...e } of GK_BANK) {
    const n = key(e.text), k = n.toString(36);
    if (seen.has(k)) throw new Error("divebank: two questions with the same text or key: " + e.text);
    if (!Array.isArray(g) || g.length !== 6 || g.some((x) => !x.trim())) throw new Error("divebank: needs six lists: " + e.text);
    seen.add(k); qs.push("  " + JSON.stringify({ k, ...e }) + ",");
    files[n % GK_FILES].push("  " + JSON.stringify(k) + ": " + JSON.stringify(g) + ",");
  }
  const note = "// Made by build/generate.mjs from build/divebank.mjs. Edit that, not this.\n";
  writeFileSync(join(ROOT, "js", "divebank.js"), `${note}export const GK_FILES = ${GK_FILES};\nexport const GK_BANK = [\n${qs.join("\n")}\n];\n`);
  mkdirSync(join(ROOT, "js", "gk"), { recursive: true });
  files.forEach((f, i) => writeFileSync(join(ROOT, "js", "gk", i + ".js"), `${note}export default {\n${f.join("\n")}\n};\n`));
}

function toolPage(t) {
  const h = head({ title: t.title, description: t.description, canonicalPath: "/" + t.slug + "/", jsonld: toolJsonLd(t), noindex: !!t.hidden });
  // app.js loads each tool's module on demand; preload that module and both
  // import trees so they download alongside app.js instead of after it.
  const mod = VIEW_FILES[t.view];
  const files = new Set([...(mod ? moduleTree(mod) : []), ...moduleTree("app.js")]);
  files.delete("app.js");
  const preload = [...files].map((f) => `\n<link rel="modulepreload" href="/js/${f}?v=${T}" />`).join("");
  return `<!doctype html>
<html lang="${t.lang || "en"}">
<head>
${h}${preload}
</head>
<body>
<div id="app" data-view="${t.view}"${t.base ? ' data-alt="1"' : ""}>
  ${topbar(t.view)}
${activate(t.view)}
${MODALS}
</div>
${toolCopy(t)}
${footer()}
<script type="module" src="/js/app.js?v=${T}"></script>
${SW_REG}
</body>
</html>`;
}

// Hub layout: tools grouped into clear categories with a short one-line blurb
// each (kept here so the cards stay tight without touching every tool's content).
const HUB_CATS = [
  { label: "Daily puzzles", slugs: ["deep-dive", "maths-hivemind", "daily-angle", "maths-1-percent-quiz", "maths-connections"] },
  { label: "More daily puzzles", slugs: ["maths-grid", "maths-daily-quiz", "maths-pips", "mystery-number", "emoji-algebra"] },
  { label: "Maths games", slugs: ["axiom", "numberwang", "maths-pirates", "quiz-dash", "lobster-pots", "ks3-maths-krillion", "gcse-maths-krillion", "a-level-maths-krillion"] },
  { label: "Quiz & revision", slugs: ["bt-dojo", "reveal-cards", "codebreaker", "class-quiz", "pairs", "bingo", "grid-claim"] },
  { label: "Word & puzzle games", slugs: ["chess", "chess-puzzle", "lexicon", "hangman", "countdown", "noughts-and-crosses"] },
  { label: "Classroom pickers", slugs: ["wheel-of-names", "random-team-generator", "first-player-picker", "slot-machine", "dice-roller", "random-number-generator", "tournament-bracket"] },
  { label: "Scoreboards & timers", slugs: ["scorepad", "darts-scoreboard", "chess-clock", "countdown-timer", "tally-counter"] },
  { label: "Seasonal", slugs: ["christmas-quiz", "christmas-treasure", "great-elf-game", "new-year-maths-quiz"] },
];
// The daily line-up for the /daily/ page (keep in sync with DAILIES in js/dailies.js).
// The first five are today's puzzles (the main games, in play order).
const DAILY_PAGE = [
  ["deep-dive", "deep-dive"],
  ["shoal", "maths-hivemind"],
  ["angle", "daily-angle"],
  ["percentile", "maths-1-percent-quiz"],
  ["connections", "maths-connections"],
  ["maths-grid", "maths-grid"],
  ["axiom-daily", "maths-daily-quiz"],
  ["pips", "maths-pips"],
  ["locker", "mystery-number"],
  ["emoji-algebra", "emoji-algebra"],
];
const DAILY_TOOLS = new Set(DAILY_PAGE.map((d) => d[1]));
// Lobster Pots' picture and button: the home page, /daily/ and under every daily.
const lpBanner = (from, line, attrs = "") => `<a class="hub-dive lp-banner" href="/lobster-pots/play/"${attrs} data-dl-to="lobster-pots" data-dl-from="${from}" data-dl-where="banner">
    <img class="hub-dive-bg" src="/assets/art/village.webp?v=1" width="1320" height="600" alt="" loading="lazy" />
    <span class="hub-dive-txt"><img class="lp-logo" src="/assets/art/lp-logo.webp?v=1" width="560" height="262" alt="Lobster Pots" loading="lazy" /><span class="hub-dive-ttl">${line}</span><span class="btn primary hub-dive-go">Go fishing →</span></span>
  </a>`;
const HUB_BLURB = {
  "maths-1-percent-quiz": "Eleven questions, each harder than the last.",
  "daily-angle": "How good is your eye for angles?",
  "maths-hivemind": "Say what most people would say.",
  "maths-daily-quiz": "A crossword made of sums.",
  "maths-grid": "Every number fits its row and column.",
  "deep-dive": "Think of an answer nobody else will.",
  "ks3-maths-krillion": "Years 7–9. Rarer answers dive deeper.",
  "gcse-maths-krillion": "GCSE prompts. Rarer answers dive deeper.",
  "a-level-maths-krillion": "A-level prompts. Rarer answers dive deeper.",
  "new-year-maths-quiz": "Seven prompts about the number 2027.",
  "lobster-pots": "Outfish four rivals in ten days.",
  "maths-connections": "Sort 16 tiles into 4 hidden groups.",
  "maths-pips": "Place the dominoes so every rule holds.",
  "chess": "Play a friend or the computer.",
  "chess-puzzle": "A real tactic every day.",
  "mystery-number": "Open the safe in six goes.",
  "numberwang": "A daft, fast maths game show.",
  "maths-pirates": "Grab the gold before a rival steals it.",
  "quiz-dash": "Run, jump and answer.",
  "axiom": "Build sums to claim the board. 2–4 players.",
  "bt-dojo": "A head-to-head quiz duel on the board.",
  "reveal-cards": "Questions on the board, answers when ready.",
  "codebreaker": "Solve the maths, crack the message.",
  "class-quiz": "A team quiz on the board.",
  "pairs": "Match questions to their answers.",
  "bingo": "Bingo cards on any topic.",
  "grid-claim": "Answer to claim the grid.",
  "lexicon": "A five-letter word every day.",
  "emoji-algebra": "Work out what each picture is worth.",
  "hangman": "Your own words or ready-made topics.",
  "countdown": "Letters, numbers and the conundrum.",
  "noughts-and-crosses": "Two players or the computer.",
  "wheel-of-names": "Spin to pick a name.",
  "random-team-generator": "Fair, random teams in seconds.",
  "first-player-picker": "Settle who goes first.",
  "slot-machine": "Pick a name on the reels.",
  "dice-roller": "Roll one die or many.",
  "random-number-generator": "Any range, with or without repeats.",
  "tournament-bracket": "Build a knockout and find the winner.",
  "scorepad": "Keep score for any game.",
  "darts-scoreboard": "501 and 301, with checkout hints.",
  "chess-clock": "A two-player clock for any game.",
  "countdown-timer": "A big, clear classroom timer.",
  "tally-counter": "Tap to count anything.",
  "christmas-quiz": "A ready-to-host Christmas quiz.",
  "christmas-treasure": "A festive treasure hunt.",
  "great-elf-game": "Run an elf Christmas-tree business.",
};
function hubPage() {
  const bySlug = Object.fromEntries(TOOLS.map((t) => [t.slug, t]));
  const hubCard = (slug) => {
    const t = bySlug[slug];
    if (!t || t.hidden) return "";
    const title = plainName(slug);
    const desc = HUB_BLURB[slug] || t.hubDesc || (t.intro.split(". ")[0] + ".");
    const shot = shotImg(slug);
    const dailyId = (DAILY_PAGE.find((d) => d[1] === slug) || [])[0];
    return `        <a class="hub-card${shot ? " has-shot" : ""}" href="/${t.slug}/"${dailyId ? ` data-daily-id="${dailyId}"` : ""}>
          ${shot}<span class="hub-card-body"><span class="hub-card-title">${title}</span>
          <span class="hub-card-desc">${desc}</span></span>
        </a>`;
  };
  // The big game gets its own picture; it isn't in the list of maths games as well.
  const FISHING = lpBanner("home", "Outfish your rivals, then build up your village");
  // The quizzes lead with the two made for a whole class.
  const TEACH = `          <a class="hub-card hr-feature starter-feature" href="/reveal-cards/?starter=1">
            <span class="hr-badge starter-badge">Starter</span>
            <span class="hub-card-title">Lesson starter</span>
            <span class="hub-card-desc">Questions on one board, answers revealed together.</span>
          </a>
          <a class="hub-card hr-feature cl-feature" href="/class-live/">
            <span class="hr-badge cl-badge">Live</span>
            <span class="hub-card-title">SpinDecks Live</span>
            <span class="hub-card-desc">Your class joins on their own phones with a PIN.</span>
          </a>
`;
  // The picture at the top is Deep Dive, so the cards are the other four. Then the
  // big game, and everything else in the same three lists as the menus.
  const cards = `      <section class="hub-cat hub-daily">
        <h2 class="hub-cat-ttl">Then try <a class="hub-cat-link not-new" href="/daily/#dailyComboBoard">🏆 Leaderboard →</a></h2>
        <p class="hub-daily-prog" data-daily-progress></p>
        <div class="hub-grid">
${DAILY_PAGE.slice(1, 5).map((d) => hubCard(d[1])).join("\n")}
        </div>
        <p class="related-all"><a href="/daily/">All ten daily puzzles →</a></p>
      </section>
      ${FISHING}
${TAB_GROUPS.filter((g) => g.hint).map((g) => `      <details class="hub-cat hub-fold">
        <summary><h2 class="hub-cat-ttl">${g.label}</h2><span class="hub-fold-hint">${g.hint}</span></summary>
        <div class="hub-grid">
${g.label === "Quizzes" ? TEACH : ""}${g.slugs.filter((s) => typeof s === "string").map(hubCard).filter(Boolean).join("\n")}
        </div>
      </details>`).join("\n")}`;
  const ld = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "SpinDecks",
    url: SITE.origin + "/",
    description: HUB.description,
  };
  const h = head({ title: HUB.title, description: HUB.description, canonicalPath: "/", jsonld: [ld] });
  return `<!doctype html>
<html lang="en">
<head>
${h}
</head>
<body class="page-static">
${simpleHeader()}
<main class="static-main hub-main">
  <h1>${HUB.h1}</h1>
  <p class="lede">${HUB.intro}</p>
  <a class="hub-dive" href="/deep-dive/" data-hub-dive>
    <img class="hub-dive-bg" src="/assets/art/dive.webp?v=1" width="1320" height="600" alt="" fetchpriority="high" />
    <span class="hub-dive-sub" aria-hidden="true"><img src="/assets/art/sub.webp?v=1" width="520" height="400" alt="" /><span class="hub-dive-pal" data-hub-pal></span></span>
    <span class="hub-dive-txt"><span class="hub-dive-kick" data-hub-kick>Today's Deep Dive</span><span class="hub-dive-ttl" data-hub-ttl>Think of an answer nobody else will</span><span class="btn primary hub-dive-go" data-hub-go>Play free →</span></span>
  </a>
  <div class="hub-cats">
${cards}
      <section class="hub-cat hub-premium" data-premium-section hidden>
        <h2 class="hub-cat-ttl">Premium games</h2>
        <div class="hub-premium-grid">
          <a id="hrHubCard" class="hub-card hr-feature" href="/the-meridian/" data-premium-card hidden>
            <span class="hr-badge">Premium</span>
            <span class="hub-card-title">The Meridian — a casino story game</span>
            <span class="hub-card-desc">Nine table games, a neon town and a mystery to solve.</span>
          </a>
          <a id="hadalHubCard" class="hub-card hr-feature hd-feature" href="/hadal/" data-premium-card hidden>
            <span class="hr-badge">Premium · early access</span>
            <span class="hub-card-title">HADAL — a horror card game under the sea</span>
            <span class="hub-card-desc">Every card you play costs oxygen.</span>
          </a>
        </div>
      </section>
  </div>
</main>
${footer()}
${SITE_JS}
<script type="module" src="/js/dailyhub.js?v=${T}"></script>
${SW_REG}
</body>
</html>`;
}

// /daily/ — the Daily Puzzles home: today's line-up with done ticks, and the
// combined "Daily Champion" leaderboard (js/dailyhub.js fills both in).
function dailyPage() {
  const title = "Daily Puzzles — Free Daily Maths & Word Games | SpinDecks";
  const description = "Free daily puzzles, new every day and the same for everyone. Start with Deep Dive (maths Krillion), Shoal (maths Noillirk), Daily Angle, Percentile (maths 1% Club) and Maths Connections. Plus Maths Grid, Axiom Daily, Maths Pips, Davy's Locker (a mystery number), Emoji Algebra and a Lobster Pots bonus, and a combined Daily Champion leaderboard.";
  const ld = { "@context": "https://schema.org", "@type": "CollectionPage", name: "SpinDecks daily puzzles", url: SITE.origin + "/daily/", description };
  const h = head({ title, description, canonicalPath: "/daily/", jsonld: [ld] });
  const card = ([id, slug]) => `      <a class="hub-card dl-card has-shot" href="/${slug}/" data-daily-id="${id}">
        ${shotImg(slug)}<span class="hub-card-body"><span class="hub-card-title">${esc(plainName(slug))}</span>
        <span class="hub-card-desc">${esc(HUB_BLURB[slug])}</span></span>
      </a>`;
  const five = DAILY_PAGE.slice(0, 5).map(card).join("\n");
  const more = DAILY_PAGE.slice(5).map(card).join("\n");
  return `<!doctype html>
<html lang="en">
<head>
${h}
</head>
<body class="page-static">
${simpleHeader()}
<main class="static-main hub-main daily-main">
  <h1>Daily puzzles</h1>
  <div id="dailyResult"></div>
  <div id="dailySetCard" class="dl-setcard"></div>
  <h2 class="dl-grid-ttl dl-section-ttl">Today's puzzles</h2>
  <div class="hub-grid dl-grid dl-rows dl-five">
${five}
  </div>
  ${lpBanner("daily", "Today's Daily Catch: up to 50 bonus points", ' data-daily-id="lobster-pots"')}
  <div id="dailyComboBoard" class="dl-board-mount not-new"></div>
  <div id="dailyReminder" class="rm-mount not-new"></div>
  <p class="dl-class-mount dl-groups not-new"><a id="dailyLeague" class="btn ghost" href="/league/?new=1">Make a league with friends</a><a id="dailyClass" class="btn ghost" href="/class-leaderboard/" hidden>Class leaderboard</a></p>
  <h2 class="dl-grid-ttl dl-section-ttl">More puzzles</h2>
  <div class="hub-grid dl-grid dl-rows">
${more}
  </div>
  <section id="dailyTrophies" class="dl-trophies-mount not-new" aria-label="Trophies and pals"></section>
${fold("How it works", `  <p>New puzzles arrive at midnight UK time and they're the same for everyone. Play any three for the day: ${DAILY_PAGE.slice(0, 5).map(([, slug]) => `<a href="/${slug}/">${LABELS[slug] || TOOL_BY_SLUG[slug].nav}</a>`).join(", ")}, or any of the others.</p>
  <h2>Daily Champion points</h2>
  <p>Every daily is worth up to 100 points: 10 for playing, plus up to 90 for how close you got to the day's best. The Lobster Pots Daily Catch adds a bonus of up to 50. The week's table adds up every day's points and starts again on Monday at midnight UK time.</p>`)}
</main>
${footer()}
${SITE_JS}
<script type="module" src="/js/dailyhub.js?v=${T}"></script>
${SW_REG}
</body>
</html>`;
}

// /class-leaderboard/ — class boards for the dailies (js/classboard.js runs it):
// a teacher makes a class and gets a code, pupils join with a first name, and
// the class gets its own Today / This week boards and a Deep Dive practice board.
const CLASS_FAQ = [
  ["Do pupils need an account or an email address?", "No. Pupils type the class code and a first name or nickname, and that's it. Their scores post from their own browser, like everyone else's on the daily boards."],
  ["Do I need to sign up to make a class?", "No. Type a class name and you get a code straight away. The browser you made it on keeps the key that lets you remove names or delete the class, so make it on the computer you teach from."],
  ["What counts on the class board?", "Every daily puzzle: Deep Dive, Shoal, Daily Angle, Percentile, Maths Connections and the five more dailies. Each is worth up to 100 Champion points a day (10 for playing, plus up to 90 for how close you got to the day's best in the world). There's also a board of each pupil's deepest KS3, GCSE and A-level practice dive this week."],
  ["Who can see the class board?", "Anyone with the class code or link. Ask pupils to use a first name and initial or a nickname, never a full name, and remove any name you don't want on the board."],
  ["Can a pupil be in two classes?", "Each browser is in one class at a time. Joining a new class leaves the old one, and scores on the main boards aren't affected."],
  ["When does the board reset?", "Today's board starts again at midnight UK time and the weekly board on Monday. Last week's final table is kept under the weekly board."],
];
function classPage() {
  const title = "Class Leaderboard — Free Maths Puzzle League for Your Class | SpinDecks";
  const description = "Make a free class leaderboard in a minute. Pupils join with a code and a first name, then play the daily maths puzzles and KS3, GCSE and A-level Deep Dives for class points. No sign-up, no emails.";
  const ld = [
    { "@context": "https://schema.org", "@type": "WebPage", name: "Class leaderboard", url: SITE.origin + "/class-leaderboard/", description },
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: CLASS_FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
  ];
  const h = head({ title, description, canonicalPath: "/class-leaderboard/", jsonld: ld });
  const faq = CLASS_FAQ.map(([q, a]) => `      <details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("\n");
  return `<!doctype html>
<html lang="en">
<head>
${h}
</head>
<body class="page-static">
${simpleHeader()}
<main class="static-main hub-main class-main">
  <h1>Class leaderboard</h1>
  <p class="lede">Your class's own board for the daily puzzles. Free, no sign-up.</p>
  <div id="classApp" class="cl-app"><noscript><p>The class leaderboard needs JavaScript.</p></noscript></div>
  <section class="prose cl-about">
${fold("How it works", `    <ol>
      <li><b>Make the class.</b> Type a class name, like “8X3 maths”, and you get a 6-character code.</li>
      <li><b>Pupils join.</b> They go to spindecks.app/class-leaderboard on a phone, tablet or laptop and enter the code and a first name or nickname. Or show the code on the board.</li>
      <li><b>Play the dailies.</b> <a href="/deep-dive/">Deep Dive</a>, <a href="/maths-hivemind/">Shoal</a>, <a href="/daily-angle/">Daily Angle</a>, <a href="/maths-1-percent-quiz/">Percentile</a> and <a href="/maths-connections/">Maths Connections</a> are new every day, about fifteen minutes in all. Every daily earns Champion points.</li>
      <li><b>Check the board.</b> Today's and this week's class tables, plus each pupil's deepest <a href="/ks3-maths-krillion/">KS3</a>, <a href="/gcse-maths-krillion/">GCSE</a> and <a href="/a-level-maths-krillion/">A-level</a> practice dive this week.</li>
    </ol>
    <p>It works well as a homework habit (one daily a night) or a Monday-morning “who won the week?” starter. For a whole-class game on the board, try <a href="/deep-dive/">Deep Dive in class mode</a> or the ideas on the <a href="/teachers/">maths starters for teachers</a> page.</p>
    <h2>Questions</h2>
    <div class="tool-faq">
${faq}
    </div>`)}
  </section>
</main>
${footer()}
${SITE_JS}
<script type="module" src="/js/classboard.js?v=${T}"></script>
${SW_REG}
</body>
</html>`;
}

// /league/ — friend leagues for group chats (js/leagueboard.js runs it): make a
// league, share the link, and friends' points from the dailies land on one table.
const LEAGUE_FAQ = [
  ["Does anyone need an account?", "No. You make a league by typing a name, and friends join from the link with whatever name they like. Scores post from each person's own browser, as they do on the main daily boards."],
  ["What counts on the league table?", "All of the daily puzzles. Each one is worth up to 100 points a day, and a Lobster Pots Daily Catch adds up to 50 more. The weekly table adds up everyone's points from Monday to Sunday, and the most points on Sunday night wins. The Deep Dive depths are underneath if you only play that."],
  ["Can I be in more than one league?", "Yes. Join your family league, your friends' league and the office one, up to eight. Your points count in all of them."],
  ["Who can see a league?", "Anyone with the link or code can see the names and scores, so use first names or nicknames. The browser that made the league can remove names or delete it."],
  ["Does it work on more than one device?", "Each league place belongs to the browser you joined on. Play on the same phone or computer each day so your points count."],
  ["When do the tables reset?", "Today's table starts again at midnight UK time (when the new daily arrives), and the weekly table on Monday. Last week's winners stay under it until the next week ends."],
];
function leaguePage() {
  const title = "Friend League — A Daily Puzzle League for Your Group Chat | SpinDecks";
  const description = "Make a free league for your friends, family or office. Share the link in your group chat, everyone plays the daily puzzles, and the most points this week wins. No sign-up, no emails.";
  const ld = [
    { "@context": "https://schema.org", "@type": "WebPage", name: "Friend leagues", url: SITE.origin + "/league/", description },
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: LEAGUE_FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
  ];
  const h = head({ title, description, canonicalPath: "/league/", jsonld: ld });
  const faq = LEAGUE_FAQ.map(([q, a]) => `      <details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("\n");
  return `<!doctype html>
<html lang="en">
<head>
${h}
</head>
<body class="page-static">
${simpleHeader()}
<main class="static-main hub-main class-main league-main">
  <h1>Friend leagues</h1>
  <p class="lede">Your group chat's own <a href="/daily/">daily puzzle</a> table.</p>
  <div id="leagueApp" class="cl-app lg-app"><noscript><p>Leagues need JavaScript.</p></noscript></div>
  <section class="prose cl-about">
${fold("How it works", `    <ol>
      <li><b>Make a league.</b> Give it a name, like “The Smiths” or “Office quiz team”, and add your own name.</li>
      <li><b>Share the link.</b> Drop it in the group chat. Friends tap it, type a name and they're in.</li>
      <li><b>Play the dailies.</b> Everyone gets the same <a href="/daily/">puzzles</a> each day. Play one or all of them: each is worth up to 100 points.</li>
      <li><b>Win the week.</b> Today's table settles the day's arguments; the weekly table adds up everyone's points, and the most on Sunday night wins.</li>
    </ol>
    <p>Missed a day? The <a href="/deep-dive/?day=355">Deep Dive archive</a> has every past dive to play for fun.</p>
    <h2>Questions</h2>
    <div class="tool-faq">
${faq}
    </div>`)}
  </section>
</main>
${footer()}
${SITE_JS}
<script type="module" src="/js/leagueboard.js?v=${T}"></script>
${SW_REG}
</body>
</html>`;
}

// High Roller: a premium-only game. The page is a public teaser; the button (gate.js)
// opens the account modal or, for premium accounts, the game at /the-meridian/play/.
const HIGH_ROLLER = {
  title: "The Meridian — Casino Story Game with AI Characters | SpinDecks Premium",
  description: "A walkable casino town with nine table games, slots, darts and poker, a four-act mystery, and characters you can talk to in your own words. Included with SpinDecks Premium. Play money only.",
};
// Pictures of the premium games on their own pages: a phone screen each, 780x1400 WebP in /<game>/shots/. Bump SHOT_V when they're retaken.
const SHOT_V = 2;
const gameShots = (dir, shots) => shots.map(([k, cap], i) => `    <figure><img src="/${dir}/shots/${k}.webp?v=${SHOT_V}" alt="${cap}"${i > 1 ? ' loading="lazy"' : ""} decoding="async" width="390" height="700" /><figcaption>${cap}</figcaption></figure>`).join("\n");
function highRollerPage() {
  const h = head({ title: HIGH_ROLLER.title, description: HIGH_ROLLER.description, canonicalPath: "/the-meridian/" });
  const shots = [["title", "One debt, one casino, one very long night"], ["town", "A town to walk around, day and night"], ["table", "Real casino rules, side bets and jackpots"], ["slots", "Four slot machines with their own bonus games"], ["chat", "Ask anyone anything: every character answers in their own words"], ["floor", "Three casinos and a private salon, with a seat at every table"]];
  return `<!doctype html>
<html lang="en">
<head>
${h}
</head>
<body class="page-static">
${simpleHeader()}
<main class="static-main hr-main">
  <span class="hr-badge">SpinDecks Premium</span> <span class="age-badge">18+ · casino themes</span>
  <h1>The Meridian</h1>
  <p class="lede">Your uncle Sal left you a silver dollar and a debt to a loan shark. Find out what really happened at his last hand.</p>
  <div class="hr-cta"><div id="hrCta"></div><p id="hrNote" class="muted"></p></div>
  <div class="hr-shots">
${gameShots("the-meridian", shots)}
  </div>
  <p class="hr-chips"><span>Nine table games</span> <span>A town to walk around</span> <span>A four-act mystery</span> <span>Characters who talk back</span> <span>Slots, darts and poker</span></p>
  <p class="muted small">Play money only. Nothing can be cashed out.</p>
${fold("More about the game", `  <p>Your uncle Sal left you a silver dollar, a dented flask and a debt to a loan shark. Work your way from a dive bar to the high-limit salon, and find out what really happened at Sal's last hand.</p>
  <ul class="hr-list">
    <li><strong>Nine table games</strong> with real rules: blackjack (up to three hands), Ultimate Texas Hold'em, Mississippi Stud, Three Card Poker, Let It Ride, baccarat, craps, roulette and Casino War, with generous side bets and progressives.</li>
    <li><strong>A walkable town</strong>: casinos, a diner, a pawn shop, a motel and a steakhouse, all with something to find inside. Hunger, thirst and sleep keep the days honest.</li>
    <li><strong>The Seventeenth Card</strong>: a four-act mystery with clues, testimony, ciphers and a vault code, plus a trail of postcards from someone signing only "17".</li>
    <li><strong>Characters who talk back</strong>: chat with dealers, rivals, bartenders and suspects in your own words (and out loud, if you like). AI chat is included: up to 100 messages a day.</li>
    <li><strong>Slots, darts and a poker room</strong>, plus a career that runs from $500 to a billion.</li>
  </ul>
  <p>Play money only: there is no real-money gambling, and nothing you win can be cashed out. Your progress is saved on your device.</p>`)}
</main>
${footer()}
${SITE_JS}
<script type="module" src="/the-meridian/gate.js?v=${T}"></script>
${SW_REG}
</body>
</html>`;
}

// HADAL: a premium-only horror card game. Same pattern as High Roller: a public
// page whose button (hadal/gate.js) opens the account modal or, for premium
// accounts, the game at /hadal/play/.
const HADAL = {
  title: "HADAL — Horror Card Game Under the Sea | SpinDecks Premium",
  description: "A horror roguelike card game set in a sealed pod on the sea floor. Every card costs oxygen, and the caretaker AI across the table wants you to keep playing. Included with SpinDecks Premium.",
};
function hadalPage() {
  const h = head({ title: HADAL.title, description: HADAL.description, canonicalPath: "/hadal/" });
  const shots = [["table", "MOTHER, across the table"], ["battle", "Every card you play costs the cabin's air"], ["chart", "Choose your way down, one fight at a time"], ["cabin", "Get up and look around. Something in here is hidden"]];
  return `<!doctype html>
<html lang="en">
<head>
${h}
</head>
<body class="page-static">
${simpleHeader()}
<main class="static-main hr-main">
  <span class="hr-badge">SpinDecks Premium · early access</span> <span class="age-badge">13+ · horror</span>
  <h1>HADAL</h1>
  <p class="lede">Nine hundred metres down, the caretaker wants to play cards. Every card costs the cabin's air.</p>
  <div class="hr-cta"><div id="hdCta"></div><p id="hdNote" class="muted"></p></div>
  <div class="hr-shots" style="--cols:4">
${gameShots("hadal", shots)}
  </div>
  <p class="hr-chips"><span>A card game with no spare air</span> <span>A caretaker who remembers</span> <span>Sonar in the dark</span> <span>Five acts</span></p>
  <p class="muted small">Early access. Headphones recommended.</p>
${fold("More about the game", `  <p>Forty years ago the sky turned, and everyone went down. You wake in Pod 7-Hadal, nine hundred metres below the surface. The caretaker, MOTHER, says the city is in lockdown and that a card game will keep you calm. Every card you play costs the cabin's air.</p>
  <ul class="hr-list">
    <li><strong>A card game with no spare air</strong>: spend Breath to play creatures from the deep, or hold your breath for more and watch the cabin go dark around you.</li>
    <li><strong>MOTHER</strong>, a caretaker AI who is unfailingly polite, remembers how you lost, and talks to you out loud.</li>
    <li><strong>Sonar and the Deep</strong>: MOTHER's next creatures rise from below, and you only see them if you ping.</li>
    <li><strong>Creeping dread</strong>: procedural sound, a porthole you shouldn't look through, and a cabin that is hiding things.</li>
  </ul>
  <p>Early access: all five acts, their bosses, the cabin's puzzles and what lies behind the hatch are playable now. Headphones recommended.</p>`)}
</main>
${footer()}
${SITE_JS}
<script type="module" src="/hadal/gate.js?v=${T}"></script>
${SW_REG}
</body>
</html>`;
}

function staticPage({ slug, title, description, h1, jsonld = [] }, bodyHtml, canonical = "/" + slug + "/") {
  const h = head({ title, description, canonicalPath: canonical, jsonld });
  return `<!doctype html>
<html lang="en">
<head>
${h}
</head>
<body class="page-static">
${simpleHeader()}
<main class="static-main prose">
  <h1>${h1}</h1>
${bodyHtml}
</main>
${footer()}
${SITE_JS}
${SW_REG}
</body>
</html>`;
}

/* ---------- legal / info copy ---------- */

const PRIVACY_BODY = `  <p>SpinDecks is designed to collect as little about you as possible. You don't need an account. Without one, your wheels, lists, scores and settings are stored only in your own browser (in <code>localStorage</code>), and we cannot see them. The only things that reach anyone else are described below.</p>
  <h2>Counting visits (Google Analytics)</h2>
  <p>On your first visit we ask whether we can count your visit. <strong>Only if you tap Allow</strong> do we load Google Analytics 4, which tells us how many people visit and which pages and games they use: the pages you view, roughly where you are (country and city), your device and browser type, and how you arrived (for example from a search or a link someone shared). It also counts simple game events, such as starting, finishing or sharing a daily puzzle, with no answers, names or scores attached. It sets two first-party cookies (<code>_ga</code> and <code>_ga_M654FHMPRG</code>) that last up to two years. Google Analytics 4 doesn't log or store IP addresses, and we've turned off Google signals and ad personalisation, so nothing is used for advertising. If you tap No thanks, Google Analytics isn't loaded at all. We may share overall visit figures (never anything that identifies you) with partners such as Mediavine. Google's own explanation is at <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener">How Google uses information from sites that use its services</a>.</p>
  <p><span id="consentStatus" class="muted"></span> <button type="button" class="btn" id="consentReset">Change my choice</button></p>
  <h2>Daily reminders</h2>
  <p>If you turn on a daily reminder and choose <strong>notifications</strong>, your browser gives us a push address (a long web address at your browser's push service, run by Google, Mozilla, Apple or Microsoft) and two encryption keys. We store those with the hour you picked, your time zone and your device's random ID, so we can send one reminder a day at that time (plus any nudges from friends in your league), and skip it on days this device has already played. If this device posted a Deep Dive score the day before, the reminder can say where it finished. The message is encrypted so only your browser can read it. Tap <em>Turn off</em> where you set it up, or block notifications for SpinDecks in your browser, and the subscription is deleted (we also delete it when the push service tells us it no longer exists). If you choose <strong>Add to my calendar</strong> instead, a calendar file is downloaded to your device and we store nothing.</p>
  <h2>If you sign in</h2>
  <p>Signing in is optional and free. We store your <strong>email address</strong>, only to send you a sign-in code and to know the account is yours. So your scores can follow you from device to device, we also store one record with it: your daily puzzle results, best scores, streaks and badges, your most recent accepted Deep Dive and Shoal answers, the pals you've unlocked, your nickname, the friend leagues and classes you're in (with the keys that let you manage them), your Lobster Pots progress (coins, village, medals, looks and any half-played season), and the random player ID the public boards use. That means that, for signed-in players only, we could tell which board entries belong to which email address. We don't use it for that, we never show your email address to anyone, and nobody else can read your record. If you have Premium, your wheels, quiz sets, settings and branding are saved too, and payments are handled by Stripe, so we never see your card. It's all stored with Supabase (in London, UK). Signing out leaves your scores on that device. To delete your account and everything saved with it, email <a href="mailto:hello@spindecks.app">hello@spindecks.app</a> from that address.</p>
  <h2>Save and share buttons (Grow)</h2>
  <p>The heart and share buttons in the corner of the home page and the text pages come from Grow, run by Mediavine. Grow loads on every page. It checks roughly where you are to apply the right privacy rules, and it records basic visit and button use. If you use it to save pages, you can create a Grow account; that account and the data Grow collects are covered by <a href="https://www.mediavine.com/legal-and-privacy-center/" target="_blank" rel="noopener">Mediavine's privacy policy</a>, not this one.</p>
  <h2>The one thing we do collect</h2>
  <p>If you choose to join the <strong>Pro waitlist</strong>, you give us your email address. That address is sent to a third-party form provider (Formspree) purely so we can email you when the Pro tier launches. We do not sell it, share it, or use it for anything else, and you can ask us to delete it at any time.</p>
  <h2>The Meridian (premium game)</h2>
  <p>The Meridian saves your game in your own browser. Its AI chat only works for signed-in premium accounts: when you type to a character, your message, the recent conversation and some game context (including anything you chose to enter in the game's “Your file”) are sent through our server to Anthropic, whose Claude model writes the reply. We keep a count of how many chats you've sent each day so we can apply the daily limit, but we don't store what you said. Optional “natural voices” send the characters' lines to OpenAI using a key you provide yourself.</p>
  <h2>Lobster Pots (free game)</h2>
  <p>Lobster Pots saves your progress, streaks and achievements in your own browser, and with your account if you sign in (see above). If you play the <strong>Daily Catch</strong>, your result is posted to a worldwide leaderboard so you can compare it with other players: the nickname you choose, your score, your finishing place, whether you were locked up, the date, and two random IDs kept in your browser: one made by the game, and the one your other SpinDecks daily puzzles use. The first stops the same browser posting twice in a day and lets you change your name on your own recent scores; a scrambled version of it adds up your monthly league points. The second adds your Lobster Pots bonus to your daily puzzle total. Neither is linked to your real name or email unless you sign in (see above). The game and the rest of SpinDecks share one nickname, so changing it in one place changes it in the other. The leaderboard is stored with Supabase (in London, UK) and anyone can see the nicknames and scores on it. Don't use your real name as a nickname if you'd rather not. To have an entry removed, email us with the nickname and date. Each visit to the game also notes, against that same SpinDecks ID, how far it got (whether the game loaded, which day of the trip, whether you went ashore) and how long it lasted, so we can see where people get stuck and fix it.</p>
  <h2>Daily puzzles and Deep Dive</h2>
  <p>The daily puzzles post your result to a public leaderboard: the nickname shown (one is made up for you, and you can change it), your score, the date and a random ID created in your browser so the same browser can't post twice in a day. In <strong>Deep Dive</strong> and <strong>Shoal</strong>, each answer the game accepts is also saved without your nickname: the prompt, your answer, its score, the date and that random ID. We use these only to show everyone what other players said and to work out how rare or common each answer is, and only totals are ever shown. When you type an answer the game's own lists don't recognise, just the prompt and your answer are sent through our server to Anthropic, whose Claude model checks whether it's correct (and may search the web for a title it doesn't know); the verdict is kept so the same answer isn't checked twice. All of this is stored with Supabase (in London, UK). Deep Dive and Shoal also note, against the same random ID, how each prompt went (answered, wrong, passed or out of time) and where a game stopped, so we can spot prompts that are too hard or too slow and fix them.</p>
  <p>In a Deep Dive <strong>live room</strong>, the name you type, your answers and a random key kept in your browser are stored so the people in the room can play together. Only people in that room can see them, and they're deleted within a day, so a first name or nickname is all you need. If the room plays today's dive, your depth goes on the daily leaderboard, just as it does when you play alone.</p>
  <h2>Friend leagues</h2>
  <p>If you make or join a <strong>friend league</strong>, we store the league name and, for each member, the name they joined with, the same random browser ID the daily boards use, and a scrambled (hashed) copy of a random key kept in their browser, so only that browser can rename itself or leave. Anyone with the league link or code can see its names and scores, so please use first names or nicknames. Once you've done the day's Deep Dive you can nudge friends in your league who haven't: we store who nudged whom, the day and your depth for about a week, show it to that friend, and send them a notification if they've turned those on. The browser that made the league keeps a key that lets it remove names or delete the league, which deletes its members too.</p>
  <h2>Rivals</h2>
  <p>When you send a friend your Deep Dive result as a challenge, the link carries the name you play under, your depth and a random tag. If your friend dives from that link, we pair the two of you, and you each see the other's name, today's depth and how many days each of you has won. To do that we store your name, the same random browser ID the daily boards use, the tag, a scrambled (hashed) copy of a random key kept in your browser, and who your rivals are. You can remove a rival at any time under More on the Deep Dive start screen, and that ends it for both of you.</p>
  <h2>Class leaderboards</h2>
  <p>If you make or join a <strong>class leaderboard</strong>, we store the class name and, for each member, the name they joined with, the same random browser ID the daily boards use, and a scrambled (hashed) copy of a random key kept in their browser, so only that browser can rename itself or leave. Anyone with the class code can see the class's names and scores, so please use a first name and initial or a nickname. The teacher's browser keeps a key that lets it remove names or delete the class; deleting the class deletes its list of names. Scores themselves stay on the public daily boards as described above.</p>
  <h2>Third-party links</h2>
  <p>If you tip via the “Leave a tip” button, you’re taken to Ko-fi, which has its own privacy policy. We don’t receive your payment details.</p>
  <h2>Your rights</h2>
  <p>Under UK GDPR you can ask what data we hold about you (a waitlist email if you joined, your account if you made one, and any leaderboard entries or Deep Dive and Shoal answers posted from your browser), ask us to correct or delete it, or withdraw consent. Google Analytics only gives us anonymous totals, so we can't pick out your visits, but you can stop them being counted at any time with the button above. To do any of these, email <a href="mailto:hello@spindecks.app">hello@spindecks.app</a>.</p>
  <h2>Who runs SpinDecks</h2>
  <p>SpinDecks is run by an individual (sole trader) in the UK, contactable at <a href="mailto:hello@spindecks.app">hello@spindecks.app</a>. This policy may be updated; the date below reflects the latest version.</p>
  <p class="muted">Last updated: ${new Date().toISOString().slice(0, 10)}.</p>`;

const TERMS_BODY = `  <p>SpinDecks is a free set of browser-based tools provided as-is. By using the site you agree to these simple terms.</p>
  <h2>Use of the tools</h2>
  <p>You can use SpinDecks for personal, classroom, and professional purposes free of charge. Please don’t attempt to disrupt the service or misuse it in ways that would harm others.</p>
  <h2>Your data</h2>
  <p>Your content (wheels, lists, scores, settings) is stored in your own browser. You are responsible for it — clearing your browser data, or using a different device, will not carry it across unless you export and import it yourself.</p>
  <h2>No warranty</h2>
  <p>The tools are provided “as is”, without warranties of any kind. Randomness is provided on a best-effort basis using your browser’s cryptographic random source. Don’t rely on SpinDecks for anything where an error would cause loss or harm; to the extent permitted by law, we accept no liability for such use.</p>
  <h2>Changes</h2>
  <p>We may update the tools and these terms over time. Continued use means you accept the current version.</p>
  <h2>Contact</h2>
  <p>Questions? Email <a href="mailto:hello@spindecks.app">hello@spindecks.app</a>.</p>`;

const ABOUT_BODY = `  <p class="lede">Free daily puzzles, games and classroom tools that run in your browser. No account needed.</p>
  <p>Ideas, bugs or requests: <a href="mailto:hello@spindecks.app">hello@spindecks.app</a>. If you like it, you can <a href="https://ko-fi.com/spindecks" target="_blank" rel="noopener">leave a tip</a>.</p>
  <p>Our other site is <a href="${TRIP_MATHS}" target="_blank" rel="noopener">Trip Maths</a>, an AI maths tutor for GCSE and A level.</p>
${fold("More about SpinDecks", `  <p>SpinDecks is a growing set of simple, fast, free tools for teachers, streamers and board gamers — a wheel of names, a random team maker, a darts scoreboard, a number generator, a timer, tally counters and a slot-reel picker, all in one place.</p>
  <h2>The idea</h2>
  <p>The tools people reach for every day — a name picker, a timer, a score counter — are usually cluttered or locked behind sign-ups. SpinDecks is the opposite: free, fast and no account needed. Everything runs in your browser and keeps working offline, so it’s fast, private and dependable in a classroom or on stream.</p>
  <h2>How it stays free</h2>
  <p>SpinDecks is a static site, so it costs very little to run, and every tool is free to use. Optional Premium adds extras like your wheels and quiz sets on every device and custom branding, and tips are always welcome.</p>
  <h2>Your data is yours</h2>
  <p>Your wheels, lists and settings live only in your browser unless you choose to sign in and save them. There’s one-tap export/import if you want to move them between devices, and shareable links that encode a wheel into the URL — no server involved.</p>
  <h2>Trip Maths</h2>
  <p>Practice that adapts to you, exam-style papers marked straight away, and a tutor that talks the method through. It's free to start, with a paid Premium plan.</p>`)}`;

// spindecks.app/join: short enough to say out loud. It asks for a live room's code.
function joinPage() {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Join a room | SpinDecks</title>
<meta name="robots" content="noindex" />
<script>(function () { var c = (location.search + location.hash).match(/^[?#]([a-z]{4})$/i); location.replace("/deep-dive/?room=" + (c ? c[1].toUpperCase() : "0")); })();</script>
</head>
<body><p><a href="/deep-dive/?room=0">Join a Deep Dive room</a></p></body>
</html>
`;
}

// The names people know the games by, for anyone who types one as an address:
// /shoal, /percentile/ and /Deep_Dive all find their page. (404.html is what GitHub
// Pages serves for them.) Compared as lower-case letters only.
const NICKNAMES = {
  "maths-hivemind": ["shoal", "hivemind"], "maths-1-percent-quiz": ["percentile", "percent", "onepercent"], "maths-connections": ["connections"],
  "daily-angle": ["angle", "angles"], "maths-daily-quiz": ["axiomdaily"], "maths-pips": ["pips"], "maths-grid": ["grid"], "mystery-number": ["locker", "davyslocker", "davyjones", "mysterynumbers", "numberpuzzle"], "emoji-algebra": ["emoji", "algebra"],
  "chess-puzzle": ["dailychess"], "deep-dive": ["dive", "deepdive", "krillion"], "lobster-pots": ["lobster", "lobsterpot", "lobsterpots"], daily: ["dailies", "puzzles", "today", "leaderboard", "leaderboards"],
  league: ["leagues", "friends"], "wheel-of-names": ["wheel", "spinner"],
};
const nickScript = () => {
  const map = Object.fromEntries(Object.entries(NICKNAMES).flatMap(([slug, names]) => [...names, slug.replace(/[^a-z]/g, "")].map((n) => [n, slug])));
  return `<script>(function(){var m=${JSON.stringify(map)},k=location.pathname.toLowerCase().replace(/index\.html$/,"").replace(/[^a-z]/g,"");if(Object.prototype.hasOwnProperty.call(m,k))location.replace("/"+m[k]+"/"+location.search+location.hash);})();</script>`;
};

function notFoundPage() {
  const h = head({ title: "Page not found | SpinDecks", description: "That page doesn’t exist. Head back to the SpinDecks tools.", canonicalPath: "/404" });
  return `<!doctype html>
<html lang="en">
<head>
${nickScript()}
${h}
</head>
<body class="page-static">
${simpleHeader()}
<main class="static-main prose notfound">
  <h1>Page not found</h1>
  <p>That page doesn’t exist or has moved. Try one of the tools instead:</p>
  <p><a class="btn primary" href="/">Back to all tools</a></p>
</main>
${footer()}
${SITE_JS}
${SW_REG}
</body>
</html>`;
}

/* ---------- sitemap / robots ---------- */

// Pages with a fresh daily puzzle — crawl them daily, rank them a touch higher.
const DAILY_SLUGS = new Set(["daily", "daily-angle", "maths-1-percent-quiz", "maths-daily-quiz", "maths-grid", "maths-hivemind", "deep-dive", "math-krillion", "maths-connections", "maths-pips", "mystery-number", "chess-puzzle", "lexicon", "emoji-algebra"]);
function sitemap() {
  const lastmod = new Date().toISOString().slice(0, 10);
  const urls = ["/", "/daily/", "/league/", "/class-leaderboard/", "/the-meridian/", "/hadal/", ...TOOLS.filter((t) => !t.hidden).flatMap((t) => ["/" + t.slug + "/", ...(t.extraPaths || [])]), "/" + US_DIVE.slug + "/", ...LANDING.map(([p]) => "/" + p.slug + "/"), "/about/", "/privacy/", "/terms/"];
  const body = urls
    .map((u) => {
      const slug = u.replace(/^\/|\/$/g, "");
      const daily = DAILY_SLUGS.has(slug);
      const changefreq = u === "/" ? "daily" : daily ? "daily" : "weekly";
      const priority = u === "/" ? "1.0" : daily ? "0.9" : "0.8";
      return `  <url>\n    <loc>${SITE.origin}${u}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>${changefreq}</changefreq>\n    <priority>${priority}</priority>\n  </url>`;
    })
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>`;
}

const ROBOTS = `User-agent: *\nAllow: /\nDisallow: /the-meridian/play/\nDisallow: /hadal/play/\n\nSitemap: ${SITE.origin}/sitemap.xml`;

/* ---------- run ---------- */

// Route map for the client router (single source of truth = content.mjs).
function routesJs() {
  const map = {};
  for (const t of TOOLS) map[t.view] = { slug: t.slug, title: t.title, description: t.description };
  return `// Generated by build/generate.mjs — do not edit by hand.\nexport const ROUTES = ${JSON.stringify(map, null, 2)};\n`;
}

writeDiveBank();
write("index.html", hubPage());
write("daily/index.html", dailyPage());
write("class-leaderboard/index.html", classPage());
write("league/index.html", leaguePage());
write("the-meridian/index.html", highRollerPage());
write("hadal/index.html", hadalPage());
write("js/routes.js", routesJs());
for (const t of [...TOOLS, US_DIVE]) write(`${t.slug}/index.html`, toolPage(t));
write("privacy/index.html", staticPage(PAGES.privacy, PRIVACY_BODY));
write("terms/index.html", staticPage(PAGES.terms, TERMS_BODY));
write("about/index.html", staticPage(PAGES.about, ABOUT_BODY));
for (const [page, body] of LANDING) write(`${page.slug}/index.html`, staticPage(page, body()));
write("join/index.html", joinPage());
write("404.html", notFoundPage());
write("sitemap.xml", sitemap());
write("robots.txt", ROBOTS);
write(".nojekyll", "");
// Daily calendar reminders (js/remind.js), one file per hour. Floating local
// time (no zone), so the event lands at that hour wherever the player is.
for (let h = 6; h <= 22; h++) {
  const hh = String(h).padStart(2, "0");
  const ics = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//SpinDecks//Daily reminder//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    "BEGIN:VEVENT", `UID:spindecks-daily-${hh}@spindecks.app`, "DTSTAMP:20261222T000000Z", `DTSTART:20261223T${hh}0000`, "DURATION:PT15M", "RRULE:FREQ=DAILY",
    "SUMMARY:SpinDecks: today's puzzles",
    "DESCRIPTION:See what everyone said yesterday\\, then play today's three.",
    "URL:https://spindecks.app/daily/?r=2",
    "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:SpinDecks: today's puzzles", "TRIGGER:PT0M", "END:VALARM",
    "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n") + "\r\n";
  const full = resolve(ROOT, `reminders/spindecks-daily-${hh}.ics`);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, ics);
}
console.log("\nDone. Regenerate with: node build/generate.mjs");
