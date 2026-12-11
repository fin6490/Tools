// xquiz.js — Christmas Quiz: a host-run, multi-round quiz for the whiteboard.
// Reliable hand-written rounds (Christmas, finish-the-lyric, emoji films, puzzles,
// guess-the-celebrity, general knowledge) plus two topical rounds (pop culture, the
// year in news) that can be refreshed with AI so the quiz updates every year — this
// is the 2026 edition. Big question slides with a "reveal answer", an optional team
// scoreboard, and a printable answer key. Zero deps.
import { el, escapeHtml, shuffle, mathHtml } from "./quizkit.js?v=20261211p";
import { getState, save } from "./storage.js?v=20261211p";
import * as sound from "./sound.js?v=20261211p";
import { quizRound } from "./supa.js?v=20261211p";
import { SUPABASE_ENABLED } from "./supa-config.js?v=20261211p";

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
        ["Harder: What is the first name of Scrooge's late business partner, Mr Marley?", "Jacob"],
        ["Harder: Which country gives the UK a giant Christmas tree for Trafalgar Square each year, as thanks for WWII?", "Norway"],
        ["Harder: Besides gold, name one of the two gifts the wise men brought.", "Frankincense or myrrh"],
        ["Tricky: In the song, what were Frosty the Snowman's eyes made out of?", "Coal (two lumps)"],
        ["Hardest: In the Nutcracker, the Sugar Plum Fairy dances to a theme played on which bell-like keyboard instrument?", "The celesta"],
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
        ["Harder: \"And so this is Christmas, and what have you …\" (John Lennon)", "Done"],
        ["Harder: \"They're singing Deck the Halls, but it's not like Christmas at …\" (Fairytale of New York)", "All"],
        ["Tricky: \"Step into Christmas, the admission's …\" (Elton John)", "Free"],
        ["Hardest: \"Simply having a wonderful Christmas …\" (Paul McCartney)", "Time"],
      ] },
      { id: "song", name: "Guess the Song", icon: "🎧", blurb: "No music needed — name the Christmas song from the clue.", questions: [
        ["This Wham! classic is about giving your heart away on Christmas Day — only for it to be given to someone else the very next day.", "Last Christmas"],
        ["Mariah Carey's festive mega-hit insists she doesn't want a lot for Christmas — there's just one thing she needs.", "All I Want for Christmas Is You"],
        ["A glam-rock shout-along by Slade that asks if you're hanging up your stocking on the wall.", "Merry Xmas Everybody"],
        ["A 1984 Band Aid charity single that asks whether 'they' know it's Christmas time at all.", "Do They Know It's Christmas?"],
        ["A Pogues and Kirsty MacColl duet set in a New York drunk tank on Christmas Eve.", "Fairytale of New York"],
        ["Chris Rea is stuck in traffic but happily heading home for the holidays in this one.", "Driving Home for Christmas"],
        ["A rocking song in which a child spots their mother kissing a man in a red suit.", "I Saw Mommy Kissing Santa Claus"],
        ["Bing Crosby's best-selling song dreams of a snowy festive scene 'just like the ones I used to know'.", "White Christmas"],
        ["Brenda Lee invites everyone to party in a merry way around a certain decorated tree.", "Rockin' Around the Christmas Tree"],
        ["A Shakin' Stevens number hoping for a particular colour of Christmas, with snow falling all around.", "Merry Christmas Everyone"],
        ["Harder: A Wizzard glam-rock hit wishing it could be a certain festive day every single day.", "I Wish It Could Be Christmas Everyday"],
        ["Harder: A José Feliciano bilingual favourite that wishes you a Merry Christmas and a happy new year.", "Feliz Navidad"],
        ["Tricky: A Darlene Love song from the Phil Spector Christmas album, pleading 'Baby please come home'.", "Christmas (Baby Please Come Home)"],
        ["Hardest: A 1957 Bobby Helms rockabilly tune named after a jingling, dancing festive bell.", "Jingle Bell Rock"],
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
        ["Harder: 👻💰🔗🎄 (a miser visited by three ghosts)", "A Christmas Carol"],
        ["Harder: 💥🏢🎄🔫 (a Christmas party at Nakatomi Plaza)", "Die Hard"],
        ["Tricky: 🎅👊🧝 (Billy Bob Thornton plays a very bad one)", "Bad Santa"],
        ["Hardest: 🐾🎁😈🌧️ (a Christmas gift you mustn't feed after midnight)", "Gremlins"],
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
        ["Harder: Anagram: LISTEN (sparkly stuff you drape on the tree)", "Tinsel"],
        ["Harder: Anagram: SERPENT (something you unwrap)", "Present"],
        ["Tricky: Riddle: The more you take, the more you leave behind. What are they?", "Footsteps"],
        ["Hardest: Riddle: What has a neck but no head, and two arms but no hands?", "A shirt (or jumper)"],
      ] },
      { id: "logic", name: "Logic & Riddles", icon: "🧠", blurb: "Lateral-thinking riddles and brain-teasers — read them twice!", questions: [
        ["What has to be broken before you can use it?", "An egg"],
        ["What gets wetter the more it dries?", "A towel"],
        ["I'm tall when I'm young and short when I'm old. What am I?", "A candle"],
        ["What has keys but opens no locks, space but no room, and lets you enter but not go in?", "A keyboard"],
        ["What is full of holes but still holds water?", "A sponge"],
        ["A farmer has 17 sheep and all but 9 run away. How many are left?", "Nine"],
        ["Two fathers and two sons go fishing. Each catches a fish, yet only three fish are caught. How?", "There are only three people — grandfather, father and son"],
        ["A man looks at a photo and says, 'Brothers and sisters I have none, but this man's father is my father's son.' Who is in the photo?", "His son"],
        ["Forwards I'm heavy, but backwards I'm not. What word am I?", "Ton (reversed: not)"],
        ["What comes once in a minute, twice in a moment, but never in a thousand years?", "The letter M"],
        ["Harder: A man builds a house with all four walls facing south. A bear wanders past. What colour is it?", "White (it's a polar bear at the North Pole)"],
        ["Harder: If 5 machines take 5 minutes to make 5 toys, how long for 100 machines to make 100 toys?", "5 minutes"],
        ["Tricky: A bat and ball cost £1.10 together. The bat costs £1 more than the ball. How much is the ball?", "5p"],
        ["Hardest: Two ropes each burn in exactly 1 hour, but unevenly. How do you measure 45 minutes?", "Light both ends of one and one end of the other; when the first burns out (30 min) light the second's other end — it finishes 15 min later."],
      ] },
      { id: "celeb", name: "Guess the Celebrity", icon: "⭐", blurb: "\"Who am I?\" — read the clues, name the famous face. Add your own photos to play it with pictures.", questions: [
        ["I'm a British naturalist and broadcaster, the voice of Planet Earth and Blue Planet.", "David Attenborough"],
        ["I'm a US pop superstar; my tours are named after eras and I re-record my albums as 'Taylor's Version'.", "Taylor Swift"],
        ["I'm a singer and businesswoman from Barbados behind the Fenty brand; my hits include 'Umbrella' and 'Diamonds'.", "Rihanna"],
        ["I'm a Portuguese footballer famous for my 'SIUUU' celebration; I've played for Manchester United and Real Madrid.", "Cristiano Ronaldo"],
        ["I voiced Woody in Toy Story and starred in Forrest Gump and Cast Away.", "Tom Hanks"],
        ["I'm a Swedish climate activist who started a school strike for the climate as a teenager.", "Greta Thunberg"],
        ["I'm a British chef known for campaigns on school dinners and for '30-Minute Meals'.", "Jamie Oliver"],
        ["I'm a billionaire who founded the Virgin group of companies — airlines, music and more.", "Richard Branson"],
        ["Harder: I'm a theoretical physicist who wrote 'A Brief History of Time' and spoke through a voice synthesiser.", "Stephen Hawking"],
        ["Harder: I'm an American tennis champion with 23 Grand Slam singles titles.", "Serena Williams"],
        ["Tricky: I'm a Mexican painter known for bold self-portraits and flowers in my hair.", "Frida Kahlo"],
        ["Hardest: I was the first person to win Nobel Prizes in two different sciences, for work on radioactivity.", "Marie Curie"],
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
        ["Harder: Which 2023 film about the 'father of the atomic bomb' won the Best Picture Oscar?", "Oppenheimer"],
        ["Harder: In Harry Potter, what is the name of Harry's pet snowy owl?", "Hedwig"],
        ["Tricky: Which Netflix series features a deadly Korean competition played for a huge cash prize?", "Squid Game"],
        ["Hardest: Who was the lead singer of Queen, who wrote 'Bohemian Rhapsody'?", "Freddie Mercury"],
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
        ["Harder: What does the abbreviation 'NATO' stand for?", "North Atlantic Treaty Organisation"],
        ["Harder: Which gas, released by burning fossil fuels, is the main driver of climate change?", "Carbon dioxide"],
        ["Tricky: Which country hosted the 2024 Summer Olympic Games?", "France (Paris)"],
        ["Hardest: Which 2015 international agreement commits countries to limit global warming to well below 2°C?", "The Paris Agreement"],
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
        ["Harder: What is the smallest prime number?", "2"],
        ["Harder: Which country has the largest population in the world?", "India"],
        ["Tricky: What is the capital city of Canada?", "Ottawa"],
        ["Hardest: Which is the only metal that is liquid at room temperature?", "Mercury"],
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
  const cfg = () => { const s = getState(); if (!s.xquiz) s.xquiz = {}; const d = s.xquiz; if (typeof d.year !== "number" || !EDITIONS[d.year]) d.year = LATEST; if (typeof d.teamNames !== "string") d.teamNames = ""; if (!Array.isArray(d.celebPics)) d.celebPics = []; return d; };
  const toast = (m) => { try { let t = document.querySelector("#toast"); if (!t) { t = document.createElement("div"); t.id = "toast"; t.className = "toast"; t.setAttribute("role", "status"); document.body.appendChild(t); } t.textContent = m; t.hidden = false; clearTimeout(toast._t); toast._t = setTimeout(() => { t.hidden = true; }, 3200); } catch {} };

  // "Guess the Celebrity" photos are the teacher's own uploads (we can't ship famous
  // faces for copyright). We disguise each with a Santa hat + sunglasses over the top
  // of the picture; reveal shows the full photo. This overlay markup floats on top.
  const DISGUISE = `
    <div class="xq-disguise" aria-hidden="true">
      <svg class="xq-dhat" viewBox="0 0 120 60"><path d="M6 54c14-10 40-16 54-16s34 3 48 12c4 2 2 8-3 8H9c-5 0-7-2-3-4Z" fill="#d62839"/><path d="M8 50C16 24 40 10 62 10c16 0 30 8 40 22 3 4-1 9-6 7C84 30 72 24 60 24 44 24 26 34 16 54c-2 4-10 2-8-4Z" fill="#e23b4a"/><circle cx="104" cy="18" r="11" fill="#fff"/><path d="M4 50h110v9c0 3-2 5-5 5H9c-3 0-5-2-5-5Z" fill="#fff"/></svg>
      <svg class="xq-dglasses" viewBox="0 0 200 60"><g fill="#15121c" stroke="#15121c"><rect x="6" y="12" width="78" height="40" rx="12"/><rect x="116" y="12" width="78" height="40" rx="12"/><path d="M84 26c8-6 24-6 32 0" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M6 24 0 20M194 24l6-4" stroke-width="7" stroke-linecap="round"/></g></svg>
    </div>`;

  // Downscale an uploaded image to a small JPEG dataURL so it fits in localStorage.
  function downscale(file, max = 640) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale)), h = Math.max(1, Math.round(img.height * scale));
        const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
        cv.getContext("2d").drawImage(img, 0, 0, w, h);
        try { resolve(cv.toDataURL("image/jpeg", 0.82)); } catch (e) { reject(e); }
      };
      img.onerror = reject;
      const fr = new FileReader(); fr.onload = () => { img.src = fr.result; }; fr.onerror = reject; fr.readAsDataURL(file);
    });
  }

  // Working game state (a fresh deep copy of the edition so AI freshen is per-game).
  let G = null, keyHandler = null;
  const bindKeys = () => { unbindKeys(); keyHandler = (e) => {
    if (!G) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || "")) return; // don't hijack typing (e.g. marking scores)
    if (e.key === "ArrowRight") { e.preventDefault(); next(); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); prev(); }
    else if (e.key === " " || e.key === "Enter") { e.preventDefault(); next(); }
  }; document.addEventListener("keydown", keyHandler); };
  const unbindKeys = () => { if (keyHandler) { document.removeEventListener("keydown", keyHandler); keyHandler = null; } };

  /* ============================== lobby ============================== */
  function renderLobby(flash) {
    unbindKeys(); G = null; panel.innerHTML = "";
    const c = cfg(), ed = EDITIONS[c.year];
    const card = el("div", "xq-lobby");
    card.appendChild(el("p", "dojo-eyebrow", "Host it on the whiteboard"));
    card.appendChild(el("h2", "dojo-title", `Christmas Quiz ${c.year}`));
    card.appendChild(el("p", "dojo-lede", "A ready-to-run Christmas quiz in several rounds — read the questions on the big screen, then all the answers come up together at the end of each round for swap-and-mark. Keep score for teams if you like. Two rounds (Pop Culture and The Year in News) can be freshened with AI so the quiz is always up to date."));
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
    const celebBtn = el("button", "btn ghost", `📷 Celebrity photos${c.celebPics.length ? ` (${c.celebPics.length})` : ""}`);
    celebBtn.addEventListener("click", () => renderCelebEditor());
    const printBtn = el("button", "btn ghost", "🖨 Print answer key");
    printBtn.addEventListener("click", () => renderPrint());
    btns.append(start, celebBtn, printBtn); card.appendChild(btns);
    card.appendChild(el("p", "dojo-hint", `Tip: use ← → arrow keys or Space to move between slides. Answers are revealed together at the end of each round. ${c.celebPics.length ? "The Guess the Celebrity round will use your " + c.celebPics.length + " photo(s)." : "Add your own photos for Guess the Celebrity, or it uses written clues."} ✨ rounds need internet to freshen.`));
    panel.appendChild(card);
  }

  /* ===================== Guess the Celebrity — photo editor ===================== */
  function renderCelebEditor() {
    unbindKeys(); G = null; panel.innerHTML = "";
    const c = cfg();
    const card = el("div", "xq-lobby");
    card.appendChild(el("p", "dojo-eyebrow", "Guess the Celebrity"));
    card.appendChild(el("h2", "dojo-title", "📷 Celebrity photos"));
    card.appendChild(el("p", "dojo-lede", "Add your own celebrity pictures and we'll disguise each one with a Santa hat and sunglasses — reveal shows the full photo. We can't include famous faces ourselves (copyright), so upload images you have the right to use. Head-and-shoulders photos work best, and they're stored only on this device."));

    const up = el("div", "dojo-field");
    const lab = el("label", "dojo-lbl", "Add photos");
    const file = el("input", "dojo-input xq-file"); file.type = "file"; file.accept = "image/*"; file.multiple = true;
    file.addEventListener("change", async () => {
      const files = [...(file.files || [])]; if (!files.length) return;
      const room = 20 - c.celebPics.length;
      if (room <= 0) { toast("That's the maximum of 20 photos."); file.value = ""; return; }
      for (const f of files.slice(0, room)) { try { const img = await downscale(f); c.celebPics.push({ img, a: "" }); } catch { /* skip */ } }
      try { save(); } catch { c.celebPics.length && c.celebPics.pop(); toast("Couldn't save — too many or too-large images. Try fewer."); }
      file.value = ""; renderCelebEditor();
    });
    up.append(lab, file); card.appendChild(up);

    if (!c.celebPics.length) card.appendChild(el("p", "dojo-hint", "No photos yet — the round will use written clues until you add some."));
    const grid = el("div", "xq-celebgrid");
    c.celebPics.forEach((p, i) => {
      const cell = el("div", "xq-celebcell");
      const thumb = el("div", "xq-celebthumb"); thumb.innerHTML = `<img src="${p.img}" alt="">${DISGUISE}`;
      const name = el("input", "dojo-input xq-celebname"); name.placeholder = "Who is it?"; name.maxLength = 40; name.value = p.a || "";
      name.addEventListener("input", () => { p.a = name.value; save(); });
      const del = el("button", "btn ghost xq-celebdel", "Remove"); del.addEventListener("click", () => { c.celebPics.splice(i, 1); save(); renderCelebEditor(); });
      cell.append(thumb, name, del); grid.appendChild(cell);
    });
    card.appendChild(grid);

    const row = el("div", "dojo-editbtns");
    const done = el("button", "btn primary", "Done"); done.addEventListener("click", () => renderLobby());
    row.appendChild(done); card.appendChild(row);
    panel.appendChild(card);
  }

  /* ============================== runner ============================== */
  function startQuiz() {
    const c = cfg(), ed = EDITIONS[c.year];
    const teams = (c.teamNames || "").split("\n").map((s) => s.trim()).filter(Boolean).slice(0, 10).map((name) => ({ name, score: 0 }));
    const pics = (c.celebPics || []).filter((p) => p && p.img);
    G = {
      year: c.year,
      rounds: ed.rounds.map((r) => {
        // Celebrity round: use the teacher's disguised photos if any were added.
        if (r.id === "celeb" && pics.length) {
          return { ...r, photo: true, blurb: "Name the celebrity behind the hat and glasses.", questions: pics.map((p) => ({ img: p.img, a: p.a || "?" })) };
        }
        return { ...r, questions: r.questions.map((q) => Array.isArray(q) ? { q: q[0], a: q[1] } : { ...q }), fresh: false };
      }),
      teams, marks: {}, ri: 0, qi: 0, phase: "intro", reveal: false, showBoard: teams.length > 0,
    };
    bindKeys(); renderRun(); fx(sound.beep);
  }
  const round = () => G.rounds[G.ri];
  // Scores are entered once per round (swap & mark), so a team's total is the sum of
  // its per-round marks — recomputed, so moving back and forth never double-counts.
  const teamTotal = (i) => Object.values(G.marks).reduce((s, m) => s + ((m && +m[i]) || 0), 0);

  const advanceRound = () => { if (G.ri < G.rounds.length - 1) { G.ri++; G.phase = "intro"; renderRun(); } else renderResults(); };
  function next() {
    if (!G) return;
    if (G.phase === "intro") { G.phase = "question"; G.qi = 0; return renderRun(); }
    if (G.phase === "mark") return advanceRound();
    // question phase — no answers shown here; walk through the questions, then
    // reveal every answer together at the end of the round for swap & mark.
    if (G.qi < round().questions.length - 1) { G.qi++; return renderRun(); }
    G.phase = "mark"; G.marks[G.ri] = G.marks[G.ri] || {}; return renderRun();
  }
  function prev() {
    if (!G || (G.phase === "intro" && G.ri === 0)) return;
    if (G.phase === "mark") { G.phase = "question"; G.qi = round().questions.length - 1; return renderRun(); }
    if (G.phase === "question") {
      if (G.qi > 0) { G.qi--; return renderRun(); }
      G.phase = "intro"; return renderRun(); // back to this round's intro
    }
    // intro of a later round → back to the previous round's answers & mark step
    G.ri--; G.phase = "mark"; G.marks[G.ri] = G.marks[G.ri] || {};
    renderRun();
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
    wrap.appendChild(el("p", "xq-progress", `Round ${G.ri + 1} of ${G.rounds.length}${G.phase === "question" ? ` · Question ${G.qi + 1} of ${r.questions.length}` : G.phase === "mark" ? " · Answers & mark" : ""}`));

    // standings (read-only toggle) — not during the mark step, which has its own inputs
    if (G.teams.length && G.showBoard && G.phase !== "mark") wrap.appendChild(scoreboard());

    // main slide
    const stage = el("div", "xq-stage");
    if (G.phase === "mark") {
      stage.appendChild(markCard());
    } else if (G.phase === "intro") {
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
      card.appendChild(el("p", "xq-qnum", `${r.icon} ${escapeHtml(r.name)} — Q${G.qi + 1} of ${r.questions.length}`));
      if (q.img) {
        // Photos stay disguised through the round; the names are read out at the
        // end on the Answers & mark slide.
        const photo = el("div", "xq-photo");
        photo.innerHTML = `<img src="${q.img}" alt="Disguised celebrity">${DISGUISE}`;
        card.appendChild(photo);
      } else {
        card.appendChild(el("p", "xq-q", mathHtml(q.q)));
      }
      stage.appendChild(card);
    }
    wrap.appendChild(stage);

    // nav
    const nav = el("div", "xq-nav");
    const back = el("button", "btn ghost", "‹ Back"); back.addEventListener("click", prev);
    back.disabled = (G.phase === "intro" && G.ri === 0);
    let fwd;
    {
      const isLastRound = G.ri === G.rounds.length - 1;
      const last = G.phase === "question" && G.qi === r.questions.length - 1;
      let label;
      if (G.phase === "intro") label = "Start round ▶";
      else if (G.phase === "mark") label = isLastRound ? "See results ▶" : "Next round ▶";
      else if (last) label = "Answers & mark ▶";
      else label = "Next ›";
      fwd = el("button", "btn primary", label); fwd.addEventListener("click", next);
    }
    nav.append(back, fwd);
    wrap.appendChild(nav);

    panel.appendChild(wrap);
    const endBtn = panel.querySelector("#xqEnd"); if (endBtn) endBtn.addEventListener("click", () => { if (confirm("End the quiz and see results?")) renderResults(); });
    const boardBtn = panel.querySelector("#xqBoard"); if (boardBtn) boardBtn.addEventListener("click", () => { G.showBoard = !G.showBoard; renderRun(); });
  }

  // Read-only running standings (totals only change at the swap & mark step).
  function scoreboard() {
    const box = el("div", "xq-board");
    const ranked = G.teams.map((t, i) => ({ t, i, tot: teamTotal(i) })).sort((a, b) => b.tot - a.tot);
    ranked.forEach(({ t, tot }) => {
      const row = el("div", "xq-brow xq-brow-ro");
      const name = el("span", "xq-bname"); name.textContent = t.name;
      const score = el("span", "xq-bscore"); score.textContent = tot;
      row.append(name, score); box.appendChild(row);
    });
    return box;
  }

  // Swap & mark: enter each team's score for THIS round once, at the round's end.
  function markCard() {
    const r = round(), m = (G.marks[G.ri] = G.marks[G.ri] || {});
    const hasTeams = G.teams.length > 0;
    const card = el("div", "xq-mark");
    card.appendChild(el("p", "xq-markico", "📝"));
    card.appendChild(el("h3", "xq-markttl", `Round ${G.ri + 1} · ${escapeHtml(r.name)} — answers`));
    card.appendChild(el("p", "xq-markblurb", hasTeams
      ? `Here are all the answers. Swap answer sheets, mark this round out of ${r.questions.length}, then type each team's round score below.`
      : `Here are all the answers for this round — read them out, then move on when you're ready.`));

    // The full answer key for the round, revealed together.
    const key = el("ol", "xq-answerkey");
    r.questions.forEach((q) => {
      const li = el("li", "xq-akrow");
      if (q.img) {
        li.innerHTML = `<span class="xq-akphoto"><img src="${q.img}" alt="Celebrity"></span><span class="xq-aka">${mathHtml(q.a)}</span>`;
      } else {
        li.innerHTML = `<span class="xq-akq">${mathHtml(q.q)}</span><span class="xq-aka">${mathHtml(q.a)}</span>`;
      }
      key.appendChild(li);
    });
    card.appendChild(key);

    if (hasTeams) {
      card.appendChild(el("p", "xq-markscorelbl", `Round score (out of ${r.questions.length})`));
      const list = el("div", "xq-markgrid");
      G.teams.forEach((t, i) => {
        const row = el("div", "xq-markrow");
        const name = el("span", "xq-bname"); name.textContent = t.name;
        const inp = el("input", "dojo-input xq-markinput"); inp.type = "number"; inp.min = "0"; inp.max = String(r.questions.length); inp.inputMode = "numeric"; inp.setAttribute("aria-label", "Round score for " + t.name);
        inp.value = m[i] != null ? m[i] : "";
        const tot = el("span", "xq-marktot"); const paint = () => { tot.textContent = "total " + teamTotal(i); };
        inp.addEventListener("input", () => { const v = Math.max(0, Math.floor(+inp.value || 0)); m[i] = v; paint(); });
        paint();
        row.append(name, inp, tot); list.appendChild(row);
      });
      card.appendChild(list);
    }
    return card;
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
      const ranked = G.teams.map((t, i) => ({ name: t.name, tot: teamTotal(i) })).sort((a, b) => b.tot - a.tot), top = ranked[0].tot;
      const winners = ranked.filter((t) => t.tot === top).map((t) => t.name);
      card.appendChild(el("p", "dojo-res-name", top > 0 ? (winners.length > 1 ? winners.join(" & ") + " tie!" : winners[0] + " win!") : "A festive draw!"));
      const table = el("table", "dojo-lbtable");
      table.innerHTML = "<thead><tr><th>#</th><th class='l'>Team</th><th>Score</th></tr></thead>";
      const tb = el("tbody"); ranked.forEach((t, i) => tb.appendChild(el("tr", i === 0 && top > 0 ? "top" : "", `<td>${i + 1}</td><td class='l'>${escapeHtml(t.name)}</td><td class='dojo-pts'>${t.tot}</td>`)));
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
        const qtext = q.q || (q.img ? "Disguised celebrity photo" : "");
        const li = el("li"); li.innerHTML = `<span class="xq-pq">${mathHtml(qtext)}</span> <span class="xq-pa">${mathHtml(q.a)}</span>`;
        ol.appendChild(li);
      });
      sec.appendChild(ol); sheet.appendChild(sec);
    });
    panel.appendChild(sheet);
  }

  renderLobby();
}
