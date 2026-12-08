// xquiz.js — Christmas Quiz: a host-run, multi-round quiz for the whiteboard.
// Reliable hand-written rounds (Christmas, finish-the-lyric, emoji films, puzzles,
// guess-the-celebrity, general knowledge) plus two topical rounds (pop culture, the
// year in news) that can be refreshed with AI so the quiz updates every year — this
// is the 2026 edition. Big question slides with a "reveal answer", an optional team
// scoreboard, and a printable answer key. Zero deps.
import { el, escapeHtml, shuffle } from "./quizkit.js?v=20261204l";
import { getState, save } from "./storage.js?v=20261204l";
import * as sound from "./sound.js?v=20261204l";
import { quizRound } from "./supa.js?v=20261204l";
import { SUPABASE_ENABLED } from "./supa-config.js?v=20261204l";

/* ============================ editions ============================ */
// Add a new edition each year (e.g. EDITIONS[2027]) — or just refresh the topical
// rounds with AI. A round: { id, name, icon, blurb, big?, ai?{topic}, questions[] }.
const EDITIONS = {
  2026: {
    year: 2026,
    rounds: [
      { id: "christmas", name: "Christmas Crackers", icon: "🎄", blurb: "Festive trivia to get everyone warmed up.", questions: [
        ["In A Christmas Carol, how many spirits visit Scrooge on Christmas Eve (not counting Marley's ghost)?", "Three"],
        ["Which country is usually credited with starting the tradition of the decorated Christmas tree?", "Germany"],
        ["What is the name of the Grinch's loyal dog?", "Max"],
        ["In the modern country of which is St Nicholas, the inspiration for Santa, said to have been born?", "Turkey"],
        ["What is the date of Boxing Day?", "26 December"],
        ["How many points does a snowflake almost always have?", "Six"],
        ["What is traditionally hidden inside a Christmas pudding for luck?", "A coin (a sixpence)"],
        ["Which festive plant do people traditionally kiss under?", "Mistletoe"],
        ["In the song, what did my true love give me on the fifth day of Christmas?", "Five gold rings"],
        ["What is the best-selling Christmas single of all time (a Bing Crosby classic)?", "White Christmas"],
      ] },
      { id: "lyric", name: "Finish the Lyric", icon: "🎵", blurb: "We read the line — shout the next word. Christmas songs and carols.", questions: [
        ["\"Rudolph the red-nosed reindeer had a very shiny…\"", "Nose"],
        ["\"I'm dreaming of a … Christmas\"", "White"],
        ["\"Deck the halls with boughs of …\"", "Holly"],
        ["\"Last Christmas, I gave you my …\" (Wham!)", "Heart"],
        ["\"So here it is, Merry Christmas, everybody's having …\" (Slade)", "Fun"],
        ["\"Silent night, holy night, all is calm, all is …\"", "Bright"],
        ["\"On the first day of Christmas my true love gave to me, a partridge in a …\"", "Pear tree"],
        ["\"Frosty the Snowman was a jolly happy …\"", "Soul"],
        ["\"Oh, what fun it is to ride in a one-horse open …\"", "Sleigh"],
        ["\"Feliz Navidad, I wanna wish you a Merry …\"", "Christmas"],
      ] },
      { id: "emoji", name: "Festive Emoji Films", icon: "🎬", big: true, blurb: "Name the Christmas film from the emoji.", questions: [
        ["🏠👦 (home…)", "Home Alone"],
        ["❄️👸⛄", "Frozen"],
        ["🧝🗽🍝🍬", "Elf"],
        ["🟢😠🎄", "The Grinch"],
        ["🦌🔴👃", "Rudolph the Red-Nosed Reindeer"],
        ["🚂🎅❄️", "The Polar Express"],
        ["👻🎄🎃", "The Nightmare Before Christmas"],
        ["🎅⏰👨‍👦", "The Santa Clause"],
        ["🐸🎄👻👻👻", "The Muppet Christmas Carol"],
        ["👼🔔🏦 (every time one rings…)", "It's a Wonderful Life"],
      ] },
      { id: "puzzle", name: "Christmas Puzzles", icon: "🧩", blurb: "Unscramble the festive anagrams, then a few riddles.", questions: [
        ["Anagram: EDINREER", "Reindeer"],
        ["Anagram: WON MANS", "Snowman"],
        ["Anagram: TICK GONS", "Stocking"],
        ["Anagram: SOT MELTIE", "Mistletoe"],
        ["Anagram: A CRACK RE", "Cracker"],
        ["Riddle: I have a trunk but I'm not an elephant, I'm covered in lights with a star on top. What am I?", "A Christmas tree"],
        ["Riddle: What do you call a snowman in the summer?", "A puddle"],
        ["Riddle: What kind of ball doesn't bounce but can hit you on a winter's day?", "A snowball"],
      ] },
      { id: "celeb", name: "Guess the Celebrity", icon: "⭐", blurb: "\"Who am I?\" — read the clues, name the famous face.", questions: [
        ["I'm a British naturalist and broadcaster, the voice of Planet Earth and Blue Planet.", "David Attenborough"],
        ["I'm a US pop superstar; my tours are named after eras and I re-record my albums as 'Taylor's Version'.", "Taylor Swift"],
        ["I'm a singer and businesswoman from Barbados behind the Fenty brand; my hits include 'Umbrella' and 'Diamonds'.", "Rihanna"],
        ["I'm a Portuguese footballer famous for my 'SIUUU' celebration; I've played for Manchester United and Real Madrid.", "Cristiano Ronaldo"],
        ["I voiced Woody in Toy Story and starred in Forrest Gump and Cast Away.", "Tom Hanks"],
        ["I'm a Swedish climate activist who started a school strike for the climate as a teenager.", "Greta Thunberg"],
        ["I'm a British chef known for campaigns on school dinners and for '30-Minute Meals'.", "Jamie Oliver"],
        ["I'm a billionaire who founded the Virgin group of companies — airlines, music and more.", "Richard Branson"],
      ] },
      { id: "popculture", name: "Pop Culture", icon: "📺", ai: { topic: "pop culture and entertainment" }, blurb: "Films, TV, music and games. ✨ Freshen this round so it's bang up to date.", questions: [
        ["Which 2023 blockbuster, directed by Greta Gerwig, was based on a famous doll?", "Barbie"],
        ["In which streaming hit do the Hawkins kids battle creatures from the Upside Down?", "Stranger Things"],
        ["Which boy band launched the career of Harry Styles?", "One Direction"],
        ["What app is famous for short vertical videos and viral dances?", "TikTok"],
        ["Which superhero team includes Iron Man, Thor and Captain America?", "The Avengers"],
        ["Which Korean group had global hits with 'Dynamite' and 'Butter'?", "BTS"],
        ["In video games, what is the name of Nintendo's plumber hero?", "Mario"],
        ["Which animated film features the song 'Let It Go'?", "Frozen"],
      ] },
      { id: "news", name: "The Year in News", icon: "📰", ai: { topic: "the year in news and current events" }, blurb: "Big stories and sport. ✨ Freshen this round for the latest year.", questions: [
        ["Which royal became King of the United Kingdom in 2022?", "King Charles III"],
        ["What is the name of the AI chatbot OpenAI released in late 2022?", "ChatGPT"],
        ["Which company, led by Elon Musk, is the best-known electric car maker?", "Tesla"],
        ["Which tech company owns Instagram and WhatsApp?", "Meta (Facebook)"],
        ["Which space agency landed the first humans on the Moon?", "NASA"],
        ["What sporting event is held every four years with Summer and Winter versions?", "The Olympic Games"],
        ["What currency is used across much of Europe?", "The Euro"],
        ["Which two cities in Italy are hosting the 2026 Winter Olympics?", "Milan and Cortina d'Ampezzo"],
      ] },
      { id: "general", name: "General Knowledge", icon: "🧠", blurb: "A classic round to finish — anything goes.", questions: [
        ["What is the capital city of Australia?", "Canberra"],
        ["What is the chemical symbol for gold?", "Au"],
        ["Who painted the Mona Lisa?", "Leonardo da Vinci"],
        ["What is the largest animal ever to have lived?", "The blue whale"],
        ["How many players are in a netball team?", "Seven"],
        ["What is the hardest known natural material?", "Diamond"],
        ["Which planet is known as the Red Planet?", "Mars"],
        ["How many strings does a standard violin have?", "Four"],
        ["What is the longest river in the world (by most measures)?", "The Nile"],
        ["In maths, how many degrees are there in a full turn?", "360"],
      ] },
    ],
  },
};
const LATEST = Math.max(...Object.keys(EDITIONS).map(Number));

export function initXQuiz(root) {
  const panel = root.querySelector(".xquiz-panel");
  if (!panel) return;
  let soundOn = getState().soundOn !== false;
  const fx = (fn) => { if (soundOn) try { fn(); } catch {} };
  const cfg = () => { const s = getState(); if (!s.xquiz) s.xquiz = {}; const d = s.xquiz; if (typeof d.year !== "number" || !EDITIONS[d.year]) d.year = LATEST; if (typeof d.teamNames !== "string") d.teamNames = ""; return d; };
  const toast = (m) => { try { let t = document.querySelector("#toast"); if (!t) { t = document.createElement("div"); t.id = "toast"; t.className = "toast"; t.setAttribute("role", "status"); document.body.appendChild(t); } t.textContent = m; t.hidden = false; clearTimeout(toast._t); toast._t = setTimeout(() => { t.hidden = true; }, 3200); } catch {} };

  // Working game state (a fresh deep copy of the edition so AI freshen is per-game).
  let G = null, keyHandler = null;
  const bindKeys = () => { unbindKeys(); keyHandler = (e) => {
    if (!G) return;
    if (e.key === "ArrowRight") { e.preventDefault(); next(); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); prev(); }
    else if (e.key === " " || e.key === "Enter") { e.preventDefault(); if (G.phase === "question" && !G.reveal) { G.reveal = true; renderRun(); } else next(); }
  }; document.addEventListener("keydown", keyHandler); };
  const unbindKeys = () => { if (keyHandler) { document.removeEventListener("keydown", keyHandler); keyHandler = null; } };

  /* ============================== lobby ============================== */
  function renderLobby(flash) {
    unbindKeys(); G = null; panel.innerHTML = "";
    const c = cfg(), ed = EDITIONS[c.year];
    const card = el("div", "xq-lobby");
    card.appendChild(el("p", "dojo-eyebrow", "Host it on the whiteboard"));
    card.appendChild(el("h2", "dojo-title", `Christmas Quiz ${c.year}`));
    card.appendChild(el("p", "dojo-lede", "A ready-to-run Christmas quiz in several rounds — read each question on the big screen and hit reveal for the answer. Keep score for teams if you like. Two rounds (Pop Culture and The Year in News) can be freshened with AI so the quiz is always up to date."));
    if (flash) card.appendChild(el("p", "dojo-flash", flash));

    // Edition / year (only shows a picker if more than one exists).
    const years = Object.keys(EDITIONS).map(Number).sort((a, b) => b - a);
    if (years.length > 1) {
      const yRow = el("div", "dojo-field dojo-field-inline");
      yRow.appendChild(el("label", "dojo-lbl", "Edition"));
      const ySel = el("select", "dojo-select dojo-select-sm");
      years.forEach((y) => { const o = el("option"); o.value = y; o.textContent = y; if (y === c.year) o.selected = true; ySel.appendChild(o); });
      ySel.addEventListener("change", () => { c.year = +ySel.value; save(); renderLobby(); });
      yRow.appendChild(ySel); card.appendChild(yRow);
    }

    // Rounds overview.
    const rounds = el("div", "xq-rounds");
    rounds.appendChild(el("p", "xq-rounds-ttl", `${ed.rounds.length} rounds`));
    const grid = el("div", "xq-rounds-grid");
    ed.rounds.forEach((r, i) => {
      const it = el("div", "xq-roundcard");
      it.innerHTML = `<span class="xq-rico">${r.icon}</span><span class="xq-rbody"><span class="xq-rname">Round ${i + 1} · ${escapeHtml(r.name)}${r.ai ? ' <span class="xq-aitag">✨ AI</span>' : ""}</span><span class="xq-rmeta">${r.questions.length} questions</span></span>`;
      grid.appendChild(it);
    });
    rounds.appendChild(grid);
    card.appendChild(rounds);

    // Optional teams.
    const tRow = el("div", "dojo-field");
    tRow.appendChild(el("label", "dojo-lbl", "Teams for scoring (optional — one per line)"));
    const ta = el("textarea", "dojo-input xq-teams"); ta.rows = 3; ta.spellcheck = false; ta.placeholder = "Team Tinsel\nThe Snowballs\nSanta's Helpers"; ta.value = c.teamNames;
    ta.addEventListener("input", () => { c.teamNames = ta.value; save(); });
    tRow.appendChild(ta); card.appendChild(tRow);

    const btns = el("div", "dojo-editbtns");
    const start = el("button", "btn primary dojo-begin", "▶ Start the quiz");
    start.addEventListener("click", () => startQuiz());
    const printBtn = el("button", "btn ghost", "🖨 Print answer key");
    printBtn.addEventListener("click", () => renderPrint());
    btns.append(start, printBtn); card.appendChild(btns);
    card.appendChild(el("p", "dojo-hint", "Tip: use ← → arrow keys to move between slides, and Space to reveal the answer. ✨ rounds need an internet connection to freshen."));
    panel.appendChild(card);
  }

  /* ============================== runner ============================== */
  function startQuiz() {
    const c = cfg(), ed = EDITIONS[c.year];
    const teams = (c.teamNames || "").split("\n").map((s) => s.trim()).filter(Boolean).slice(0, 10).map((name) => ({ name, score: 0 }));
    G = {
      year: c.year,
      rounds: ed.rounds.map((r) => ({ ...r, questions: r.questions.map((q) => Array.isArray(q) ? { q: q[0], a: q[1] } : { ...q }), fresh: false })),
      teams, ri: 0, qi: 0, phase: "intro", reveal: false, showBoard: teams.length > 0,
    };
    bindKeys(); renderRun(); fx(sound.beep);
  }
  const round = () => G.rounds[G.ri];

  function next() {
    if (!G) return;
    if (G.phase === "intro") { G.phase = "question"; G.qi = 0; G.reveal = false; return renderRun(); }
    // question phase
    if (!G.reveal) { G.reveal = true; return renderRun(); }
    if (G.qi < round().questions.length - 1) { G.qi++; G.reveal = false; return renderRun(); }
    // end of round
    if (G.ri < G.rounds.length - 1) { G.ri++; G.phase = "intro"; G.reveal = false; return renderRun(); }
    return renderResults();
  }
  function prev() {
    if (!G || G.phase === "intro" && G.ri === 0) return;
    if (G.phase === "question") {
      if (G.reveal) { G.reveal = false; return renderRun(); }
      if (G.qi > 0) { G.qi--; G.reveal = true; return renderRun(); }
      G.phase = "intro"; return renderRun(); // back to this round's intro
    }
    // intro → previous round's last question
    G.ri--; G.phase = "question"; G.qi = round().questions.length - 1; G.reveal = true; renderRun();
  }

  function renderRun() {
    panel.innerHTML = "";
    const wrap = el("div", "xq-run");
    const r = round();
    // top bar
    const bar = el("div", "dojo-toprow");
    bar.innerHTML = `<span class="dojo-set">Christmas Quiz ${G.year}</span>
      <span class="dojo-topbtns">
        ${G.teams.length ? '<button class="btn ghost" id="xqBoard">Scores</button>' : ""}
        <button class="btn ghost" id="xqEnd">Finish</button>
      </span>`;
    wrap.appendChild(bar);
    wrap.appendChild(el("p", "xq-progress", `Round ${G.ri + 1} of ${G.rounds.length}${G.phase === "question" ? ` · Question ${G.qi + 1} of ${r.questions.length}` : ""}`));

    // scoreboard (toggle)
    if (G.teams.length && G.showBoard) wrap.appendChild(scoreboard());

    // main slide
    const stage = el("div", "xq-stage");
    if (G.phase === "intro") {
      const card = el("div", "xq-roundintro");
      card.innerHTML = `<span class="xq-introico">${r.icon}</span>
        <p class="xq-introname">Round ${G.ri + 1}</p>
        <h3 class="xq-introttl">${escapeHtml(r.name)}</h3>
        <p class="xq-introblurb">${escapeHtml(r.blurb || "")} ${r.fresh ? '<span class="xq-freshtag">✨ freshened</span>' : ""}</p>
        <p class="xq-intrometa">${r.questions.length} questions</p>`;
      const row = el("div", "dojo-editbtns xq-introbtns");
      const go = el("button", "btn primary", "Start round ▶");
      go.addEventListener("click", next);
      row.appendChild(go);
      if (r.ai && SUPABASE_ENABLED) {
        const fresh = el("button", "btn ghost", `✨ Freshen for ${G.year}`);
        fresh.addEventListener("click", () => freshenRound(fresh));
        row.appendChild(fresh);
      }
      card.appendChild(row);
      stage.appendChild(card);
    } else {
      const q = r.questions[G.qi];
      const card = el("div", "xq-qcard" + (r.big ? " xq-big" : ""));
      card.appendChild(el("p", "xq-qnum", `${r.icon} ${escapeHtml(r.name)} — Q${G.qi + 1}`));
      card.appendChild(el("p", "xq-q", escapeHtml(q.q)));
      const ans = el("p", "xq-a", "Answer: " + escapeHtml(q.a)); ans.hidden = !G.reveal;
      card.appendChild(ans);
      stage.appendChild(card);
    }
    wrap.appendChild(stage);

    // nav
    const nav = el("div", "xq-nav");
    const back = el("button", "btn ghost", "‹ Back"); back.addEventListener("click", prev);
    back.disabled = (G.phase === "intro" && G.ri === 0);
    let fwd;
    if (G.phase === "question" && !G.reveal) { fwd = el("button", "btn primary xq-reveal", "Reveal answer"); fwd.addEventListener("click", () => { G.reveal = true; renderRun(); fx(sound.beep); }); }
    else {
      const last = G.phase === "question" && G.qi === r.questions.length - 1;
      const lastRound = last && G.ri === G.rounds.length - 1;
      const label = G.phase === "intro" ? "Start round ▶" : lastRound ? "See results ▶" : last ? "Next round ▶" : "Next ›";
      fwd = el("button", "btn primary", label); fwd.addEventListener("click", next);
    }
    nav.append(back, fwd);
    wrap.appendChild(nav);

    panel.appendChild(wrap);
    const endBtn = panel.querySelector("#xqEnd"); if (endBtn) endBtn.addEventListener("click", () => { if (confirm("End the quiz and see results?")) renderResults(); });
    const boardBtn = panel.querySelector("#xqBoard"); if (boardBtn) boardBtn.addEventListener("click", () => { G.showBoard = !G.showBoard; renderRun(); });
  }

  function scoreboard() {
    const box = el("div", "xq-board");
    G.teams.forEach((t, i) => {
      const row = el("div", "xq-brow");
      const name = el("span", "xq-bname"); name.textContent = t.name;
      const score = el("span", "xq-bscore"); score.textContent = t.score;
      const ctrls = el("span", "xq-bctrls");
      [["−1", -1], ["+1", 1], ["+2", 2], ["+5", 5]].forEach(([lbl, d]) => { const b = el("button", "btn ghost xq-bbtn", lbl); b.addEventListener("click", () => { t.score = Math.max(0, t.score + d); score.textContent = t.score; }); ctrls.appendChild(b); });
      row.append(name, score, ctrls); box.appendChild(row);
    });
    return box;
  }

  async function freshenRound(btn) {
    const r = round();
    btn.disabled = true; const old = btn.textContent; btn.textContent = "Freshening…";
    try {
      const qs = await quizRound(r.ai.topic, G.year, 8);
      if (qs && qs.length >= 5) { r.questions = qs; r.fresh = true; fx(sound.fanfare); toast(`${r.name} updated for ${G.year}.`); renderRun(); }
      else { btn.disabled = false; btn.textContent = old; toast("Couldn't freshen that round right now — using the built-in questions."); }
    } catch { btn.disabled = false; btn.textContent = old; toast("Offline — using the built-in questions."); }
  }

  /* ============================== results ============================== */
  function renderResults() {
    unbindKeys(); panel.innerHTML = "";
    const card = el("div", "xq-lobby");
    card.appendChild(el("h2", "dojo-title", "🎄 That's a wrap!"));
    if (G.teams.length) {
      const ranked = G.teams.slice().sort((a, b) => b.score - a.score), top = ranked[0].score;
      const winners = ranked.filter((t) => t.score === top).map((t) => t.name);
      card.appendChild(el("p", "dojo-res-name", top > 0 ? (winners.length > 1 ? winners.join(" & ") + " tie!" : winners[0] + " win!") : "A festive draw!"));
      const table = el("table", "dojo-lbtable");
      table.innerHTML = "<thead><tr><th>#</th><th class='l'>Team</th><th>Score</th></tr></thead>";
      const tb = el("tbody"); ranked.forEach((t, i) => tb.appendChild(el("tr", i === 0 && top > 0 ? "top" : "", `<td>${i + 1}</td><td class='l'>${escapeHtml(t.name)}</td><td class='dojo-pts'>${t.score}</td>`)));
      table.appendChild(tb); card.appendChild(table);
    } else {
      card.appendChild(el("p", "dojo-res-name", "Merry Christmas! 🎅"));
      card.appendChild(el("p", "dojo-hint", "Add teams on the start screen next time to keep score automatically."));
    }
    const row = el("div", "dojo-editbtns");
    const again = el("button", "btn primary", "New quiz"); again.addEventListener("click", () => renderLobby());
    const print = el("button", "btn ghost", "🖨 Print answer key"); print.addEventListener("click", () => renderPrint());
    row.append(again, print); card.appendChild(row);
    panel.appendChild(card); fx(sound.fanfare);
  }

  /* ============================== print (answer key) ============================== */
  function renderPrint() {
    unbindKeys(); panel.innerHTML = "";
    const c = cfg(), ed = EDITIONS[c.year];
    const bar = el("div", "dojo-editbtns xq-noprint");
    const back = el("button", "btn ghost", "← Back"); back.addEventListener("click", () => (G ? renderResults() : renderLobby()));
    const print = el("button", "btn primary", "Print this"); print.addEventListener("click", () => window.print());
    bar.append(back, print); panel.appendChild(bar);
    const sheet = el("div", "xq-print");
    sheet.appendChild(el("h1", "xq-print-ttl", `Christmas Quiz ${c.year} — Answer Key`));
    // Use the live game's (possibly freshened) rounds if a game is running, else the edition.
    const rounds = (G && G.rounds) ? G.rounds : ed.rounds;
    rounds.forEach((r, i) => {
      const sec = el("div", "xq-print-round");
      sec.appendChild(el("h2", "xq-print-rname", `Round ${i + 1} · ${escapeHtml(r.name)}`));
      const ol = el("ol", "xq-print-list");
      r.questions.forEach((raw) => {
        const q = Array.isArray(raw) ? { q: raw[0], a: raw[1] } : raw;
        const li = el("li"); li.innerHTML = `<span class="xq-pq">${escapeHtml(q.q)}</span> <span class="xq-pa">${escapeHtml(q.a)}</span>`;
        ol.appendChild(li);
      });
      sec.appendChild(ol); sheet.appendChild(sec);
    });
    panel.appendChild(sheet);
  }

  renderLobby();
}
