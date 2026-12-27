// Search landing pages: evergreen content people search for, each one leading
// into a daily game. Built by generate.mjs (see the write() calls at the end).
//   /maths-quiz-questions/   1% Club-style maths questions with answers
//   /emoji-maths-puzzles/    printable fruit-picture puzzles with answers
//   /teachers/               daily maths starters + classroom tools
//   /games-like-pointless/   rarest-answer-wins games → Deep Dive
//   /family-fortunes-game-online/  most-common-answer games → Shoal
import { FRUITS, LEVELS, puzzlesFor } from "../js/emojialgebra-data.js";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const stripTags = (s) => String(s).replace(/<[^>]+>/g, "");

const faqLd = (faq) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: stripTags(a) } })),
});
// Every page keeps its reading behind one link: the text stays in the HTML, folded.
export const fold = (label, html) => `  <details class="tool-more">\n    <summary>${label}</summary>\n    <div class="tool-more-body">\n${html}\n    </div>\n  </details>`;
const chips = (links) => `  <p class="lp-chips">${links.map(([href, name]) => `<a href="${href}">${name}</a>`).join(" ")}</p>`;
const faqHtml = (faq) => `  <h2>Questions</h2>\n${faq.map(([q, a]) => `  <details class="lp-faq"><summary>${q}</summary><p>${a}</p></details>`).join("\n")}`;

// Print button + small script, shared by the two puzzle pages.
const PRINT_BTN = (label) => `<button type="button" class="btn ghost lp-print" onclick="window.print()">${label}</button>`;

/* ======================= 1% Club-style maths questions ======================= */

// Three questions per rung, our own, pitched from easy (90%) to fiendish (1%).
// [question, answer, explanation]
const RUNGS = [
  ["90%", [
    ["How many sides do three triangles have altogether?", "9", "Each triangle has 3 sides, and 3 × 3 = 9."],
    ["Which is bigger: 0.5 or 0.45?", "0.5", "0.5 is the same as 0.50, which is bigger than 0.45. More digits doesn't mean bigger."],
    ["If today is Monday, what day will it be in 3 days?", "Thursday", "Tuesday, Wednesday, Thursday."],
  ]],
  ["80%", [
    ["How many minutes are there in two and a half hours?", "150", "2 hours is 120 minutes, plus 30 for the half hour."],
    ["What comes next: 2, 4, 8, 16, …?", "32", "Each number doubles."],
    ["A pizza is cut into 8 equal slices and you eat 3. What fraction is left?", "5/8", "8 − 3 = 5 slices left out of 8."],
  ]],
  ["70%", [
    ["What is 25% of 80?", "20", "25% is a quarter, and a quarter of 80 is 20."],
    ["Which is the odd one out: 9, 16, 20, 25?", "20", "9, 16 and 25 are square numbers (3², 4², 5²). 20 isn't."],
    ["At exactly 3 o'clock, what is the angle between a clock's hands?", "90°", "The hands are a quarter of the way round from each other: a quarter of 360° is 90°."],
  ]],
  ["60%", [
    ["What is 7 × 8 − 6?", "50", "Multiply first: 7 × 8 = 56, then 56 − 6 = 50."],
    ["Sam is 4th from the front of a queue and 4th from the back. How many people are in the queue?", "7", "Three people in front, three behind, plus Sam: 3 + 3 + 1 = 7."],
    ["How many seconds are there in a quarter of an hour?", "900", "A quarter of an hour is 15 minutes, and 15 × 60 = 900."],
  ]],
  ["50%", [
    ["What is 3 + 3 × 3?", "12", "Multiplication comes before addition: 3 × 3 = 9, then 3 + 9 = 12 (not 18)."],
    ["Which is larger: 2⁵ or 5²?", "2⁵", "2⁵ = 2 × 2 × 2 × 2 × 2 = 32, and 5² = 25."],
    ["What comes next: 1, 1, 2, 3, 5, 8, …?", "13", "Each number is the sum of the two before it: 5 + 8 = 13."],
  ]],
  ["40%", [
    ["You cut a rope into 4 pieces. How many cuts did you make?", "3", "Each cut adds one piece, and you start with one: 3 cuts make 4 pieces."],
    ["What is 0.1 × 0.1?", "0.01", "A tenth of a tenth is a hundredth."],
    ["Half of a number is 4 more than a third of it. What is the number?", "24", "Half minus a third is a sixth, so a sixth of the number is 4. The number is 24 (12 is 4 more than 8)."],
  ]],
  ["30%", [
    ["A pen and a pencil cost £1.20 together. The pen costs £1 more than the pencil. How much is the pencil?", "10p", "If the pencil is 10p, the pen is £1.10, and together they make £1.20. The tempting answer, 20p, would make the total £1.40."],
    ["A shop puts a price up by 10%, then cuts the new price by 10%. Is it now cheaper, dearer or the same as at the start?", "Cheaper", "£100 goes up to £110, then 10% off £110 is £11, leaving £99. The cut is taken from a bigger number."],
    ["How many times does the digit 1 appear when you write out the numbers 1 to 20?", "12", "Once in 1 and once in 10, twice in 11, and once in each of 12 to 19 (eight more): 1 + 1 + 2 + 8 = 12."],
  ]],
  ["20%", [
    ["4 printers print 4 posters in 4 minutes. How long do 8 printers take to print 8 posters?", "4 minutes", "Each printer makes one poster in 4 minutes, so 8 printers make 8 posters in the same 4 minutes."],
    ["What is the smallest number that divides exactly by 2, 3, 4, 5 and 6?", "60", "It needs 4 (2 × 2), 3 and 5 as factors: 4 × 3 × 5 = 60. That covers 2 and 6 too."],
    ["A snail climbs 3 m up a 10 m wall each day and slips back 2 m each night. On which day does it reach the top?", "Day 8", "It gains 1 m a day, so it starts day 8 at 7 m. That day it climbs 3 m and reaches the top before it can slip back."],
  ]],
  ["10%", [
    ["How many squares of any size are there on a 3 × 3 grid?", "14", "Nine 1 × 1 squares, four 2 × 2 squares and one 3 × 3 square: 9 + 4 + 1 = 14."],
    ["What do you get if you add up every whole number from 1 to 100?", "5,050", "Pair them up: 1 + 100, 2 + 99, 3 + 98 … Each pair makes 101, and there are 50 pairs. 50 × 101 = 5,050."],
    ["A mum is 4 times as old as her son. In 20 years she'll be twice as old as him. How old is the son now?", "10", "Now: 10 and 40. In 20 years: 30 and 60, and 60 is twice 30."],
  ]],
  ["5%", [
    ["10 people meet and each shakes hands with everyone else once. How many handshakes are there?", "45", "Each of the 10 people shakes 9 hands, which counts every handshake twice: 10 × 9 ÷ 2 = 45."],
    ["What is the last digit of 7¹⁰⁰?", "1", "The last digits of 7, 7², 7³, 7⁴ … go 7, 9, 3, 1 and then repeat. 100 is a multiple of 4, so it ends in 1."],
    ["Two trains 120 km apart head towards each other, one at 40 km/h and one at 20 km/h. How long until they meet?", "2 hours", "Together they close the gap at 60 km/h, and 120 ÷ 60 = 2."],
  ]],
  ["1%", [
    ["What comes next: 1, 11, 21, 1211, 111221, …?", "312211", "Each term describes the one before it, read aloud: 111221 is “three 1s, two 2s, one 1”, which gives 312211."],
    ["How many zeros are on the end of 25! (25 × 24 × 23 × … × 1)?", "6", "Each zero needs a 5 (there are plenty of 2s). The multiples of 5 up to 25 give five 5s, and 25 = 5 × 5 gives one extra: 6."],
    ["A two-digit number's digits add up to 7. Reverse the digits and the number goes up by 27. What is the number?", "25", "Swapping digits changes a number by 9 × the gap between the digits, so the digits differ by 3 and add to 7: 2 and 5. 52 − 25 = 27."],
  ]],
];

const QUIZ_FAQ = [
  ["What is a 1% Club-style question?", "It's a question in the style of the TV quiz The 1% Club: you're told roughly what percentage of people get it right, from the 90% question everyone should get down to the 1% question. They test logic and spotting the trick more than hard sums."],
  ["Are these the questions from the show?", "No. Every question here is our own, written for this page. The percentages are our estimate of how hard each one is."],
  ["Is there a new set every day?", "Yes: <a href=\"/maths-1-percent-quiz/\">Percentile</a> is a free daily ladder of eleven new maths questions, the same for everyone, and it shows what percentage of today's players got each one right."],
  ["Can I use these in class or at a quiz night?", "Yes, they're free to use. The print button gives you the questions with an answer sheet on a separate page."],
];

export const QUIZ_PAGE = {
  slug: "maths-quiz-questions",
  title: "1% Club Style Maths Questions with Answers (Free) | SpinDecks",
  description: "33 free maths questions in the style of The 1% Club, from the 90% question to the 1% question, with answers and quick explanations. Printable, plus a new ladder every day.",
  h1: "1% Club-style maths questions with answers",
  jsonld: [faqLd(QUIZ_FAQ)],
};

export function quizBody() {
  let n = 0;
  const sections = RUNGS.map(([pct, qs]) => {
    const items = qs.map(([q, a, why]) => {
      n++;
      return `    <li class="lp-qi"><p class="lp-q"><span class="lp-qn">${n}.</span> ${esc(q)}</p><details class="lp-ans"><summary>Show answer</summary><p><b>${esc(a)}</b> ${esc(why)}</p></details></li>`;
    }).join("\n");
    return `  <h2 class="lp-rung"><span class="lp-pct">${pct}</span> The ${pct} questions</h2>\n  <ol class="lp-qs">\n${items}\n  </ol>`;
  }).join("\n");
  let k = 0;
  const key = RUNGS.flatMap(([, qs]) => qs.map(([, a]) => `<li><span>${++k}.</span> ${esc(a)}</li>`)).join("");
  const about = `  <p>Thirty-three maths questions in the style of <b>The 1% Club</b>, climbing from the 90% question (most people get it) to the 1% question (almost nobody does). Every one comes with the answer and a one-line explanation. They're about spotting the trick, not hard sums.</p>
  <p>Want a fresh set every day? <a href="/maths-1-percent-quiz/">Percentile</a> is a free daily ladder: one wrong answer and you're out, and you see what percentage of today's players got each question right.</p>
${faqHtml(QUIZ_FAQ)}`;
  return `  <p class="lede">33 questions. Most people get the first; almost nobody gets the last.</p>
  <div class="lp-cta">
    <a class="btn primary" href="/maths-1-percent-quiz/">Play today's ladder</a>
    ${PRINT_BTN("Print with answer sheet")}
  </div>
${fold("How to play", about)}
${sections}
  <section class="lp-key" aria-label="Answer sheet"><h2>Answers</h2><ol>${key}</ol></section>
  <div class="lp-cta lp-cta-end"><a class="btn primary" href="/maths-1-percent-quiz/">Try today's 1% question</a> <a class="btn ghost" href="/daily/">All daily puzzles</a></div>
  <p class="muted lp-more">More: <a href="/emoji-maths-puzzles/">emoji maths puzzles with answers</a> · <a href="/teachers/">maths starters for teachers</a></p>`;
}

/* ======================= Emoji maths puzzles ======================= */

// Fixed seeds far outside the daily range (days count up from 1), so the page
// never gives away a daily puzzle.
const SHEET_SEEDS = [910001, 910002, 910003, 910004];

const sprite = () => `<svg class="lp-sprite" width="0" height="0" aria-hidden="true" focusable="false"><defs>${FRUITS.map((f) => `<symbol id="fr-${f.id}" viewBox="0 0 40 40">${f.svg}</symbol>`).join("")}</defs></svg>`;
const fr = (i, cls = "lp-fr") => `<svg class="${cls}" aria-hidden="true"><use href="#fr-${FRUITS[i].id}"/></svg>`;
const termText = (t) => `${t.n} ${t.n === 1 ? FRUITS[t.f].one : FRUITS[t.f].many}`;
const termHtml = (t) => `<span class="lp-term${t.n > 1 ? " lp-grp" : ""}" role="img" aria-label="${esc(termText(t))}">${fr(t.f).repeat(t.n)}</span>`;
const exprHtml = (terms, ops) => terms.map((t, i) => (i ? `<span class="lp-op">${ops[i - 1]}</span>` : "") + termHtml(t)).join("");

function puzzleHtml(p, num) {
  const lines = p.lines.map((l) => `<div class="lp-line">${exprHtml(l.terms, l.ops)}<span class="lp-op">=</span><span class="lp-rhs">${l.rhs}</span></div>`).join("");
  const fin = `<div class="lp-line lp-final">${exprHtml(p.final.terms, p.final.ops)}<span class="lp-op">=</span><span class="lp-rhs lp-qmark">?</span></div>`;
  const vals = p.fruits.map((f) => `<span class="lp-val">${fr(f, "lp-fr sm")} = ${p.v[f]}</span>`).join("");
  const working = p.final.terms.map((t, i) => (i ? ` ${p.final.ops[i - 1]} ` : "") + (t.n > 1 ? `(${t.n} × ${p.v[t.f]})` : p.v[t.f])).join("");
  return `  <article class="lp-puz">
    <p class="lp-puz-h"><span class="lp-qn">${num}.</span> ${LEVELS[p.level].name}</p>
    <div class="lp-lines">${lines}${fin}</div>
    <details class="lp-ans lp-hint"><summary>Hint</summary><p>${esc(p.hint)}</p></details>
    <details class="lp-ans"><summary>Show answer</summary><p class="lp-vals">${vals}</p><p><b>${p.answer}</b>: ${esc(working)} = ${p.answer}</p></details>
  </article>`;
}

const EMOJI_FAQ = [
  ["How do you solve emoji maths puzzles?", "Start with the line that has only one kind of fruit and work out what it's worth. Then use it in the next line, which brings in one new fruit, and so on. On the last line, remember that × comes before + and −, and count the fruit: a picture of three cherries is worth three times one cherry."],
  ["What age are these for?", "The warm-ups suit most children from about age 8 (Year 4) who know their times tables. The main and brain-buster puzzles are good for older children, teenagers and adults: they're simultaneous equations in disguise."],
  ["Can I print them?", "Yes. The print button gives a worksheet with the answers on a separate page. They're free to use at home and in class."],
  ["Is there a new puzzle every day?", "Yes: <a href=\"/emoji-algebra/\">Emoji Algebra</a> has three new picture puzzles every day, with balance scales, swaps, grids and number walls as well as sums. They're the same for everyone, with a leaderboard."],
];

export const EMOJI_PAGE = {
  slug: "emoji-maths-puzzles",
  title: "Emoji Maths Puzzles with Answers (Free & Printable) | SpinDecks",
  description: "12 free emoji maths puzzles with answers: fruit picture equations from easy warm-ups to brain-busters. Print a worksheet for class, or play three new ones every day.",
  h1: "Emoji maths puzzles with answers",
  jsonld: [faqLd(EMOJI_FAQ)],
};

export function emojiBody() {
  let n = 0;
  const sets = SHEET_SEEDS.map((seed, si) => {
    const ps = puzzlesFor(seed);
    return `  <h2>Set ${si + 1}</h2>\n  <div class="lp-puzzles">\n${ps.map((p) => puzzleHtml(p, ++n)).join("\n")}\n  </div>`;
  }).join("\n");
  let k = 0;
  const key = SHEET_SEEDS.flatMap((seed) => puzzlesFor(seed).map((p) => `<li><span>${++k}.</span> ${p.answer} <span class="lp-keyvals">(${p.fruits.map((f) => `${FRUITS[f].one} ${p.v[f]}`).join(", ")})</span></li>`)).join("");
  const about = `  <p>Twelve fruit-picture maths puzzles, each with a hint and the answer. Work out what each fruit is worth from the first three lines, then crack the last one. Each set goes from a warm-up to a brain-buster, and they're <b>simultaneous equations</b> in disguise.</p>
  <p>Two tips: <b>× comes before + and −</b>, and <b>count the fruit</b>, because a picture of three cherries is worth three times one cherry.</p>
${faqHtml(EMOJI_FAQ)}`;
  return `${sprite()}
  <p class="lede">Twelve fruit-picture puzzles, each with a hint and the answer.</p>
  <div class="lp-cta">
    <a class="btn primary" href="/emoji-algebra/">Play today's three puzzles</a>
    ${PRINT_BTN("Print worksheet + answers")}
  </div>
${fold("How to play", about)}
${sets}
  <section class="lp-key" aria-label="Answer sheet"><h2>Answers</h2><ol>${key}</ol></section>
  <div class="lp-cta lp-cta-end"><a class="btn primary" href="/emoji-algebra/">Three new puzzles every day</a> <a class="btn ghost" href="/daily/">All daily puzzles</a></div>
  <p class="muted lp-more">More: <a href="/maths-quiz-questions/">1% Club-style maths questions</a> · <a href="/teachers/">maths starters for teachers</a></p>`;
}

/* ======================= Teachers ======================= */

const WEEK = [
  ["Monday", "Emoji Algebra", "/emoji-algebra/", "Fruit-picture equations.", "Fruit-picture equations. Pupils work out each fruit on mini whiteboards, then the class cracks the last line together. Algebra without the letters."],
  ["Tuesday", "Daily Angle", "/daily-angle/", "Estimate it, draw it, compare it.", "Everyone estimates the angle on a whiteboard before you reveal it, then draw one and pick the bigger of two. Quick, visual, and it starts an argument every time."],
  ["Wednesday", "Maths Connections", "/maths-connections/", "Sort sixteen tiles into four groups.", "Sixteen tiles, four hidden groups (maths words, hidden numbers, general knowledge…). Groups debate which tiles belong together; four mistakes and you're out."],
  ["Thursday", "Percentile", "/maths-1-percent-quiz/", "Vote, then see how many got it right.", "A 1% Club-style ladder. The class votes on each answer, then you reveal what percentage of today's players got it right. One wrong answer ends the run."],
  ["Friday", "Deep Dive (class mode)", "/deep-dive/", "Agree the rarest answer. No timer.", "Seven “name one of these” prompts, mixing maths with films and general knowledge. The rarer the answer, the deeper you dive. Class mode has no timer and bigger text, so the room can agree the rarest answer."],
];

const TOOLS_FOR_CLASS = [
  ["wheel-of-names", "Wheel of names", "pick who answers next, fairly, with no repeats"],
  ["random-team-generator", "Random team generator", "split the class into groups in one click"],
  ["countdown-timer", "Countdown timer", "a big timer for starters and tasks"],
  ["class-quiz", "Class quiz", "a team quiz on the whiteboard from any question set"],
  ["grid-claim", "Grid claim", "two teams answer questions to claim tiles and connect across"],
  ["bingo", "Bingo", "whole-class bingo with printable cards"],
  ["countdown", "Countdown", "the letters, numbers and conundrum game"],
  ["codebreaker", "Codebreaker", "solve questions to crack a hidden message, on screen or printed"],
  ["maths-pirates", "Maths Pirates", "a coordinates treasure hunt with a map for every pirate"],
];

const TEACH_FAQ = [
  ["Do pupils need accounts?", "No. Nothing to sign up for or install: it all runs in the browser, on the board or on pupils' devices."],
  ["Do the daily puzzles collect pupil data?", "No names or emails are needed. When a daily puzzle is finished, the score is posted to a public leaderboard under a made-up nickname. Deep Dive's class mode doesn't post anything. See the <a href=\"/privacy/\">privacy policy</a> for the details."],
  ["Is it free?", "Yes. All the daily puzzles and classroom tools are free."],
  ["Does it work on an interactive whiteboard?", "Yes. The puzzles are designed to work on a big screen as well as a phone, and Deep Dive has a class mode with bigger text and no timer."],
];

export const TEACH_PAGE = {
  slug: "teachers",
  title: "Free Maths Starters & Classroom Games for Teachers | SpinDecks",
  description: "Free daily maths starters for the classroom: put a puzzle on the board, vote, then reveal how everyone else answered. Plus printable puzzles, a wheel of names, team maker and timer.",
  h1: "Free maths starters for the classroom",
  jsonld: [faqLd(TEACH_FAQ)],
};

export function teachBody() {
  const week = WEEK.map(([day, name, href, txt]) => `    <li class="lp-day"><p class="lp-day-h"><span class="lp-dayname">${day}</span> <a href="${href}">${name}</a></p><p>${txt}</p></li>`).join("\n");
  const days = WEEK.map(([day, name, href, , txt]) => `    <li><b>${day}, <a href="${href}">${name}</a>:</b> ${txt}</li>`).join("\n");
  const tools = TOOLS_FOR_CLASS.map(([slug, name, txt]) => `    <li><a href="/${slug}/">${name}</a>: ${txt}</li>`).join("\n");
  const about = `  <p>A new maths puzzle every day, ready to put on the board: about five minutes, free, and nothing for pupils to sign up for. Each one is the same for everyone in the world that day, so after the class answers you can show how everyone else did.</p>
  <h2>A starter for every day of the week</h2>
  <ul>
${days}
  </ul>
  <p>Fancy something different? <a href="/maths-hivemind/">Shoal</a> flips Deep Dive round (the most common answer wins), and <a href="/maths-grid/">Maths Grid</a> and <a href="/maths-pips/">Maths Pips</a> are good for a quiet ten minutes.</p>
  <h2>How to run one</h2>
  <ol>
    <li>Open today's puzzle on the board. You don't need to sign in.</li>
    <li>Give pupils 30–60 seconds to answer on mini whiteboards or in their books.</li>
    <li>Vote, or ask a few pupils to explain their thinking (the <a href="/wheel-of-names/">wheel of names</a> picks fairly).</li>
    <li>Enter the class answer and reveal it, along with how the rest of the world answered.</li>
  </ol>
  <h2>Deep Dive in class mode</h2>
  <p>Open <a href="/deep-dive/">Deep Dive</a> and tap <b>For teachers</b>, then <b>Start in class mode</b>. There's no timer and the text is bigger, so the class can debate each prompt and agree the rarest answer they can think of. Class scores aren't posted to the leaderboard. You can also <b>print today's prompts</b> for a lesson without a screen.</p>
  <p>For maths only, at the right level, use <a href="/ks3-maths-krillion/">KS3 Deep Dive</a> (Years 7 to 9), <a href="/gcse-maths-krillion/">GCSE Deep Dive</a> or <a href="/a-level-maths-krillion/">A-level Deep Dive</a>. Each deals a fresh set of seven maths prompts every time and has the same class mode.</p>
  <p>For the first lesson of the year, <a href="/new-year-maths-quiz/">New Year Dive 2027</a> is seven prompts about the new year's number: 2027 is prime, it's MMXXVII, and 2028 is a leap year with eighteen factors.</p>
  <h2>A class leaderboard for the dailies</h2>
  <p>Make a <a href="/class-leaderboard/">class leaderboard</a> in a minute: type a class name, give pupils the 6-character code, and they join with a first name or a nickname. Every daily they play then counts on your class's own board for today and this week, alongside each pupil's deepest KS3, GCSE and A-level practice dive. There's nothing for you or the pupils to sign up for, and you can remove names or delete the class whenever you like.</p>
  <h2>Thermostat: a number guessing starter</h2>
  <p>Open the <a href="/random-number-generator/?game=thermostat">Thermostat game</a> on the board. One pupil turns their back, the board shows a secret number, and the class guides them to it using only the clues the rule allows: factors and multiples, calculations that equal it, or properties like odd, prime and square. It runs against a 30, 60 or 90 second clock, and keeps a tally of rounds.</p>
  <h2>Printable puzzles</h2>
  <ul>
    <li><a href="/emoji-maths-puzzles/">Emoji maths puzzles with answers</a>: twelve fruit-picture puzzles, warm-up to brain-buster, with an answer sheet.</li>
    <li><a href="/maths-quiz-questions/">1% Club-style maths questions</a>: thirty-three questions from the 90% question to the 1% question, with answers and explanations.</li>
  </ul>
  <h2>Classroom tools</h2>
  <ul>
${tools}
  </ul>
${faqHtml(TEACH_FAQ)}`;
  return `  <p class="lede">A new puzzle for the board every day. Five minutes, free, no sign-up.</p>
  <div class="lp-cta"><a class="btn primary" href="/daily/">Today's puzzles</a> <a class="btn ghost" href="/class-leaderboard/">Make a class leaderboard</a></div>
${fold("How to use them in class", about)}
  <h2>One for every day</h2>
  <ul class="lp-week">
${week}
  </ul>
  <h2>By level</h2>
${chips([["/ks3-maths-krillion/", "KS3 Deep Dive"], ["/gcse-maths-krillion/", "GCSE Deep Dive"], ["/a-level-maths-krillion/", "A-level Deep Dive"], ["/new-year-maths-quiz/", "New Year Dive 2027"]])}
  <h2>Print</h2>
${chips([["/emoji-maths-puzzles/", "Emoji maths puzzles"], ["/maths-quiz-questions/", "1% Club-style questions"]])}
  <h2>Classroom tools</h2>
${chips([["/random-number-generator/?game=thermostat", "Thermostat"], ...TOOLS_FOR_CLASS.map(([slug, name]) => ["/" + slug + "/", name])])}`;
}

/* ======================= Games like Pointless → Deep Dive ======================= */

// Our own sample prompts (not from the daily bank, so nothing is given away):
// [prompt, answers most people give, rarer answers that dive deeper].
const RARE_SAMPLES = [
  ["Name a country whose name has exactly five letters", "Spain, Italy, China, Japan", "Nauru, Tonga, Yemen, Gabon, Benin"],
  ["Name a shape with more than four sides", "Pentagon, hexagon, octagon", "Hendecagon, icosagon, enneagon"],
  ["Name a sport played with eleven people a side", "Football, cricket", "Bandy, field hockey, American football"],
  ["Name a two-digit number that reads the same backwards", "11, 22, 99", "77, 66, 44"],
  ["Name a London Underground line", "Central, Northern, Victoria", "Waterloo & City, Bakerloo"],
  ["Name a year in the 1960s", "1966, 1969, 1960", "1963, 1967, 1961"],
];
const POINTLESS_FAQ = [
  ["Is Deep Dive the official Pointless game?", "No. Deep Dive is our own game. It isn't connected to, or endorsed by, the Pointless TV show or its makers. It just shares the idea that the rarer your right answer, the better."],
  ["How is rarity worked out?", "By what other players really answer. Every prompt starts from a list of likely answers, and once enough people have played, the crowd's own answers decide what counts as rare. An answer nobody listed is checked automatically."],
  ["Is it free? Do I need an account?", "It's free, and there's nothing to sign up for. It runs in the browser on phones, tablets, laptops and school Chromebooks."],
  ["Is there a new game every day?", "Yes. The daily dive is seven new prompts, the same for everyone, with a daily leaderboard. After that, <a href=\"/deep-dive/?endless=1\">Endless dive</a> keeps the questions coming until you've missed three."],
  ["Can I play it with a class?", "Yes. Tap <b>For teachers</b> in Deep Dive and start in class mode: no timer and bigger text, so the class can debate each prompt and agree the rarest answer together."],
  ["What's \"maths Krillion\"?", "It's what a lot of people search for to find Deep Dive. The prompts are numbers, shapes and counting in films, songs, places, sport and history, so it's general knowledge with a maths twist."],
];
export const POINTLESS_PAGE = {
  slug: "games-like-pointless",
  title: "Games Like Pointless to Play Online (Free & Daily) | SpinDecks",
  description: "Love it when the most obscure right answer wins? Deep Dive is a free daily game like Pointless: name something that fits, and the rarer your answer, the deeper you dive.",
  h1: "Games like Pointless you can play online",
  jsonld: [faqLd(POINTLESS_FAQ)],
};
export function pointlessBody() {
  const samples = RARE_SAMPLES.map(([q, common, rare], i) => `    <li class="lp-qi"><p class="lp-q"><span class="lp-qn">${i + 1}.</span> ${esc(q)}</p><details class="lp-ans"><summary>Show obvious and rare answers</summary><p><b>Most people say:</b> ${esc(common)}.<br><b>Dives deeper:</b> ${esc(rare)}.</p></details></li>`).join("\n");
  const about = `  <p>The best bit of a Pointless-style quiz is when the answer nobody else thought of wins. <b>Deep Dive</b> is a free daily game built on that idea: name something that fits the prompt, and the rarer your answer, the deeper your submarine sinks. Seven prompts a day, the same for everyone, with a leaderboard.</p>
  <h2>How Deep Dive works</h2>
  <ul>
    <li>Each prompt asks you to name something: a film with a number in its title, something there are seven of, a shape you'd see on a road sign.</li>
    <li>Any right answer counts. Common answers keep you near the surface; rare ones send you down through the twilight zone, past the wreck and into the trench.</li>
    <li>Rarity comes from what other players really said, so the scores sharpen as more people play.</li>
    <li>Rare answers in a row build a chain that multiplies your depth.</li>
    <li>After the dive, see what everyone else answered, then challenge a friend to go deeper.</li>
  </ul>
  <h2>More games in the same spirit</h2>
  <ul>
    <li><a href="/maths-hivemind/">Shoal</a> turns it round: the <i>most common</i> answer wins, so you have to think like the crowd.</li>
    <li><a href="/maths-1-percent-quiz/">Percentile</a> is a daily ladder of eleven questions from the ones most people get to the ones almost nobody does.</li>
    <li><a href="/maths-connections/">Maths Connections</a> asks you to sort sixteen tiles into four hidden groups.</li>
    <li><a href="/christmas-quiz/">The Christmas Quiz</a> is a ready-made round for the family or the classroom.</li>
  </ul>
  <h2>Playing at home or in class</h2>
  <p>Deep Dive works well on a big screen. At home, take turns or shout answers and agree on the rarest one. In class, start it in class mode (no timer, bigger text) from the <b>For teachers</b> button, or put the daily on the board as a starter. More ideas on the <a href="/teachers/">teachers' page</a>.</p>
${faqHtml(POINTLESS_FAQ)}`;
  return `  <p class="lede">The rarer your right answer, the deeper you dive. A new game every day.</p>
  <div class="lp-cta"><a class="btn primary" href="/deep-dive/">Play today's Deep Dive</a> <a class="btn ghost" href="/deep-dive/?party=1">Play together on one phone</a></div>
${fold("How to play", about)}
  <h2>Try a few: what would nobody else say?</h2>
  <ol class="lp-qs">
${samples}
  </ol>
  <div class="lp-cta"><a class="btn primary" href="/deep-dive/">Play today's seven prompts</a></div>
  <h2>More like this</h2>
${chips([["/maths-1-percent-quiz/", "Percentile"], ["/maths-hivemind/", "Shoal"], ["/maths-connections/", "Maths Connections"], ["/christmas-quiz/", "Christmas Quiz"], ["/family-fortunes-game-online/", "Family Fortunes-style game"], ["/maths-quiz-questions/", "1% Club-style questions"], ["/daily/", "All daily puzzles"]])}
  <p class="muted lp-note">Pointless is a trademark of its owners. SpinDecks isn't affiliated with or endorsed by the show.</p>`;
}

/* ======================= Family Fortunes-style → Shoal ======================= */

// Our own prompts (not from the daily bank): [prompt, likely top answers].
const CROWD_SAMPLES = [
  ["How many minutes does it take you to get ready?", "30, then 20 and 10"],
  ["Name something red", "Apple, post box, strawberry"],
  ["Name a farm animal", "Cow, pig, sheep"],
  ["Name a musical instrument", "Guitar, piano, drums"],
  ["Name a day out for the family", "Theme park, zoo, beach"],
  ["Name something you'd find in a kitchen", "Fridge, oven, kettle"],
];
const FORTUNES_FAQ = [
  ["Is Shoal the official Family Fortunes game?", "No. Shoal is our own game. It isn't connected to, or endorsed by, Family Fortunes, Family Feud or their makers. It shares the idea that you score by guessing what most people would say."],
  ["Where do the top answers come from?", "Each question starts with our own list of likely answers, sorted from the one most people would give down. Once enough people have answered it, the players' own answers take over. The top answers turn over after every question, with what each was worth."],
  ["Is it free? Do I need an account?", "It's free, with nothing to sign up for. It runs in the browser on phones, tablets, laptops and school Chromebooks."],
  ["Can we play it as a family?", "Yes. Put it on the TV or a laptop and agree each answer together, or take turns and compare scores. There's a new daily game every day, and random games whenever you want another round."],
  ["What's \"maths Noillirk\"?", "It's what some people search for to find Shoal: Deep Dive in reverse, where the most common answer wins instead of the rarest."],
];
export const FORTUNES_PAGE = {
  slug: "family-fortunes-game-online",
  title: "Family Fortunes-Style Game Online: Guess What Most People Say | SpinDecks",
  description: "A free daily game like Family Fortunes: name the answer most people would give. Seven questions, a new game every day, great on the TV with the family.",
  h1: "A Family Fortunes-style game to play online",
  jsonld: [faqLd(FORTUNES_FAQ)],
};
export function fortunesBody() {
  const samples = CROWD_SAMPLES.map(([q, top], i) => `    <li class="lp-qi"><p class="lp-q"><span class="lp-qn">${i + 1}.</span> ${esc(q)}</p><details class="lp-ans"><summary>Show likely top answers</summary><p><b>${esc(top)}</b></p></details></li>`).join("\n");
  const about = `  <p>In a Family Fortunes-style game you don't win by being clever: you win by guessing what everyone else would say. <b>Shoal</b> is a free daily game built on that idea. Seven questions, and the more common your answer, the bigger your shoal of fish grows.</p>
  <h2>How Shoal works</h2>
  <ul>
    <li>Every question is one everybody has an answer to: something you'd put on toast, how many biscuits go with a cup of tea, a superhero.</li>
    <li>The most common answer scores the most fish. Clever, unusual answers score less.</li>
    <li>After each one, the top answers turn over with what they were worth.</li>
    <li>Common answers in a row build a chain that multiplies your catch.</li>
  </ul>
  <h2>Playing as a family</h2>
  <p>Got one phone between you? <a href="/deep-dive/?party=1">Pass the phone</a> is a free party game for 2 to 6 players: everyone answers the same question in secret, and the rarest answer wins.</p>
  <p>Shoal is made for the sofa too. Put it on the TV or a laptop, read each question out and agree an answer together, or play on your own phones and compare who caught the most fish. Over Christmas and New Year the dailies get festive prompts, and there's a <a href="/christmas-quiz/">Christmas Quiz</a> for a ready-made round.</p>
  <h2>If you like the opposite</h2>
  <p><a href="/deep-dive/">Deep Dive</a> flips it: the rarest right answer wins, like the end of a Pointless-style round. Play both and see whether you think like the crowd or against it. More on that on our <a href="/games-like-pointless/">games like Pointless</a> page.</p>
${faqHtml(FORTUNES_FAQ)}`;
  return `  <p class="lede">Guess what most people would say. A new game every day.</p>
  <div class="lp-cta"><a class="btn primary" href="/maths-hivemind/">Play today's Shoal</a> <a class="btn ghost" href="/deep-dive/?party=1">Play together on one phone</a></div>
${fold("How to play", about)}
  <h2>Try a few: what would most people say?</h2>
  <ol class="lp-qs">
${samples}
  </ol>
  <div class="lp-cta"><a class="btn primary" href="/maths-hivemind/">Play today's seven questions</a></div>
  <h2>More like this</h2>
${chips([["/deep-dive/", "Deep Dive"], ["/christmas-quiz/", "Christmas Quiz"], ["/games-like-pointless/", "Games like Pointless"], ["/teachers/", "For the classroom"], ["/daily/", "All daily puzzles"]])}
  <p class="muted lp-note">Family Fortunes and Family Feud are trademarks of their owners. SpinDecks isn't affiliated with or endorsed by either show.</p>`;
}

export const LANDING = [
  [QUIZ_PAGE, quizBody],
  [EMOJI_PAGE, emojiBody],
  [TEACH_PAGE, teachBody],
  [POINTLESS_PAGE, pointlessBody],
  [FORTUNES_PAGE, fortunesBody],
];
