// content.mjs — the source of truth for every route's metadata and prose.
// The generator (generate.mjs) turns this into static HTML pages. Editing copy
// or meta here and re-running `node build/generate.mjs` regenerates the site.
// NB: no gambling/casino/betting language anywhere (school web filters classify
// by domain — a gambling category would block the whole site across schools).

export const SITE = {
  origin: "https://spindecks.app",
  name: "SpinDecks",
  contactEmail: "hello@spindecks.app",
  // Bump alongside the JS import token when shipping JS/CSS changes.
  token: "20270102a",
};

// The seven existing tools, in nav order. `view` matches app.js data-view names.
export const TOOLS = [
  {
    slug: "wheel-of-names",
    view: "wheel",
    nav: "Wheel",
    title: "Wheel of Names — Free Random Name Picker | SpinDecks",
    description:
      "Spin a free wheel of names with no sign-up. Multiple wheels, images, weighted entries, elimination mode and fair no-repeat picking. Works offline.",
    h1: "Wheel of Names — free random name picker",
    intro:
      "A fast, free wheel of names for picking a winner, a volunteer or whose turn it is. Paste your list, hit spin, and let the wheel decide — everything runs in your browser, with nothing to install and no account to create.",
    steps: [
      "Paste or type one name per line into the editor on the left.",
      "Press <kbd>Space</kbd> or the SPIN button — the wheel spins and lands on a winner.",
      "Turn on “Remove winner after each spin” for fair, no-repeat picking, or “Elimination mode” to knock names out until one is left.",
      "Save as many named wheels as you like; they’re stored in your browser and reload instantly.",
    ],
    whoFor: [
      ["Teachers", "cold-call a student, pick a group, or choose who reads next — without repeating the same names."],
      ["Streamers", "run giveaways and viewer picks live on stream, in fullscreen with a green-screen background for OBS."],
      ["Anyone", "settle “who goes first”, pick a restaurant, or draw a raffle winner in seconds."],
    ],
    faq: [
      ["Is the wheel of names free?", "Yes — completely free, with no sign-up. Optional Premium adds extras like your wheels on every device, but the wheel itself will always be free."],
      ["Can I weight some names more than others?", "Yes. Add <code>*3</code> after a name (e.g. <code>Alice*3</code>) to make it three times as likely. You can also set a custom colour with a hex code, like <code>Bob #ff5a5f</code>."],
      ["Can I stop the same name being picked twice?", "Yes. Turn on “Remove winner after each spin” and each pick is taken off the wheel, so nobody repeats until you reset."],
      ["Does my list get uploaded anywhere?", "No. Your wheels are stored only in your own browser (localStorage). Your list never leaves your device, there's no account, and it works offline after the first visit."],
      ["Can I add pictures to the wheel?", "Yes — the Images button lets you attach a picture to any name, which is drawn on that slice. Images are shrunk and stored locally."],
    ],
  },
  {
    slug: "random-team-generator",
    view: "groups",
    nav: "Teams",
    title: "Random Team Generator — Free Group Maker | SpinDecks",
    description:
      "Split a list into random teams or groups instantly. Set team size or team count, reuse your saved lists, and re-roll for a fresh shuffle. Free, no login.",
    h1: "Random team generator",
    intro:
      "Turn any list of names into random, balanced teams in one tap. Choose how many teams you want or how big each team should be, and SpinDecks deals everyone out evenly — team sizes never differ by more than one.",
    steps: [
      "Paste your names, one per line, or load them straight from your current wheel.",
      "Pick a mode: “By number of teams” or “By team size”.",
      "Press “Make teams” — re-roll as many times as you like for a different shuffle.",
      "Rename teams, copy the result as text, or send each team to its own wheel.",
    ],
    whoFor: [
      ["Teachers", "split a class into project groups or house teams fairly, without the arguments."],
      ["Coaches & clubs", "divide players into balanced sides for training or a quick tournament."],
      ["Games nights", "sort everyone into teams for a quiz, charades or a party game."],
    ],
    faq: [
      ["How does it keep teams balanced?", "Names are shuffled and dealt round-robin into the teams, so the sizes differ by at most one person. Re-roll for a completely fresh split."],
      ["Can I choose team size instead of team count?", "Yes. Switch to “By team size” and set how many people you want per team — SpinDecks works out how many teams that makes."],
      ["Can I reuse a list I already typed?", "Yes — “Load current wheel” pulls in the names from your active wheel, so you don’t have to type them twice."],
      ["Is it random and fair?", "Yes. The shuffle uses your browser’s cryptographic random source, so every arrangement is equally likely."],
      ["Do the teams save?", "Your name list is saved in your browser. Each re-roll makes a new random split you can copy or turn into wheels."],
    ],
  },
  {
    slug: "darts-scoreboard",
    view: "scores",
    nav: "Darts",
    title: "Darts Scoreboard — Free Online 501 & Cricket Scorer | SpinDecks",
    description:
      "Free online darts scoreboard for 501 and cricket. Track multiple players, bust handling and running totals on any device. No sign-up, works offline.",
    h1: "Online darts scoreboard",
    intro:
      "A free darts scoreboard for 501, 301, 701 and cricket, built for phones at the oche. Add your players, tap in each turn, and SpinDecks counts you down, handles busts and double-out, tracks your three-dart average and crowns the leg winner.",
    steps: [
      "Add your players and choose a mode — Darts (X01) for 501/301/701, or Cricket.",
      "For X01, pick your start score and turn double-out on or off.",
      "Enter each player’s turn total (0–180); SpinDecks subtracts it, reverts busts, and advances to the next player.",
      "Use Undo for mistakes and “New leg” to start again with the same players.",
    ],
    whoFor: [
      ["Pub & home players", "keep score for a proper game of 501 without pen and paper."],
      ["Darts streamers", "show a clean, readable scoreboard on stream in fullscreen or with a green-screen background."],
      ["Clubs", "run legs quickly with automatic totals, averages and bust handling."],
    ],
    faq: [
      ["What darts games does it support?", "X01 (501, 301, 701 or a custom start) with optional double-out, and Cricket (20–15 plus the bull). For any other game, use the <a href=\"/scorepad/\">score pad</a> — a general players-and-rounds scorer."],
      ["Does it handle busts and double-out?", "Yes. Going below zero — or leaving 1, or finishing on a non-double when double-out is on — reverts the turn automatically."],
      ["Does it show my average?", "Yes — it tracks your three-dart average and darts thrown as you play, and ranks players by remaining score."],
      ["Is it free?", "Completely. No sign-up, and it works offline once loaded."],
      ["Can I use it on my phone?", "Yes — it’s designed to work one-handed on a phone, and the display is big enough to read across a room."],
    ],
  },
  {
    slug: "random-number-generator",
    view: "numbers",
    nav: "Numbers",
    title: "Random Number Generator — Pick a Number in a Range | SpinDecks",
    description:
      "Generate random numbers in any range, with or without repeats: dice, a coin flip, lottery draws, plus Thermostat, a number guessing game for the class. Free, works offline.",
    h1: "Random number generator",
    intro:
      "Pick a random number in any range, or draw several at once. Set a minimum and maximum, choose how many numbers to draw, and turn on “no repeats” for lottery-style draws. One-tap presets cover dice, a coin flip and a 6-of-49 lottery. Switch to <b>Thermostat game</b> for a class guessing game: one pupil turns their back to the board, and the class guides them to the secret number using only the clues the rule allows.",
    steps: [
      "Set the minimum and maximum for your range.",
      "Choose how many numbers to draw, and tick “no repeats” if each should be unique.",
      "Press Generate — or tap a preset like Dice, D20 or Coin flip.",
      "For multiple draws you’ll see the sum and mean, and a copy button for the results.",
      "For the class game, tap Thermostat game, choose a range, a rule and a time limit, and press Start a round.",
    ],
    whoFor: [
      ["Teachers", "pick a random question number, page or seat in seconds, or play Thermostat as a starter: factors, multiples and number properties under time pressure."],
      ["Prize draws", "draw random ticket numbers with no repeats for a fair raffle."],
      ["Games", "roll dice, flip a coin or generate lottery numbers without any physical kit."],
    ],
    faq: [
      ["Can I draw numbers without repeats?", "Yes — tick “no repeats” and every number in the draw will be unique, ideal for raffles and lotteries."],
      ["Is the randomness fair?", "Yes. It uses your browser’s cryptographic random source, so every number in the range is equally likely."],
      ["Can I flip a coin or roll dice?", "Yes — one-tap presets cover a coin flip (Heads/Tails), a six-sided die, a D20, 1–100 and a 6-of-49 lottery."],
      ["Can I draw lots of numbers at once?", "Yes — set “how many” to draw a batch, and you’ll get the sum and mean alongside the numbers."],
      ["How do you play the Thermostat game?", "One pupil, the guesser, stands with their back to the board. Press Show the number, and the class guides the guesser to it before the time runs out, using only the clues the rule allows: hotter or colder, higher or lower, factors and multiples, calculations that equal the number, or properties like odd, prime and square. Hide number blurs it if the guesser peeks, and Help for the class lists the number's factors and properties."],
      ["Does it work offline?", "Yes. Once the page has loaded once, it keeps working with no connection."],
    ],
  },
  {
    slug: "countdown-timer",
    view: "timer",
    nav: "Timer",
    title: "Countdown Timer — Free Classroom & Stream Timer | SpinDecks",
    description:
      "A big, clear countdown timer for lessons, tasks and streams. Quick presets, custom times, stopwatch mode and an optional end beep. Free, no login.",
    h1: "Countdown timer",
    intro:
      "A big, clear countdown timer for lessons, tasks, games and streams. Pick a preset or set a custom time, and watch a giant, readable clock count down — with an optional beep when it hits zero. There’s a stopwatch mode too.",
    steps: [
      "Choose a preset (1, 3, 5, 10, 15 minutes) or type a custom time.",
      "Press Start — the clock is large enough to read from across a room.",
      "Pause, resume or reset at any time; switch to Stopwatch to count up instead.",
      "Go fullscreen for a distraction-free display on a projector or second screen.",
    ],
    whoFor: [
      ["Teachers", "time a starter, a task or a test with a clock the whole class can see from the back."],
      ["Streamers", "run a “starting soon” or break countdown, in fullscreen or on a green-screen background for OBS."],
      ["Anyone", "time a workout, a presentation or a game round without hunting for your phone."],
    ],
    faq: [
      ["Is the timer accurate?", "Yes — it’s timestamp-based, so it stays accurate even if the tab is in the background, with no drift."],
      ["Can the class see it from a distance?", "Yes. The clock is deliberately huge, and fullscreen mode makes it fill the screen for projectors."],
      ["Does it beep when it finishes?", "It can — there’s an optional end beep you can switch on or off."],
      ["Is there a stopwatch too?", "Yes — switch to Stopwatch mode to count up from zero."],
      ["Do I need to install anything?", "No. It runs in your browser, free, and works offline after the first visit."],
    ],
  },
  {
    slug: "tally-counter",
    view: "counter",
    nav: "Counters",
    title: "Tally Counter — Free Online Click Counter | SpinDecks",
    description:
      "Free online tally counter. Run several counters at once, set custom steps, and reset with one tap. No sign-up, works offline on phone or desktop.",
    h1: "Tally counter",
    intro:
      "A free online tally counter for keeping count of, well, anything — reps, laps, stock, attendance, spins or deaths. Run several named counters side by side, set a custom step for each, and reset with one tap. Everything saves automatically.",
    steps: [
      "Add a counter and give it a name.",
      "Tap + or − to count; set a custom step if you count in fives or tens.",
      "Add as many counters as you need — they all save on their own.",
      "Reset any counter individually when you’re done.",
    ],
    whoFor: [
      ["Teachers", "tally house points, correct answers or who’s spoken, on a phone or the board."],
      ["Streamers", "count deaths, wins or attempts live — a counter named “Spins” even ticks up when you spin the wheel."],
      ["Everyday", "count stock, steps, laps, people through a door, or anything else you’d use a clicker for."],
    ],
    faq: [
      ["Can I run more than one counter?", "Yes — add as many named counters as you like and they all keep their own totals."],
      ["Can I count in steps other than one?", "Yes. Each counter has a custom step, so you can count up (or down) in fives, tens or any value."],
      ["Do my counts save if I close the tab?", "Yes — everything is stored in your browser and reloads exactly as you left it, and it works offline."],
      ["Is it free?", "Completely free, with no account required."],
      ["Does the spin counter update automatically?", "A counter named “Spins” auto-increments each time you spin the wheel, so you don’t have to tap it yourself."],
    ],
  },
  {
    slug: "slot-machine",
    view: "slots",
    nav: "Slots",
    title: "Slot Reels — Random Picker with Spinning Reels | SpinDecks",
    description:
      "A slot-reel style random picker. Feed it your own list and let the reels decide. Free and offline — a fun alternative to a spinning wheel.",
    h1: "Slot reels picker",
    intro:
      "A slot-reel style random picker: a row of reels that spin and stop on a pick from your own lists. It’s a fun, playful alternative to the wheel — feed each reel a list of names, prompts or challenges and let the reels decide the combo.",
    steps: [
      "Choose how many reels you want (2–6).",
      "Point each reel at any of your saved wheels — the same list for repeat picks, or different lists for a combo.",
      "Press “Spin all”, or spin a single reel on its own.",
      "Each spin is logged in the results list with a timestamp.",
    ],
    whoFor: [
      ["Streamers", "pick a random challenge, character or loadout combo live on stream."],
      ["Teachers", "mix a random name with a random task or prompt for a bit of fun."],
      ["Games nights", "generate a random combo — who, what and where — to kick off a round."],
    ],
    faq: [
      ["What is the slot reels picker?", "It’s a random picker styled like spinning reels. Each reel draws from a list you choose, so it’s just a playful way to pick names, prompts or challenges — not a casino game."],
      ["Can each reel use a different list?", "Yes. Point each reel at any of your saved wheels to build a combo — for example a name, a challenge and a number."],
      ["Can I spin one reel at a time?", "Yes — spin them all together, or click a single reel (or its Spin button) to spin just that one."],
      ["Does it keep a history?", "Yes — every spin is recorded in a results log with a timestamp, which you can clear any time."],
      ["Is it free?", "Yes — free and offline-capable, like the rest of SpinDecks."],
    ],
  },
  {
    slug: "dice-roller",
    view: "dice",
    nav: "Dice",
    title: "Dice Roller — Roll 3d6, d20 & Any Dice Notation | SpinDecks",
    description:
      "Free online dice roller with standard notation: 3d6+2, 4d6kh3, 2d20kh1. Roll any dice for RPGs and board games. Fair, fast, free, works offline.",
    h1: "Dice roller",
    intro:
      "A free online dice roller that understands standard dice notation — type something like <code>3d6+2</code>, <code>4d6kh3</code> or <code>2d20kh1</code> and it rolls fairly using your browser’s cryptographic random source. Or just tap a die. Great for D&D, RPGs and board games.",
    steps: [
      "Type dice notation in the box (e.g. <code>2d6+4</code>), or tap a quick die like d20.",
      "Press Roll or hit Enter — you’ll see each die, the total, and any dropped dice struck through.",
      "Use the presets: Stat roll (<code>4d6kh3</code>), Advantage (<code>2d20kh1</code>) and Disadvantage (<code>2d20kl1</code>).",
      "Your last 20 rolls are kept in the history below.",
    ],
    whoFor: [
      ["RPG players", "roll stats, attacks and saves with proper notation, keep/drop and advantage."],
      ["Board gamers", "roll any dice you’re missing from the box, on the phone at the table."],
      ["Teachers", "demonstrate probability with a fair, transparent roller that shows every die."],
    ],
    faq: [
      ["What dice notation is supported?", "Standard notation: a count and die size like <code>3d6</code>, an optional modifier like <code>+2</code>, and keep/drop such as <code>kh</code> (keep highest), <code>kl</code> (keep lowest), <code>dh</code> and <code>dl</code>. You can combine terms, e.g. <code>1d8+2d6-1</code>. <code>d%</code> is percentile (d100)."],
      ["How do I roll with advantage?", "Roll <code>2d20kh1</code> for advantage (keep the highest of two d20) or <code>2d20kl1</code> for disadvantage (keep the lowest)."],
      ["How do I roll D&D stats?", "Use <code>4d6kh3</code> — it rolls four six-sided dice and keeps the highest three, showing the dropped die struck through."],
      ["Is the roller fair?", "Yes. Every die uses <code>crypto.getRandomValues</code> with bias removed, so all faces are equally likely."],
      ["Does it work offline?", "Yes — once loaded it works with no connection, and your roll history is stored only in your browser."],
    ],
  },
  {
    slug: "first-player-picker",
    view: "firstplayer",
    nav: "First player",
    title: "Player Chooser — Who Goes First? Random Picker | SpinDecks",
    description:
      "A random player chooser: decide who goes first in seconds. Tap for a random player, generate a full turn order, or use the multi-touch finger picker on a phone. Free, no sign-up.",
    h1: "Who goes first? Random player chooser",
    intro:
      "Settle who goes first in seconds. Pick a random player by number or by name, generate a full random turn order, or use the multi-touch picker — everyone holds a finger on the screen and one is chosen at random. Built for phones at the table.",
    steps: [
      "Choose a mode: Count (just how many players), Names, or Touch.",
      "In Count mode, set the number of players and tap “Pick first player”.",
      "In Touch mode, everyone presses and holds a finger on the pad — after a moment, one is chosen.",
      "Tap “…and full turn order” for a complete random running order.",
    ],
    whoFor: [
      ["Board gamers", "decide the start player without arguing — or roll a full turn order for the round."],
      ["Families & parties", "let the phone pick fairly with the finger-on-screen game everyone knows."],
      ["Teachers", "pick who goes first for a game or activity in one tap."],
    ],
    faq: [
      ["How does the finger picker work?", "Switch to Touch mode and everyone holds a finger on the pad. Once two or more are held, a short countdown runs and one finger is chosen at random. Lift and tap to go again."],
      ["Can I use names instead of “Player 1”?", "Yes — switch to Names mode, enter one name per line, and the picker chooses a name. Your list is saved for next time."],
      ["Can it give a full turn order?", "Yes — tap “…and full turn order” for a complete random running order, not just the first player."],
      ["Is it fair?", "Yes. Every pick uses your browser’s cryptographic random source, so each player is equally likely."],
      ["Does it work on a phone?", "It’s designed for phones — big buttons, one-handed, and the touch picker uses multi-touch. It works on desktop too via Count and Names modes."],
    ],
  },
  {
    slug: "scorepad",
    view: "scorepad",
    nav: "Score pad",
    title: "Score Pad — Free Board Game Score Keeper | SpinDecks",
    description:
      "A free score pad for any board or card game. Add players, score by round, see running totals. Big keypad for phones, undo, and screen-awake. No login.",
    h1: "Board game score pad",
    intro:
      "A free, general-purpose score pad for any board or card game — players across the top, rounds down the side, running totals that keep themselves. Tap a cell to enter a score on a big keypad, undo mistakes, and keep the screen awake at the table. Save as many games as you like.",
    steps: [
      "Add your players (rename them by tapping the name).",
      "Tap “Add round”, then tap any cell to enter that player’s score on the keypad.",
      "Running totals update at the bottom; the leader is highlighted — flip “Lowest wins” for golf-style games.",
      "Save multiple games, duplicate one to replay with the same players, and export a game as CSV.",
    ],
    whoFor: [
      ["Board gamers", "keep score for Wingspan, Catan, rummy or any game — on the phone at the table."],
      ["Card players", "track rounds and running totals without pen and paper."],
      ["Families", "a simple, shared score sheet everyone can see, that survives a screen lock."],
    ],
    faq: [
      ["What games is the score pad for?", "Any game where you total points across players and rounds — board games, card games, quizzes. For darts specifically, use the <a href=\"/darts-scoreboard/\">darts scoreboard</a>."],
      ["Can the highest or lowest score win?", "Both. Tick “Lowest wins” for golf-style games and the lowest total is highlighted as the leader instead of the highest."],
      ["Will my scores stay on my phone if the screen locks?", "Turn on “Keep screen awake” to stop the screen sleeping during a game (where your browser supports it). Everything is also saved automatically in your browser."],
      ["Can I keep more than one game going?", "Yes — save as many games as you like and switch between them, or duplicate a finished game to replay with the same players."],
      ["Can I get the scores out?", "Yes — “Export CSV” downloads the whole game (players, rounds and totals) as a spreadsheet-friendly file."],
    ],
  },
  {
    slug: "chess-clock",
    view: "chessclock",
    nav: "Chess clock",
    title: "Online Chess Clock — Free 2-Player & Multiplayer Timer | SpinDecks",
    description:
      "A free online chess clock and game timer for two players or up to six. Each player gets a time bank; tap your area to end your turn, with optional Fischer increment. No sign-up, works offline.",
    h1: "Online chess clock & multiplayer timer",
    intro:
      "A free online chess timer for two players — or a shared game clock for up to six. Give everyone a time bank, put the phone or laptop in the middle, and each player taps their own area to end their turn. Optional Fischer increment adds time after each move. It runs entirely in your browser with nothing to download, and works offline once loaded.",
    steps: [
      "Set the number of players (2 for a classic chess clock, up to 6), minutes each, and any increment in seconds.",
      "Press “Start clock” — the first player's timer counts down.",
      "Each player taps their own area to end their turn and start the next player's clock.",
      "Pause or reset any time; turn on “Keep screen awake” so it doesn't sleep mid-game.",
    ],
    whoFor: [
      ["Chess players", "a proper two-player chess clock with Fischer increment — online, free, and nothing to install."],
      ["Board gamers", "put every player on a clock to speed up a slow game — up to six at once."],
      ["Anyone", "a shared, fair turn timer or stopwatch for any game where people take turns."],
    ],
    faq: [
      ["Is it a free online chess timer?", "Yes — it's completely free, with no sign-up. It runs in your browser, and once loaded it keeps working offline."],
      ["Can I use it as a simple 2-player chess clock?", "Yes. Set it to 2 players for a classic two-player chess clock — each side taps their own area to pass the turn, exactly like a physical clock."],
      ["How many players does it support?", "From 2 up to 6, each with their own time bank. The phone sits in the middle and everyone taps their area to pass the turn."],
      ["Does it support increment (Fischer timing)?", "Yes — set an increment in seconds and that time is added to a player's bank after each move they make."],
      ["Do I need to download or install anything?", "No — it's just a web page. Open it in any browser on your phone, tablet or computer, or add it to your home screen to use it like an app."],
      ["What happens when a player runs out of time?", "Their clock flags at zero and the turn passes on to the next player who still has time."],
      ["Is it accurate?", "Yes — it's timestamp-based, so it stays accurate even if the tab is briefly in the background, with no drift."],
    ],
  },
  {
    slug: "tournament-bracket",
    view: "bracket",
    nav: "Bracket",
    title: "Tournament Bracket Generator — Knockout, League & Groups | SpinDecks",
    description:
      "Free tournament bracket generator: single-elimination knockout, round-robin league tables, or group stages into a knockout. Random or ordered seeding. No sign-up.",
    h1: "Tournament bracket generator",
    intro:
      "Make a tournament in seconds. Paste your players or teams and pick a format — a single-elimination <strong>knockout</strong> bracket, a round-robin <strong>league</strong> with a live standings table, or <strong>group stages</strong> that feed into a knockout. Seed by order or at random, then tap winners and results as you play.",
    steps: [
      "Type one player or team per line, and choose Keep order or Random seeds.",
      "Pick a format: Knockout, League, or Groups.",
      "Press Generate — for a knockout, tap a name in each match to advance them; for a league or groups, tap W / D / W to record results and the table updates.",
      "In Groups, set how many teams qualify, then “Build knockout from qualifiers” to play it out.",
    ],
    whoFor: [
      ["Games nights & clubs", "run a quick knockout or a full round-robin for any number of players."],
      ["Esports & sports", "seed a bracket, track a league table, or do groups-then-knockout like a real cup."],
      ["Classrooms", "organise a fair class tournament without drawing brackets by hand."],
    ],
    faq: [
      ["What tournament formats are supported?", "Single-elimination <strong>knockout</strong> (with byes when the count isn't a power of two), round-robin <strong>league</strong> with a points table, and <strong>group stages</strong> — round-robin groups where the top teams qualify for a knockout."],
      ["Can I seed randomly?", "Yes — choose “Random seeds” before generating and the draw is shuffled with your browser's cryptographic random source, or “Keep order” to seed by the order you typed."],
      ["How do I record results?", "In a knockout, tap the name that won each match to advance them. In a league or group, tap W (home), D, or W (away) on each fixture and the standings recalculate instantly."],
      ["Does it handle odd numbers of teams?", "Yes. Knockouts add byes to reach a full bracket, and leagues/groups add a rest week so everyone plays a full round-robin."],
      ["Are my brackets saved?", "Yes — the entrants, format and results stay in your browser, and it all works offline."],
    ],
  },
  {
    slug: "bt-dojo",
    view: "dojo",
    nav: "Dojo",
    title: "The BT Dojo — Head-to-Head Classroom Quiz Game | SpinDecks",
    description:
      "A fast two-player classroom quiz game for the interactive whiteboard. Winner stays on, lives and powerups, a class leaderboard, and any question set you choose. Free, no sign-up, works offline.",
    h1: "The BT Dojo — classroom quiz duel",
    intro:
      "A head-to-head quiz game built for the interactive whiteboard. Two students race to find the correct answer on their own board; the winner stays on as champion and a new challenger steps up. Lives, powerups and a class leaderboard keep the whole room in it — and you can load any question set you like: maths, spelling, science, vocabulary, history, anything.",
    steps: [
      "Pick a question set — use a built-in one or make your own in the editor (one line per question: <code>question | answer | wrong, wrong</code>).",
      "Type the first two students' names and press “Begin duel”.",
      "Both players race to tap the correct answer on their own board. A wrong tap costs a life; run out and you forfeit.",
      "The winner stays on as champion; enter the next challenger's name and play on. Check the leaderboard any time to rank the class.",
    ],
    whoFor: [
      ["Teachers", "a fast, high-energy starter or plenary for the whiteboard — on any topic, with the whole class cheering the duel."],
      ["Tutors & clubs", "quick-fire recall practice with a bit of friendly competition and powerups to keep it fun."],
      ["Anyone", "a two-player quiz duel for revision, family quiz night or a team ice-breaker."],
    ],
    faq: [
      ["Is it just for maths?", "No — it works for any subject. It ships with a big set of ready-made maths packs, including GCSE secondary-maths topics (standard form; fractions, decimals and percentages; ratio; laws of indices; expanding and factorising; solving equations; nth term; Pythagoras; circles; angles; averages; probability and more) alongside KS2/KS3 basics, plus “GCSE aiming for Grade 3/5/7/9” packs that spread topics across a target grade, and English, science and geography examples — and you can add your own set on any topic in the editor. The same packs power Class quiz, Reveal cards, Quiz Dash and SpinDecks Live too."],
      ["How do I make my own question set?", "Open the editor and type one question per line as <code>question | answer | wrong answers</code>. Wrong answers are optional — the board fills the rest from the other answers in your set. You can also import a set as JSON."],
      ["Can it show maths properly?", "Yes — a light markup renders fractions (<code>\\frac{3}{4}</code>), powers (<code>x^2</code>), roots and symbols like <code>\\times</code> and <code>\\div</code>, with no plugins to install."],
      ["What are the powerups?", "Each round both players are dealt three power-ups at random from a set of eleven: 50:50, Heal, Shield, Steal, Freeze, Poison, Jumble, Time bomb, Mirror, Focus and Trap. By default you may use one of your three each round, so there's a choice to make — but you can raise that to two or three with the “Power-ups a turn” option in the lobby for a more chaotic game."],
      ["Can players use more than one power-up a turn?", "Yes — set “Power-ups a turn” in the lobby to 1, 2 or 3. It's 1 by default (a single tactical choice from your three); bump it up for faster, more combo-heavy duels where a player might, say, Freeze and then Time-bomb their opponent in the same round."],
      ["How does ranking work?", "The champion builds a streak by staying on, and every student's wins and best streak are tracked in a leaderboard you can display at the end of the session."],
      ["Is it free and private?", "Completely free, with no sign-up, and your question sets and leaderboard stay in your browser. It works offline once loaded."],
    ],
  },
  {
    slug: "reveal-cards",
    view: "reveal",
    nav: "Reveal cards",
    title: "Reveal Cards — Free Whiteboard Flashcards | SpinDecks",
    description:
      "A teacher-paced flashcard runner for the interactive whiteboard. Show a question, reveal the answer when the class is ready, move on. Uses any question set. Free, no sign-up, works offline.",
    h1: "Reveal cards — classroom flashcards",
    intro:
      "A dead-simple flashcard tool for the whiteboard. Show a question big on the board, reveal the answer when the class is ready, then move to the next card. Perfect as a low-stakes starter, recap or plenary — and it uses the same question sets as The BT Dojo, so anything you've made or generated is ready to go. Keep it to a short 4–10 question starter, or show every question at once on a single “starter board” and reveal the answers together.",
    steps: [
      "Pick a question set — a built-in one (GCSE maths packs and “aiming for grade” sets included), or one you made or generated in The BT Dojo.",
      "Choose how many questions (4–10 for a quick starter, or all), whether to shuffle, and whether to show them one at a time or all on one starter board.",
      "Read the question(s) with the class. Click a card (or press Space) to reveal the answer — or “Reveal all” on the starter board.",
      "Move through with Next (→) and Back (←), or reshuffle a new starter with “New questions”.",
    ],
    whoFor: [
      ["Teachers", "a no-fuss starter or plenary — key terms, times tables, definitions, vocabulary — paced by you."],
      ["Tutors", "quick recall practice one card at a time, with the answer hidden until you're ready."],
      ["Anyone", "revision flashcards on any topic, straight on the big screen."],
    ],
    faq: [
      ["Where do the questions come from?", "The same sets as The BT Dojo — built-in packs plus any set you make in the editor or generate with AI. Make it once, use it in both games."],
      ["Can I make a short starter from a pack?", "Yes — set “How many questions” to 4–10 and you get a quick starter instead of the whole deck, from any pack or a generated topic. Tick “Starter board” to show them all on one screen and reveal the answers together, or leave it off for one-at-a-time flashcards."],
      ["Can I aim at a GCSE grade?", "Yes — pick one of the “GCSE aiming for Grade 3/5/7/9” packs: a spread of topics pitched at that target grade, so you can set a starter at the right level. They also work in The BT Dojo, Class quiz, Quiz Dash and SpinDecks Live."],
      ["Can it show maths properly?", "Yes — fractions, powers, roots and symbols render with a light markup, no plugins needed."],
      ["Can I use the keyboard?", "Yes — Space (or Enter) reveals the answer, → moves to the next card, and ← goes back. Ideal for a clicker or whiteboard pen."],
      ["Is it free and private?", "Completely free, with no sign-up, and your sets stay in your browser. It works offline once loaded."],
    ],
  },
  {
    slug: "deep-dive",
    view: "deepdive",
    nav: "Deep Dive (maths Krillion)",
    title: "Deep Dive (maths Krillion) — Daily Math Krillion | SpinDecks",
    description:
      "A free Krillion-style maths game — Krillion for maths, and the math version too. Seven prompts, 25 seconds each, all about numbers: a film with a number in its title, something there are seven of, a famous year, a shape, a factor and more. The rarer your answer, the deeper you sink. A new daily dive, plus an unlimited Endless mode. No sign-up.",
    h1: "Deep Dive (maths Krillion) — the maths rarity game",
    hubDesc: "A Krillion-style numbers game: seven “name one of these” prompts — films, places, history and maths — where the rarer your answer, the deeper you dive.",
    intro:
      "A fast, addictive numbers game in the style of Krillion. You get seven prompts with 25 seconds each — “Name a film with a number in its title”, “Name something there are seven of”, “Name something shaped like a hexagon”, “Name a famous year in history”, plus two maths ones like “Name a 3D shape” or “Name a Fibonacci number” — and every one takes lots of correct answers. That's the twist: the answer everyone gives (101 Dalmatians, the days of the week, a honeycomb) barely gets you wet, while rare, less-remembered ones sink you to the trench floor. The daily starts easy and gets harder. Chain answers together for a multiplier, across six rarity tiers from Tiddler to Sunken treasure.",
    steps: [
      "Press Begin descent for today's dive: the same seven prompts for everyone. After that, Dive again deals you seven new ones.",
      "Read each prompt and type one answer within 25 seconds (there's no clock on your very first one). Every prompt takes many answers, and a wrong one isn't punished — the clock just keeps running, so try another. If you give a real answer our list doesn't have, it's checked automatically while the clock pauses.",
      "The rarer your correct answer, the higher the tier and the deeper you sink (100 m up to 1,000 m per prompt). After each prompt you see what everyone else said. Score on consecutive prompts to build a chain multiplier for even more depth.",
      "After seven prompts, watch the lobster sink to your final depth, see the breakdown, and post to the Today or all-time leaderboard — then try to beat it.",
    ],
    whoFor: [
      ["Teachers", "a brilliant number-fluency starter — it pushes students past the first obvious answer to recall the whole set of factors, multiples or primes."],
      ["Students", "a quick, competitive brain-teaser where knowing more — about numbers, films, places and history — literally takes you deeper."],
      ["Anyone", "a moreish daily maths puzzle to compare with friends."],
    ],
    faq: [
      ["How does scoring work?", "Every correct answer scores, but it's placed in one of six rarity tiers — Tiddler (100 m), Keeper (150 m), Good catch (300 m), Rare catch (600 m), Prize catch (850 m) and Sunken treasure (1,000 m). The more obvious the answer, the shallower the tier; the rarer, the deeper. On top of that, scoring on consecutive prompts builds a chain multiplier (+12% per link, up to ×2.2), so stringing rare answers together can take you past the 4,500 m trench floor and into the Abyss. A typical dive reaches the wreck, around 2,000 m. Your score is your total depth in metres."],
      ["How is “rarity” decided?", "By the other divers. Every answer is saved anonymously, and once enough people have answered a prompt, your answer's tier comes from how many of them gave it: say what a fifth of players said and you're a Tiddler; say something hardly anyone thought of and it's Sunken treasure. After each prompt you see the top answers and what share of divers gave yours. Until a prompt has enough answers, hand-made rarity lists stand in — for “a film with a number in its title”, 101 Dalmatians is shallow while 12 Monkeys dives deep; for “a factor of 24”, saying 1 or 24 is shallow but the forgotten 8 dives deepest."],
      ["What kinds of prompt are there?", "Every prompt is an open “name one of these”, and numbers are the theme throughout. Five are general knowledge and pop culture: films, songs, TV shows, books and bands with a number in the title; famous trios and duos; things there are four, five, seven or twelve of; things shaped like a sphere, a cube, a pyramid or a hexagon; places with a number or a shape in their name; currencies, money slang, sporting scores, wars, famous years, kings and queens, wedding anniversaries and Roman numerals. The other two are maths: a shape, a unit, a type of number, a square, prime or Fibonacci number, a famous mathematician and so on. If you give a correct answer our list doesn't have, it's checked automatically while the clock pauses, and rated for rarity."],
      ["What's the Daily dive?", "Everyone who plays on the same day gets the same seven prompts, starting easy and finishing with a hard one, so a class (or you and a friend) can compare depths. Prompts take turns, so you won't see the same one again for over a week. Once you've done it, Endless dive keeps going."],
      ["Can I play more than once a day? Is there an unlimited maths Krillion?", "Yes: <a href=\"/deep-dive/?endless=1\">Endless dive</a> is the unlimited version. New questions keep coming until you've missed three. You start with three tanks of air: running out of time or passing uses one up, and a Sunken treasure answer fills one back up. It starts easy, with 25 seconds a question, then gets harder and quicker, and it has its own leaderboard. If you only have a minute, press Dive again after the daily for seven new prompts."],
      ["Can I play with friends?", "Yes, two ways. In a <a href=\"/deep-dive/?room=1\">live room</a>, 2 to 8 of you play at the same time on your own phones, in the same room or miles apart: one person makes the room and the rest join with a four-letter code, a link or a QR code. Everyone gets the same question, you have 30 seconds, and all the answers come up together. Or <a href=\"/deep-dive/?party=1\">pass one phone round</a> with 2 to 6 players, where someone reads the question out and everyone types a secret answer in turn. Either way each player sinks by how rare their answer was, and if two of you say the same thing, you share the depth. Pick 5, 7 or 10 questions, from pizza toppings to things there are seven of, with Christmas questions in December. It never uses a question from the coming dailies, so it won't spoil them."],
      ["Can I dive on any topic?", "Yes — type a theme (space, prime numbers, Greek myths, the periodic table…) into the AI theme dive and the Dive-Master writes you a one-off set of seven rarity prompts on it, with common-to-obscure answers tiered just like the built-in game. These are practice dives — scored the same way in your browser, but kept off the shared leaderboard since each theme's answers differ. The built-in dives work offline; AI theme dives need a connection."],
      ["Is there a leaderboard?", "Yes: a Today board for today's daily dive so your class can compete head-to-head, an all-time board of the deepest dives ever, and a separate board for Endless dives. Post with a name of your choice, no account needed. Our Lobster Pots mascot takes the plunge with you, sinking to your final depth."],
      ["Are there streaks and achievements?", "Yes. Play the daily dive on consecutive days to build a streak, and collect badges for milestones — reaching each ocean zone, landing a top-tier answer, a five-long chain, a clean sweep of all seven prompts, and more. Your best depth, streak and badges are saved on your device (or on all of them, with a free sign-in)."],
      ["Is this the maths (or math) version of Krillion?", "Yes. Deep Dive is an independent, free take on the quiz game Krillion, rebuilt around maths — or math, if you spell it the American way. So whether you searched for a maths Krillion, the math version of Krillion, or just “Krillion for maths”, this is it: the same idea that a rarer, cleverer answer sinks you deeper. (There's an <a href=\"/math-krillion/\">American page</a> too, with the same daily and leaderboard.)"],
      ["Is there a version where the most common answer wins?", "Yes: <a href=\"/maths-hivemind/\">Shoal</a>, the maths version of Noillirk. It's Deep Dive in reverse, with questions of its own: the answer most people would give scores most."],
      ["Is it free and private?", "Completely free, and you can play with no sign-up; your progress stays in your browser. A free sign-in is optional: it keeps your scores, streaks, pals and leagues on every device you play on. It works offline once loaded. (Inspired by the game Krillion; this is an independent maths version.)"],
    ],
  },
  {
    slug: "ks3-maths-krillion",
    view: "ks3dive",
    nav: "KS3 Deep Dive (KS3 maths Krillion)",
    title: "KS3 Maths Krillion — Free KS3 Maths Game | SpinDecks",
    description:
      "A free Krillion-style KS3 maths game for Years 7 to 9: seven prompts on number, shape, algebra, measures and data, 25 seconds each. Name a prime, a 3D shape, a unit of length. Any right answer scores, and the rarer it is, the deeper you dive.",
    h1: "KS3 Deep Dive (KS3 maths Krillion)",
    hubDesc: "A KS3 maths Krillion for Years 7 to 9: seven prompts on number, shape, algebra, measures and data, where the rarer your right answer, the deeper you dive.",
    intro:
      "A quick KS3 maths game in the style of Krillion, for Years 7, 8 and 9. You get seven prompts, 25 seconds each: “Name a prime number less than 50”, “Name a 3D shape”, “Name a unit of length”, “Name a type of graph or chart”. Any correct answer scores, and the rarer it is, the deeper you dive. Every dive deals a new set, so it works as a lesson starter, a plenary or a five-minute brain warm-up.",
    steps: [
      "Press Begin descent. Every KS3 dive is a fresh set of seven prompts: two on number, one each on shape, algebra, measures and data, and one wildcard.",
      "Type one answer for each prompt within 25 seconds. A wrong answer isn't punished: the clock just keeps running, so try another. A real answer our list doesn't have is checked automatically.",
      "The rarer your correct answer, the deeper you sink. Naming 47 as a prime beats naming 2; a dodecahedron beats a cube. Rare answers in a row build a chain multiplier.",
      "After seven prompts, see what everyone else said, then post your depth to the KS3 leaderboard (today, this week or all-time) and try to beat it.",
    ],
    whoFor: [
      ["KS3 pupils", "a quick game that rewards knowing more than the obvious answer: more primes, more shapes, more units."],
      ["Teachers", "a ready-made starter or plenary for Years 7 to 9. Class mode removes the timer and makes the text bigger for the board."],
      ["Families", "a fair game for mixed ages: anyone who knows some maths can play, and the rare answers keep it interesting."],
    ],
    faq: [
      ["How is this different from Deep Dive?", "Same game and scoring, different prompts and leaderboard. <a href=\"/deep-dive/\">Deep Dive</a> is a daily mix of numbers in films, songs, places and history plus two maths prompts. The KS3 dive is all maths, pitched at Years 7 to 9, with a new set every time you play."],
      ["Which KS3 topics does it cover?", "Number (factors, multiples, primes, squares, cubes, fractions, types of number), algebra (sequences, symbols and algebra words), geometry (2D and 3D shapes, angles, circles, symmetry, transformations), measures (metric and imperial units) and statistics and probability (averages, charts and probability words)."],
      ["Is it a daily game?", "No. Every KS3 dive is a fresh set, so you can play as often as you like. For a daily game that's the same for everyone, play <a href=\"/deep-dive/\">Deep Dive</a> and the other <a href=\"/daily/\">daily puzzles</a>."],
      ["How is rarity decided?", "By the other players. Answers are saved anonymously, and once enough people have answered a prompt, your tier comes from how many gave the same answer. Until then, a built-in list ranks answers from obvious to obscure."],
      ["Are there harder versions?", "Yes: <a href=\"/gcse-maths-krillion/\">GCSE Deep Dive</a> for Years 10 and 11 and <a href=\"/a-level-maths-krillion/\">A-level Deep Dive</a> for sixth form."],
      ["Is it free?", "Yes, free with nothing to sign up for. It works on phones, tablets, laptops and school Chromebooks. (Inspired by the game Krillion; this is an independent KS3 maths version.)"],
    ],
  },
  {
    slug: "gcse-maths-krillion",
    tripMaths: "GCSE",
    view: "gcsedive",
    nav: "GCSE Deep Dive (GCSE maths Krillion)",
    title: "GCSE Maths Krillion — Free GCSE Revision Game | SpinDecks",
    description:
      "A free Krillion-style GCSE maths game: seven prompts across number, algebra, geometry and statistics, 25 seconds each. Name a prime, a type of quadrilateral, a measure of spread. Any right answer scores, and the rarer it is, the deeper you dive.",
    h1: "GCSE Deep Dive (GCSE maths Krillion)",
    hubDesc: "A GCSE maths Krillion: seven prompts across number, algebra, geometry and statistics, where the rarer your right answer, the deeper you dive.",
    intro:
      "A fast GCSE maths revision game in the style of Krillion. You get seven prompts across the GCSE course, 25 seconds each: “Name a two-digit prime number”, “Name a type of quadrilateral”, “Name a word used in algebra”, “Name an average or a measure of spread”. Any correct answer scores, and the rarer it is, the deeper you dive. Every dive deals a new set, so you can play it again and again as a starter, a plenary or a five-minute revision blast.",
    steps: [
      "Press Begin descent. Every GCSE dive is a fresh set of seven prompts: two on number, two on geometry and measures, one on algebra, one on statistics and probability, and one wildcard.",
      "Type one answer for each prompt within 25 seconds. A wrong answer isn't punished: the clock just keeps running, so try another. A real answer our list doesn't have is checked automatically.",
      "The rarer your correct answer, the deeper you sink. Naming 97 as a prime beats naming 2; a kite beats a square. Rare answers in a row build a chain multiplier.",
      "After seven prompts, see what everyone else said, then post your depth to the GCSE leaderboard (today, this week or all-time) and try to beat it.",
    ],
    whoFor: [
      ["GCSE students", "quick revision that rewards knowing more than the obvious answer: more primes, more polygons, more ways to describe data."],
      ["Teachers", "a ready-made starter or plenary for Years 9 to 11. Class mode removes the timer and makes the text bigger for the board."],
      ["Anyone", "a moreish maths game if you liked the number side of GCSE."],
    ],
    faq: [
      ["How is this different from Deep Dive?", "Same game and scoring, different prompts and leaderboard. <a href=\"/deep-dive/\">Deep Dive</a> is a daily mix of numbers in films, songs, places and history plus two maths prompts. The GCSE dive is all GCSE maths, with a new set every time you play."],
      ["Which GCSE topics does it cover?", "Number (primes, factors, multiples, squares, cubes, powers, fractions), algebra (sequences, algebra vocabulary, graphs), geometry and measures (shapes, angles, circles, transformations, Pythagoras, units) and statistics and probability (averages, charts, probability words). It suits Foundation and Higher."],
      ["Are there KS3 and A-level versions?", "Yes: <a href=\"/ks3-maths-krillion/\">KS3 Deep Dive</a> for Years 7 to 9, and <a href=\"/a-level-maths-krillion/\">A-level Deep Dive</a> with prompts on pure maths, calculus, statistics and mechanics."],
      ["Is it a daily game?", "No. Every GCSE dive is a fresh set, so you can play as often as you like. For a daily game that's the same for everyone, play <a href=\"/deep-dive/\">Deep Dive</a> and the other <a href=\"/daily/\">daily puzzles</a>."],
      ["How is rarity decided?", "By the other players. Answers are saved anonymously, and once enough people have answered a prompt, your tier comes from how many gave the same answer. Until then, a built-in list ranks answers from obvious to obscure."],
      ["Can I use it in class?", "Yes. Open <b>For teachers</b> in the game and start in class mode: no timer and bigger text, so the class can debate each prompt and agree the rarest right answer. There's more on the <a href=\"/teachers/\">teachers' page</a>."],
      ["Is it free?", "Yes, free with nothing to sign up for. It works on phones, tablets, laptops and school Chromebooks. (Inspired by the game Krillion; this is an independent GCSE maths version.)"],
    ],
  },
  {
    slug: "a-level-maths-krillion",
    tripMaths: "A level",
    view: "aleveldive",
    nav: "A-level Deep Dive (A-level maths Krillion)",
    title: "A-level Maths Krillion — Free A-level Revision Game | SpinDecks",
    description:
      "A free Krillion-style A-level maths game: seven prompts across pure, calculus, statistics and mechanics, 25 seconds each. Name a method of integration, a distribution, a force. Any right answer scores, and the rarer it is, the deeper you dive.",
    h1: "A-level Deep Dive (A-level maths Krillion)",
    hubDesc: "An A-level maths Krillion: seven prompts across pure, calculus, statistics and mechanics, where the rarer your right answer, the deeper you dive.",
    intro:
      "A fast A-level maths revision game in the style of Krillion. You get seven prompts from across the A-level course, 25 seconds each: “Name a method of integration”, “Name a statistical distribution”, “Name a trigonometric identity”, “Name a term used in mechanics”. Any correct answer scores, and the rarer it is, the deeper you dive. Every dive deals a new set, so it works as a starter, a plenary or a quick check of how much of the course you can recall.",
    steps: [
      "Press Begin descent. Every A-level dive is a fresh set of seven prompts: two from pure maths, one on calculus, one on statistics, one on mechanics, one number prompt and one wildcard (constants, complex numbers, matrices or mathematicians).",
      "Type one answer for each prompt within 25 seconds. A wrong answer isn't punished: the clock just keeps running, so try another. A real answer our list doesn't have is checked automatically.",
      "The rarer your correct answer, the deeper you sink. A reduction formula beats integration by parts; a Poisson distribution beats a normal one. Rare answers in a row build a chain multiplier.",
      "After seven prompts, see what everyone else said, then post your depth to the A-level leaderboard (today, this week or all-time) and try to beat it.",
    ],
    whoFor: [
      ["A-level students", "revision that rewards breadth: more methods, more identities, more distributions than the first one that comes to mind."],
      ["Teachers", "a ready-made starter or plenary for Year 12 and 13. Class mode removes the timer and makes the text bigger for the board."],
      ["Further maths and beyond", "the deepest answers reach into further maths and university topics, so there's always further to dive."],
    ],
    faq: [
      ["How is this different from Deep Dive?", "Same game and scoring, different prompts and leaderboard. <a href=\"/deep-dive/\">Deep Dive</a> is a daily mix of numbers in films, songs, places and history plus two maths prompts. The A-level dive is all A-level maths, with a new set every time you play."],
      ["Which A-level topics does it cover?", "Pure maths (proof, functions, graphs, trigonometry, sequences and series, logs and exponentials, vectors, the binomial expansion, calculus and numerical methods), statistics (distributions, sampling, hypothesis testing, correlation) and mechanics (kinematics, forces, moments, units). Wildcard prompts dip into complex numbers and matrices from further maths."],
      ["Is it a daily game?", "No. Every A-level dive is a fresh set, so you can play as often as you like. For a daily game that's the same for everyone, play <a href=\"/deep-dive/\">Deep Dive</a> and the other <a href=\"/daily/\">daily puzzles</a>."],
      ["How is rarity decided?", "By the other players. Answers are saved anonymously, and once enough people have answered a prompt, your tier comes from how many gave the same answer. Until then, a built-in list ranks answers from obvious to obscure."],
      ["Are there GCSE and KS3 versions?", "Yes: <a href=\"/gcse-maths-krillion/\">GCSE Deep Dive</a> plays the same way with GCSE prompts on number, algebra, geometry and statistics, and <a href=\"/ks3-maths-krillion/\">KS3 Deep Dive</a> does the same for Years 7 to 9."],
      ["Is it free?", "Yes, free with nothing to sign up for. It works on phones, tablets, laptops and school Chromebooks. (Inspired by the game Krillion; this is an independent A-level maths version.)"],
    ],
  },
  {
    slug: "new-year-maths-quiz",
    view: "newyeardive",
    nav: "New Year Dive 2027 (New Year maths quiz)",
    title: "New Year Maths Quiz 2027 — Free 2027 Maths Starter | SpinDecks",
    description:
      "A free New Year maths quiz about 2027: seven prompts on primes, powers, Roman numerals, leap years and what turns 30 and 50 this year. Any right answer scores, and the rarer it is, the deeper you dive. A ready-made starter for the first lesson back.",
    h1: "New Year Dive 2027: a maths quiz about the new year",
    hubDesc: "A New Year maths quiz about 2027: primes, powers, Roman numerals and leap years, where the rarer your right answer, the deeper you dive.",
    intro:
      "A New Year maths quiz built around 2027, the new year's number. 2027 is a prime number, it's MMXXVII in Roman numerals, and it sits just below 2048 = 2¹¹, so the seven prompts start there: “Name a prime-numbered year from 1900 to 2100”, “Name a factor of 2028”, “Name a leap year from 1900 to 2100”, “Name another year written with exactly seven Roman numerals”. Any correct answer scores, and the rarer it is, the deeper you dive. Every dive deals a new set, so a class can play it more than once in the first week back.",
    steps: [
      "Press Begin descent. Every New Year dive is a fresh set of seven prompts about 2027: two warm-ups, three middling ones and two tough ones.",
      "Type one answer for each prompt within 25 seconds. A wrong answer isn't punished: the clock keeps running, so try another. Number answers are checked exactly; for “what turns 30 this year”, a real answer our list doesn't have is checked automatically.",
      "The rarer your correct answer, the deeper you sink. Naming 1949 as a prime year beats naming 2027; naming 78 as a factor of 2028 beats naming 2. Rare answers in a row build a chain multiplier.",
      "After seven prompts, see what everyone else said, then post your depth to the New Year leaderboard and try to beat it.",
    ],
    whoFor: [
      ["Teachers", "a ready-made starter for the first maths lesson of 2027. Open <b>For teachers</b> for class mode: no timer and bigger text, so the class can argue over the rarest right answer. With a <a href=\"/class-leaderboard/\">class leaderboard</a>, pupils' best New Year dives show on the class board."],
      ["Students", "a quick way back into maths after the holidays: primes, factors, squares, powers and Roman numerals, all about the new year."],
      ["Families", "a New Year's Day quiz with no sign-up: take turns on one phone and see who dives deepest."],
    ],
    faq: [
      ["What's special about the number 2027?", "2027 is a prime number (the 307th), and 2027 and 2029 are twin primes. It's MMXXVII in Roman numerals and 11111101011 in binary. Its digits add up to 11. 2027 = 45² + 2, but it can't be made by adding two square numbers, because it leaves 3 when divided by 4. It has 365 days, and 1 January 2027 is a Friday; the only Friday the 13th of 2027 is in August."],
      ["Is 2027 a leap year?", "No. 2027 has 365 days. The next leap year is 2028. Century years are only leap years when they divide by 400, so 2000 was a leap year but 1900 and 2100 aren't."],
      ["What do the prompts cover?", "Primes and prime years, factors (2027 has only two, 2028 has eighteen), square and cube numbers, powers of 2, rearranging the digits of 2027, digit sums, Roman numerals, leap years, other ways to write 2027 (words, binary, standard form, calculations) and things that turn 30 or 50 in 2027."],
      ["Can I use it in class?", "Yes. Open <b>For teachers</b> in the game and start in class mode: no timer and bigger text. Pupils who've joined your <a href=\"/class-leaderboard/\">class leaderboard</a> appear on its New Year board. There's more on the <a href=\"/teachers/\">teachers' page</a>."],
      ["How is rarity decided?", "By the other players. Answers are saved anonymously, and once enough people have answered a prompt, your tier comes from how many gave the same answer. Until then, a built-in list ranks answers from obvious to obscure."],
      ["Is there a daily version?", "Yes: <a href=\"/deep-dive/\">Deep Dive</a> is the daily game, seven prompts about numbers that are the same for everyone each day. For maths only, try <a href=\"/ks3-maths-krillion/\">KS3</a>, <a href=\"/gcse-maths-krillion/\">GCSE</a> or <a href=\"/a-level-maths-krillion/\">A-level Deep Dive</a>."],
      ["Is it free?", "Yes, free with nothing to sign up for. It works on phones, tablets, laptops and school Chromebooks."],
    ],
  },
  {
slug: "maths-hivemind",
    view: "shoal",
    nav: "Shoal (maths Noillirk)",
    title: "Shoal (maths Noillirk) — Daily Maths Hivemind | SpinDecks",
    description:
      "A free Noillirk-style maths game: Noillirk for maths, and a daily hivemind. Seven quick questions, 25 seconds each (how many, pick a number, what comes next, name a shape, name a film with a number in it) where the most common answer wins. Think like the crowd, chain answers for a multiplier and grow your shoal. Daily leaderboard. No sign-up.",
    h1: "Shoal (maths Noillirk) — the most common answer wins",
    hubDesc: "The maths version of Noillirk: seven quick questions (numbers, shapes, riddles and pop culture with a number in it) where the answer most people would give scores most. Deep Dive in reverse.",
    intro:
      "Shoal is the maths version of <b>Noillirk</b>: a free daily <b>hivemind</b> game, and our <a href=\"/deep-dive/\">Deep Dive</a> turned upside down. You get seven questions that everybody has an answer to, with 25 seconds each: “how many…” questions, quick riddles and “pick a number” ones, shapes and measuring, and numbers in films, music and sport. <b>The more common your answer, the more fish you catch</b>: the answer most people would give is a Hivemind answer worth 1,000 fish, while one hardly anybody would give is a Lone fish worth just 50. After each question the top answers turn over, with what each was worth. Chain scoring answers for a multiplier of up to ×2.2 and grow a shoal of up to 9,520 fish. Everyone gets the same seven questions each day, so compare on the daily leaderboard, then play as many random games as you like. Deep Dive rewards the rarest answer, which makes it our maths Krillion; Shoal rewards the commonest, so if you came looking for a maths Noillirk, this is it.",
    steps: [
      "Press “Join the shoal”. The daily is seven questions, the same for everyone today; Random gives you fresh ones any time.",
      "You have 25 seconds for each. Type the answer you think most people would give and press Swim. If it isn't on our list we check it (the clock pauses); if it doesn't count, try a more common one, or Pass.",
      "Score by how common your answer is: Hivemind 1,000, Big shoal 800, Shoal 600, School 400, Stray 200, Lone fish 50. Scoring answers in a row build a chain multiplier.",
      "See the top answers and what they were worth after every question, then check today's leaderboard.",
    ],
    whoFor: [
      ["Teachers", "a fun, low-stakes starter: the class predicts the most popular answer, then you reveal it. Great for talking about the mode, survey data and why so many people pick 7."],
      ["Students", "a quick daily game where knowing how people think matters as much as knowing the answer."],
      ["Anyone", "a three-minute daily puzzle: the friendly opposite of a rarity game."],
    ],
    faq: [
      ["Is this the maths version of Noillirk?", "Yes. Shoal is an independent maths take on the idea behind Noillirk (Krillion backwards): instead of rewarding rare answers, the most common answer scores most. So if you searched for a maths Noillirk, Noillirk for maths, or a maths hivemind game, this is it. (Shoal isn't affiliated with Noillirk or Krillion.)"],
      ["How is the score worked out?", "By how common your answer is. Each question starts with our own list, sorted from the answer most people would give to the ones hardly anyone would. Once a question has 30 or more answers from players, their answers take over: the favourite is a Hivemind, one half as popular is a Big shoal, and so on. A Hivemind answer scores 1,000 fish, then Big shoal 800, Shoal 600, School 400, Stray 200 and Lone fish 50. Each scoring answer in a row adds 12% to a chain multiplier, up to ×2.2; a pass or running out of time breaks the chain. Seven Hivemind answers in a row make a shoal of 9,520 fish."],
      ["What kind of questions are there?", "Ones where everybody has an answer. They're all about numbers, maths or logic. Each day has two “how many…” or “what time…” questions, two quick riddles, sequences or “pick a number” ones, two about shapes, measuring, counting or chance, and one from films, music, TV or sport with a number in it. The right answer to a riddle isn't always the one most people give, and it's the most common one that scores."],
      ["What if my answer isn't recognised?", "If it isn't on our list, we pause the clock and check it. A sensible answer still scores, though an unlisted one is rarely what most people say, so it scores School at best until enough players agree with you. If it doesn't count, the clock runs on and you can try a more common answer. Spelling slips and different ways of saying the same thing are fine: “12”, “noon” and “midday” count as one answer."],
      ["How is it different from Deep Dive?", "They're mirror images. Deep Dive (our maths Krillion) rewards the rarest correct answer; Shoal (the maths Noillirk) rewards the most common. Each has questions of its own, so play both."],
      ["Can I play more than once a day?", "The daily counts once, so everyone's score is comparable. After that, Random shoal gives you seven more questions as often as you like (practice games don't post to the board)."],
      ["Is it free and private?", "Completely free, with no sign-up. Your nickname and score go on the leaderboard. Each answer the game accepts is saved without your nickname, so the crowd can set the scores; only totals are ever shown."],
    ],
  },
  {
    slug: "maths-daily-quiz",
    view: "axiomdaily",
    nav: "Axiom Daily (maths daily quiz)",
    title: "Maths Daily Quiz — Axiom Daily Equation Puzzle | SpinDecks",
    description:
      "A free maths daily quiz: finish a crossword of crossing equations using only the number and operator tiles in your tray, with a few decoys to dodge. New every day and the same for everyone, a warm-up on Monday and fiendish by Sunday, with a daily leaderboard. No sign-up.",
    h1: "Maths Daily Quiz: Axiom Daily, the equation crossword",
    hubDesc: "The maths daily quiz: a crossword of crossing equations. Finish it with the tiles in your tray so every sum is true.",
    intro:
      "Axiom Daily is a free <b>maths daily quiz</b> built like a crossword, except every word is a sum. Equations such as <b>6 × 4 = 24</b> run across and down the grid and cross each other, sharing a number where they meet. Some of the tiles are missing, and your tray holds exactly the tiles you need plus a few <b>decoys</b>. Tap a tile, then a gap, to place it. When a line is complete it turns green if it's true and red if it isn't (a red line is a slip). Fill every gap so that every equation works, and remember that a number on a crossing has to work both ways. Each daily is checked to have exactly one answer, so there's always a way to reason it out. Monday's grid is gentle (adding and taking away with small numbers); later in the week you get times and divide, bigger numbers and missing operators, and Sunday's is fiendish. It's the same grid for everyone, with a daily leaderboard, a spoiler-free result to share and unlimited practice grids at three levels. It takes a few minutes and makes a good number-fluency starter for a maths lesson.",
    steps: [
      "Press Play today's quiz. Look for the gap that's easiest to pin down: an equation with only one tile missing.",
      "Tap a tile in your tray, then tap the gap it belongs in (or tap the gap first). Tap a placed tile to send it back.",
      "A finished line turns green when it's true and red when it isn't. Watch the crossings, where one number sits in two equations.",
      "Fill every gap so every equation is true. Score up to 1000: fewer slips, fewer hints and a quicker time score more. Then check the leaderboard.",
    ],
    whoFor: [
      ["Students", "a quick daily workout in the four operations, inverse operations and number bonds, with a puzzle to crack rather than a list of sums."],
      ["Teachers", "a ready-made maths starter: put the daily grid on the board and solve it as a class, talking through which gap to fill first."],
      ["Anyone", "a satisfying five-minute number puzzle, the same for everyone, with a leaderboard and a streak to keep."],
    ],
    faq: [
      ["How do I play?", "Each line of tiles, across or down, is an equation, like 12 ÷ 3 = 4. Some tiles are missing. Tap a tile in your tray, then the gap you want it in (no dragging needed). Finish the grid so every equation is true. Number tiles only fit number gaps and operator tiles (+ − × ÷) only fit operator gaps."],
      ["What are decoys?", "Your tray always has a few more tiles than gaps. The spare ones are decoys: close to the real answers (one or ten out, say) so you can't just guess. Each daily is checked so that only one arrangement makes every equation true."],
      ["How is it scored?", "You start on 1000. Each slip (a finished line that isn't true) costs 50, each hint costs 100, and after the first 30 seconds you lose a point for every 2 seconds. The lowest score for a solved grid is 50. If you choose Show answer, the grid is revealed and scores 0."],
      ["Does it get harder through the week?", "Yes. Monday is the warm-up: four equations using adding, taking away and times up to 30, where every line has two gaps, so you have to pair tiles from the tray. The week adds divide, bigger numbers (up to 120), more equations, missing operators and more decoys. From Friday you'll need to reason across lines that cross, and Sunday has no easy way in. Every grid is checked by a solver to make sure it has exactly one answer and needs the right amount of thinking for its day."],
      ["Is it like Nerdle?", "Both are daily maths puzzles, but they work differently. In Nerdle you guess a hidden equation. In Axiom Daily you can see the whole grid and complete it with the tiles you're given, like a crossword of sums. It's an independent SpinDecks game, based on our Axiom equation board game."],
      ["Is it free?", "Completely free with no sign-up. Your streak stays in your browser; only your nickname, score and time go on the leaderboard."],
    ],
  },
  {
    slug: "maths-grid",
    view: "mathsgrid",
    nav: "Maths Grid",
    title: "Maths Grid — Free Daily 3×3 Number Puzzle | SpinDecks",
    description:
      "A free daily maths grid puzzle. Fill a 3×3 grid with numbers from 1 to 100 so every square fits its row rule and its column rule — prime, square, multiple of 7, factor of 60, digits add to 10 and more. 12 guesses, each number once, then see how rare your answers were. Like an immaculate grid for maths. No sign-up.",
    h1: "Maths Grid — the daily 3×3 number puzzle",
    hubDesc: "A daily 3×3 number grid: every square needs a number that fits its row rule and its column rule. Rare answers stand out.",
    intro:
      "Maths Grid is a free daily number puzzle, the same for everyone. Each row and each column has a rule — <b>Prime</b>, <b>Square number</b>, <b>Multiple of 7</b>, <b>Factor of 60</b>, <b>Digits add up to 10</b>, <b>Triangular number</b>, <b>Ends in 9</b>, <b>Exactly 4 factors</b> and dozens more — and every square needs a whole number from 1 to 100 that fits both its row and its column. You can only use each number once and you have 12 guesses, so a wrong number costs you. Every square has at least two answers, and many have lots: once you finish, the grid shows how rare your numbers were compared with everyone else who played today, plus the crowd's favourite for each square, so the obvious answer isn't always the best one. Grids are easier on Monday and trickier by Saturday, and you can play unlimited random practice grids. It's a quick, sharable starter for number properties: primes, factors, multiples, squares, cubes, digit sums and place value.",
    steps: [
      "Tap a square (or use the arrow keys). Its two rules show underneath, and you can tap any rule for a reminder of what it means.",
      "Type a number from 1 to 100 on the keypad or keyboard and press Enter. If it fits both rules it locks in; if not, you lose a guess and see which rule it broke.",
      "Fill all nine squares within 12 guesses. Each number can only be used once. 100 points a square, plus 100 for a perfect grid with no wrong guesses.",
      "When you finish, see how many players chose the same number for each square, your Originality score, and every possible answer. Then check the daily leaderboard.",
    ],
    whoFor: [
      ["Teachers", "a ready-made starter on number properties: put today's grid on the board and let the class argue about which numbers fit, then see how the rest of the country answered."],
      ["Students", "a daily puzzle that rewards knowing your primes, squares, factors and multiples, and finding the less obvious answer."],
      ["Anyone", "a five-minute number puzzle with a daily leaderboard."],
    ],
    faq: [
      ["What numbers can I use?", "Whole numbers from 1 to 100, each one once per grid. Every square has at least two numbers that fit, so there's always a way through."],
      ["How does scoring work?", "Each filled square is worth 100 points, and a perfect grid (all nine with no wrong guesses) earns a 100-point bonus, so the best possible score is 1000. Your Originality score is separate: for every square it measures how few other players picked the same number as you."],
      ["How is rarity worked out?", "When you finish today's grid, your nine numbers are posted with your score (no account, just a nickname). The grid then shows what share of today's other players chose the same number in each square. Unique answers show as “only you”, and tapping a square shows the crowd's favourite."],
      ["Is it the same grid for everyone?", "Yes. The daily grid is built from the date, so everyone gets the same rules each day and a new grid comes at midnight UK time. Grids are gentler early in the week and toughest on Sunday. Practice grids are random and don't count."],
      ["Is this like the immaculate grid, for maths?", "It's the same kind of 3×3 puzzle, where every square must satisfy its row and its column, built around number properties instead of sports or films. Maths Grid is an independent SpinDecks game."],
      ["Is it free and private?", "Completely free, with no sign-up. Your streak stays in your browser; only your nickname, score and the nine numbers you chose are shared, for the leaderboard and the rarity stats."],
    ],
  },
  {
    slug: "mystery-number",
    view: "locker",
    nav: "Davy's Locker (mystery number)",
    title: "Davy's Locker: Daily Number Puzzle Like Wordle | SpinDecks",
    description:
      "A free daily number puzzle for anyone who likes Wordle and maths. Pick a clue, guess the four-digit mystery number and open the locker in six goes. Same number for everyone, new every day. No sign-up.",
    h1: "Davy's Locker: the daily mystery number",
    hubDesc: "Find the four-digit number that opens the safe. Pick a maths clue before each guess: six goes, a new number every day.",
    intro:
      "Davy's Locker is a free daily number puzzle, the same for everyone. A safe is locked with a <b>four-digit mystery number</b> and you have <b>six goes</b> to open it. Before each go you turn over one of two maths clue cards (is it odd, which times table is it in, what do its digits add up to?), then you guess, and the dials show which digits are right and which are in the wrong place. Behind it is a panel of 9,000 lights, one for every number it could be, and you watch them go out as you close in. Every number means something, from a year everyone knows to a perfect square, and every locker has a treasure in it. If you're looking for a <b>maths Wordle</b> or a daily <b>number guessing game</b>, this is ours: a clue as well as colours, so it's more working out and less luck.",
    steps: [
      "Press “Open today's locker”, then pick one of the two clue cards. You don't get to see the other one.",
      "Guess a number from 1,000 to 9,999 that fits. Digits can repeat, and it never starts with 0.",
      "The dials show what's right: blue with a tick for the right place, yellow with arrows for a digit that's in the number but somewhere else, and dark for not in it.",
      "Pick another clue and guess again. You have six goes, and fewer goes score more.",
    ],
    whoFor: [
      ["Anyone who likes a daily puzzle", "about two minutes, one a day, with a streak to keep and a shelf of treasures to fill."],
      ["Teachers", "a good starter on the board: place value, factors, primes, square numbers and plenty of “how do you know?”. Practice lockers never run out."],
      ["Families", "take turns to pick the clue. Nobody needs to be fast, and the stories behind the numbers are for everyone."],
    ],
    faq: [
      ["Is this like Wordle with numbers?", "It's the same sort of idea: a hidden answer, six goes and colours that tell you how close you are. The difference is that you're finding a number, and you get a maths clue before every guess. Davy's Locker is our own game and isn't connected with Wordle or The New York Times."],
      ["What are the clue cards?", "Small facts about the number: odd or even, above or below 5,000, which times table it's in, its biggest digit, what its digits add up to, and more. They get more useful as you go. From the fifth go one of the two is the number's story."],
      ["What do the lights mean?", "There's one light for every number from 1,000 to 9,999. When a clue or a guess rules a number out, its light goes out, so you can see how much you've narrowed it down."],
      ["What if my guess can't be right?", "If a guess goes against something you've been told, you'll be told which clue it breaks before it costs you a go. You can still guess it if you want to."],
      ["How is it scored?", "1,000 points for opening it in one go, then 100 less for each extra go, down to 500 for the sixth. Ties on the leaderboard go to whoever took less time."],
      ["Is it the same for everyone?", "Yes, and there's a new one at midnight UK time. Practice lockers use other numbers, so they never give a day's answer away."],
      ["Is it free and private?", "Completely free, with no sign-up. Your streak and treasures stay in your browser unless you choose to save them; only your nickname, score, goes and time go on the leaderboard."],
    ],
  },
  {
    slug: "emoji-algebra",
    view: "emojialgebra",
    nav: "Emoji Algebra",
    title: "Emoji Algebra — Free Daily Fruit Maths Puzzle | SpinDecks",
    description:
      "Free daily emoji maths puzzles. Each picture stands for a number: work out what they're all worth from picture sums, balance scales, swaps, grids and number walls. Three puzzles a day, from easy to fiendish, with a daily leaderboard. No sign-up.",
    h1: "Emoji Algebra — the daily fruit maths puzzle",
    hubDesc: "Three picture puzzles a day: sums, balance scales, swaps, grids and number walls. Work out what each picture is worth.",
    intro:
      "Emoji Algebra is a free daily set of picture puzzles, the same for everyone. Each picture stands for a number (<b>🍎 + 🍎 = 10</b>, so an apple is worth 5), and you work out what they're all worth to answer the question. There are <b>three puzzles a day</b>, easy to hard, and they're not all sums: some days you balance scales, swap crabs for penguins, fill in a number wall or add up a grid of fruit. For printable practice, see our <a href='/emoji-maths-puzzles/'>emoji maths puzzles with answers</a>.",
    steps: [
      "Press “Play today's puzzles”. Look for the clue with only one kind of picture in it and start there.",
      "Use the boxes under the puzzle for your working. Nothing you type there is marked.",
      "Put your answer in the box with the question mark and press Check. You have three tries, and a wrong answer shows a hint.",
      "Do all three to see your score out of 1000, then check today's leaderboard.",
    ],
    whoFor: [
      ["Teachers", "a ready-made algebra starter: put today's puzzle on the board and let the class talk through how to find each picture. It's simultaneous equations and substitution, with pictures instead of letters."],
      ["Students", "practice at forming and solving equations, spotting what cancels out, and using the order of operations, without it feeling like a worksheet."],
      ["Anyone", "the kind of fruit puzzle that goes round on social media, with a fresh set every day and a daily leaderboard."],
    ],
    faq: [
      ["How do I solve an emoji maths puzzle?", "Start with a clue that has only one kind of picture: if three watermelons make 18, one is worth 6. Put that value into the next clue to find the next picture, and keep going. When every clue has two kinds in it, look at two of them together: if they only differ by one picture, the difference between them is what it's worth."],
      ["What kinds of puzzle are there?", "Picture sums, balance scales (take the same thing off both sides and it still balances), swaps (one jellyfish is worth two penguins…), grids where the rows and columns add up, and number walls where each brick adds up the two below it. The mix changes every day."],
      ["Why is the last one harder?", "You usually have to put two clues together to get started. Some have pictures in groups too (three strawberries in one picture count as three), and × comes before +, just like BIDMAS."],
      ["Is this algebra?", "Yes. Each picture is an unknown, and the clues are simultaneous equations. Swapping the pictures for x and y gives exactly the equations you'd solve in class, which makes it a friendly way in."],
      ["How is it scored?", "The three puzzles are worth 250, 350 and 400, so 1000 in all. Right first time scores the full amount, the second try 60% and the third 30%. A quick answer keeps all of its points, a slow one loses up to a fifth, and so does asking for a clue."],
      ["Is it the same for everyone?", "Yes. The daily puzzles are built from the date, so everyone gets the same three and new ones come at midnight UK time. Random practice sets are there for more."],
      ["Is it free and private?", "Completely free, with no sign-up. Your streak stays in your browser; only your nickname, score and time go on the leaderboard."],
    ],
  },
  {
    slug: "maths-1-percent-quiz",
    view: "percentile",
    nav: "Percentile (maths 1% Club)",
    title: "Percentile (maths 1% Club) — Daily Maths Quiz | SpinDecks",
    description:
      "A free 1% Club-style maths quiz every day. Eleven questions get harder, from the 90% question to the 1% question, and two wrong answers knock you out. See what percentage of today's players got each one right. Picture puzzles, logic, patterns, words and numbers. No sign-up.",
    h1: "Percentile (maths 1% Club) — the daily maths ladder",
    hubDesc: "A 1% Club-style daily maths quiz: 11 questions from the 90% question to the 1% question. Two misses and you're out.",
    intro:
      "Percentile is a free daily maths quiz in the style of <b>The 1% Club</b>. You climb a ladder of eleven questions that get steadily harder: the first is one about <b>90%</b> of people get right, then 80%, 70% and on down to 10%, 5% and finally the <b>1% question</b>. Your first miss costs 50 points; a second one, and you're out. You don't need a calculator or any specialist knowledge, just logic, patterns and number sense: the hard ones reward a clear head rather than hard sums. After every answer you see <b>what percentage of today's players got it right</b>, so you know exactly how you compare. Everyone gets the same ladder each day, so it's perfect for 1% Club-style maths questions in class, at home or with friends. Want more? Try our <a href='/maths-quiz-questions/'>33 1% Club-style maths questions with answers</a>.",
    steps: [
      "Press “Start today's ladder”. Question 1 is the 90% question; the badge shows which rung you're on.",
      "Type your answer (or tap an option) and lock it in before the timer runs out: 30 seconds a question, rising to 60 for the 1% question. You get one try at each, and you can pass on one question.",
      "Clear a question to climb to the next rung. Your first wrong answer (or running out of time) costs 50 points and you climb on; the second ends your run. Either way you see the answer with a short explanation, and you can still play the rest of the ladder for fun.",
      "See which club you made (the 20% club, the 5% club… or the 1%), what share of today's players got each question right, and the whole ladder with answers. Then check the daily leaderboard.",
    ],
    whoFor: [
      ["Teachers", "a ready-made 1% Club-style maths starter: put today's ladder on the board, let the class vote on each answer, then reveal what percentage of players got it right."],
      ["Students", "a daily workout in mental maths, sequences and problem solving that gets harder exactly as you get better."],
      ["Anyone", "a five-minute brain teaser with a daily leaderboard: can you make the 1%?"],
    ],
    faq: [
      ["Is this the 1% Club maths quiz?", "It's our own maths quiz in the style of The 1% Club: a ladder of questions from the 90% question down to the 1% question, where two wrong answers knock you out. Percentile is independent and isn't affiliated with or endorsed by The 1% Club, its makers or ITV. Every question is an original maths, logic or pattern puzzle, and there's a new ladder every day."],
      ["How are the percentages worked out?", "Each rung is pitched at roughly the share of people we'd expect to get it right: 90%, 80% and so on down to 5% and 1%. After you answer, you also see the real figure: the share of today's players who reached that question and got it right. Over time those real figures help us keep each question on the right rung."],
      ["What kind of questions are they?", "More than 200 kinds. There are picture puzzles (tangled strings, stacks of cubes, turned shapes, mirror clocks), logic (races, truth-tellers, prize boxes), codes and word puzzles, patterns and sequences, classic trick questions (the bat and the ball, the lily pads), and number questions. The top rungs have counting puzzles, such as how many squares are on a chessboard or how to get four people over a bridge. None needs a calculator."],
      ["How does scoring work?", "Every question you clear is worth 100 points, plus a speed bonus of up to 99 for the time you have left, so clearing one more question always beats answering faster. Your first miss takes 50 points off, and the second ends your run. You can pass on one question: it scores nothing, but you stay in. The best possible score is 1,199. Your club is the hardest question you got right: get the 10% question and you're in the 10% club."],
      ["Is it the same for everyone?", "Yes. The daily ladder is built from the date, so everyone gets the same eleven questions and a new ladder comes at midnight UK time. You get one go at the daily; after that, play as many random practice ladders as you like."],
      ["Is it free and private?", "Completely free, with no sign-up. Your nickname, your score and which questions you got right are shared, for the leaderboard and the “what percentage got it right” figures."],
    ],
  },
  {
    slug: "daily-angle",
    view: "angle",
    nav: "Daily Angle",
    title: "Daily Angle — Free Angle Guessing Game | SpinDecks",
    description:
      "A free daily angle game in four quick rounds: guess the angle in six tries, draw three angles by eye, pick the bigger angle as they get closer, then spot which of four lookalike angles is the one named. Same for everyone, up to 1000 points, daily leaderboard. No sign-up.",
    h1: "Daily Angle — guess, draw, compare and spot it",
    hubDesc: "Four quick angle rounds every day: guess it, draw it, pick the bigger one, then spot the right angle from four lookalikes.",
    intro:
      "Daily Angle is a free daily maths game in <b>four quick rounds</b>, the same for everyone. <b>Round 1 — Guess it:</b> you're shown an angle between two rays, tilted so you can't line it up with the screen, and you have six guesses to name it to the exact degree; each guess tells you how close you are (Cold to Scorching) and whether it's bigger or smaller. <b>Round 2 — Draw it:</b> make three target angles by dragging a ray, with no numbers on show — points for how close you get. <b>Round 3 — Which is bigger?:</b> five pairs of angles, each pair closer than the last, from 24° apart down to just 3°. <b>Round 4 — Spot it:</b> you're given a number, say 73°, and shown four angles that all look alike, each turned a different way: tap the one that's 73°. There are three sets (one acute, one obtuse, one reflex), and each set is closer together than the last, from 16° apart down to 7°. Angles run from 1° to 359°, so acute, obtuse and reflex angles all turn up. Score up to 1000 points, see how everyone did today, and play unlimited practice rounds.",
    steps: [
      "Round 1: type your guess in degrees and use the clues to hit the exact angle within six tries.",
      "Round 2: drag the dot to draw each target angle by eye (no numbers to count with), then lock it in.",
      "Round 3: tap the bigger of two angles — five times, as the gap shrinks.",
      "Round 4: spot which of four lookalike angles matches the number, three times, to finish your score out of 1000.",
    ],
    whoFor: [
      ["Students", "a quick daily workout for estimating, drawing and comparing angles: the angle sense that every exam question relies on."],
      ["Teachers", "a ready-made starter for estimating, drawing and comparing acute, obtuse and reflex angles."],
      ["Anyone", "a satisfying daily puzzle with a streak to keep and a leaderboard to climb."],
    ],
    faq: [
      ["How do I play?", "There are four short rounds: guess an angle in six tries, draw three angles by eye, pick the bigger angle five times, then spot the angle that matches a number from four lookalikes, three times."],
      ["What do the clues mean in round 1?", "Scorching means within 5°, Hot within 15°, Warm within 30°, Cool within 60° and Cold more than 60° away. The arrow tells you whether the angle is bigger or smaller than your guess."],
      ["How does round 4 work?", "You're told an angle, such as 73°, and shown four angles of the same type, each tilted differently so you can't just line them up. Tap the one that matches. The other three are close (16° apart in the first set, 10° in the second and just 7° in the last), and after each pick all four sizes are revealed so you can see how close you were."],
      ["How is it scored?", "Up to 1000 points: round 1 is worth up to 400 (fewer guesses score more), round 2 up to 100 per angle drawn, round 3 is 30 for each right pick, and round 4 is 50 for each angle you spot."],
      ["Is there a new puzzle every day?", "Yes — one set of rounds a day, the same for everyone, with a leaderboard and a chart of how everyone did. Practice mode deals unlimited random rounds."],
      ["Is it free?", "Completely free, with no sign-up. Your streak is stored in your browser."],
    ],
  },
  {
    slug: "maths-connections",
    view: "connections",
    nav: "Maths Connections",
    title: "Maths Connections — Free Daily Maths Grouping Puzzle | SpinDecks",
    description:
      "A free daily Connections puzzle with a maths twist. Sixteen tiles hide four groups of four: maths words, kinds of number, sums, and the numbers in films, music and sport. New every day, the same for everyone. No sign-up.",
    h1: "Maths Connections — the daily grouping puzzle",
    hubDesc: "A daily Connections puzzle with a maths twist: sort 16 tiles into 4 hidden groups before you make 4 mistakes.",
    intro:
      "Maths Connections is a free daily puzzle in the style of the New York Times' Connections, with a maths twist. Sixteen tiles hide four groups of four, and your job is to find them. Every link is about maths or numbers: types of average, square numbers, sums with the same answer, words hiding a number, or the numbers in films, music, money and sport. The catch is the traps: Mean, Mode, Range and Median look like a group, but each one might belong somewhere else. Pick four tiles and submit; get it right and the group locks in, coloured from the easiest (yellow) to the trickiest (purple). You get four mistakes, a “one away” nudge when three of your four are right, and one clue if you're stuck. There's a new puzzle every day, the same for everyone, plus practice puzzles whenever you like.",
    steps: [
      "Press Play and look over the sixteen tiles for things that go together.",
      "Tap four tiles that share a link (types of average, square numbers, words hiding a number…), then press Submit.",
      "A correct group locks in and is colour-coded by difficulty. Three-of-four gives you a “one away” hint.",
      "Find all four groups before you make four mistakes.",
    ],
    whoFor: [
      ["Students", "a quick daily brain-teaser that rewards spotting patterns and knowing your maths words."],
      ["Teachers", "a lively starter: one shared puzzle for the whole class each day, full of maths words with a second meaning."],
      ["Anyone", "numbers, wordplay, and the maths in films, music and sport, with a streak to keep up."],
    ],
    faq: [
      ["How do I play?", "You get sixteen tiles hiding four groups of four. Select four tiles you think belong together and press Submit. If all four are in the same hidden group, it locks in; if not, you lose one of your four lives. Find three groups and the last one is yours too. After two mistakes you can ask for a clue, which costs 100 points."],
      ["How are the groups decided?", "Every daily grid is made by hand. Every link is about maths or numbers. Some days are words, some are all numbers or sums, and some are the numbers in films, music, money and sport. There is only one way to place all sixteen tiles. Groups are colour-coded by difficulty, yellow (easiest) to purple (trickiest)."],
      ["Why do some tiles seem to fit two groups?", "That's the challenge. 36 is a square number and a multiple of 9; Pound is money and a weight. Look for the group with only four possible tiles and work from there: only one arrangement uses all sixteen."],
      ["Is there a new puzzle every day?", "Yes — a fresh puzzle each day, the same for everyone, so you can compare with friends or the class. There are practice puzzles too, whenever you want more."],
      ["Is it free?", "Completely free, with no sign-up, and it works offline once loaded. (Inspired by NYT Connections; this is an independent maths version.)"],
    ],
  },
  {
    slug: "maths-pips",
    view: "pips",
    nav: "Maths Pips",
    title: "Maths Pips — Free Daily Domino Puzzle with Maths Rules | SpinDecks",
    description:
      "A free daily domino-placement puzzle with a maths twist. Drop every domino onto an L, T, U, ring or cross-shaped board so each coloured region hits its rule — a sum, product, inequality, all-same, all-different, prime, square, multiple, mean or range. New puzzle every day. No sign-up.",
    h1: "Maths Pips — the daily domino puzzle",
    hubDesc: "A daily domino puzzle on shaped boards: fill it so every coloured region hits its rule — sums, products, primes, means and more.",
    intro:
      "Maths Pips is a free daily puzzle inspired by the New York Times' Pips, built for maths. You're given a set of dominoes and a board split into coloured regions, each stamped with a rule about the dots inside it: a target sum (=12), a product (×18), an inequality (<10, >8), all the same, all different, an even, odd, prime or square total, a multiple (÷3), a mean (avg 4) or a range. Boards come in all shapes — rectangles, L, T and U shapes, rings, crosses, diamonds — and grow through the week, from a gentle 8-square board on Monday to a 16–20 square board with pips up to 9 on Sunday. Your job is to place every domino so that each square is covered and every region's rule comes true at once. Pick a domino, turn it to rotate or flip it, and drop it onto the board; tap a placed domino to lift it out again. Regions glow green the moment they're satisfied, so you can feel your way to the solution. There's a fresh puzzle every day (the same for everyone) and unlimited random practice puzzles, plus a spoiler-free result you can share. Every puzzle is generated from a real hidden solution, so the dominoes you're given always fit — it's about finding where.",
    steps: [
      "Press Play. Read each coloured region's rule — the legend under the board explains every symbol.",
      "Pick a domino from the tray and use Turn to rotate or flip it.",
      "Tap an empty square to drop the domino across it and the next square along.",
      "Fill the whole board so every region's rule is satisfied.",
    ],
    whoFor: [
      ["Students", "a calm daily logic puzzle that sharpens addition, multiplication, primes, squares, mean and range."],
      ["Teachers", "a great starter on sums, products and inequalities — one shared puzzle for the class each day."],
      ["Anyone", "a satisfying maths twist on dominoes, with a daily streak to keep."],
    ],
    faq: [
      ["How do I play?", "Place all the dominoes on the board so that every square is covered and each coloured region obeys its rule. Pick a domino, press Turn to rotate or flip it, then tap an empty square to drop it across that square and the next. Tap a placed domino to pick it back up."],
      ["What do the region rules mean?", "Each coloured region shows a rule for the dots inside it: “=N” means they must total exactly N, “×N” multiply to N, “<N” / “>N” total under or over N, “all =” every pip the same, “all ≠” no two the same, “even”, “odd”, “prime” or “square” describe the total, “÷N” means the total is a multiple of N, “avg N” means the mean is N and “range N” means biggest minus smallest is N. A legend under the board lists the rules in today's puzzle, and a region glows green when its rule is met."],
      ["Why does the board change shape and size?", "Boards come in many shapes — L, T, U, H, plus, ring, steps, diamond and more — randomly turned and mirrored. Monday's board is small (8 squares) and each day gets a little bigger and trickier, up to 16–20 squares with pips from 0 to 9 on Sunday. Practice puzzles come in Small, Medium and Big."],
      ["Can I play with numbers instead of dots?", "Yes — press “Show numbers” (or “Show dots”) under the board to switch how the dominoes are drawn. Your choice is remembered."],
      ["Is every puzzle solvable?", "Yes. Each puzzle is built from a real hidden solution — a valid domino layout — and the rules are read straight off it, so the dominoes you're given always have at least one correct placement. There are no impossible puzzles."],
      ["Is there a new puzzle every day?", "Yes — a fresh puzzle each day, the same for everyone, plus unlimited random practice puzzles whenever you want more. Your progress on the daily is saved, so you can come back to it."],
      ["Is it free?", "Completely free, with no sign-up, and it works offline once loaded. (Inspired by NYT Pips; this is an independent maths version.)"],
    ],
  },
  {
    slug: "chess",
    view: "chess",
    nav: "Chess",
    title: "Chess — Play Free Chess vs Computer or 2 Players | SpinDecks",
    description:
      "Play free chess online — against the computer (easy, medium or hard) or two players on one screen, no sign-up. Full rules, every legal move highlighted. Add a clock for speed chess, or try Points Chess. Works offline.",
    h1: "Chess",
    hubDesc: "Play chess against the computer or a friend — all the real rules, every legal move highlighted. Add a clock for speed chess. No sign-up, works offline.",
    intro:
      "A clean, fast game of chess you can play right in your browser — against a built-in computer opponent or with a friend on one screen. Choose your strength (easy, medium or hard) and which colour you play, or pass the device back and forth for two players. It plays by all the real rules: castling, en passant and pawn promotion all work, and the game knows check, checkmate and stalemate. Tap one of your pieces and every legal move lights up, so beginners can learn as they play and no illegal move ever slips through. Add a <b>clock</b> for speed chess — 1-minute bullet, 3｜2, 5-minute blitz or 10｜5 — with a Fischer increment and flag detection. You can undo a move, flip the board, or switch on “flip each turn” for pass-and-play. A running move list keeps track of the game, and it all saves in your browser so you can pick a game back up later. Free, with no account, and it works offline once loaded. There's also <b>Points Chess</b> — a maths mode where every capture banks its piece value (pawn 1, knight and bishop 3, rook 5, queen 9) and the first to a target total wins, so every trade is a sum.",
    steps: [
      "Press Start game. Pick your opponent (computer or 2 players), game type and an optional clock.",
      "Tap one of your pieces — its legal moves light up — then tap a highlighted square to move.",
      "Castle by moving the king two squares; promote a pawn and pick the piece you want.",
      "Beat the computer, or pass the device to your opponent for 2-player.",
    ],
    whoFor: [
      ["Solo players", "play the computer at easy, medium or hard — a quick game whenever you want one, no opponent needed."],
      ["Two players", "a proper game of chess on one device, with the rules enforced so you can just play."],
      ["Speed-chess fans", "add a bullet or blitz clock with increment for fast, timed games."],
      ["Learners", "every legal move is shown, so it's a friendly way to learn how the pieces move and what's legal."],
    ],
    faq: [
      ["How do I move a piece?", "Tap one of your pieces and its legal moves are highlighted; tap a highlighted square to move there. Only legal moves are allowed, so you can't accidentally leave your king in check."],
      ["Does it support all the special moves?", "Yes — castling (move the king two squares towards a rook), en passant pawn captures, and pawn promotion (you choose the piece). Check, checkmate and stalemate are all detected, plus the 50-move and insufficient-material draws."],
      ["What is Points Chess?", "A maths twist on the game: instead of (only) checkmate, every capture banks that piece's value — pawn 1, knight and bishop 3, rook 5, queen 9 — and the first player to a target total (10, 15 or 20) wins. The running scores are shown live, so every trade becomes a quick sum: is giving up a bishop (3) to win a rook (5) worth it? Checkmate still wins instantly. It's a great way to learn piece values."],
      ["Can I play against the computer?", "Yes — pick “Computer” in the lobby and choose a strength (easy, medium or hard) and which colour you want. The bot plays legal, sensible chess — easy gives beginners a real chance, hard looks a few moves ahead. You can also play two-player pass-and-play on one screen."],
      ["Can I play speed chess with a clock?", "Yes — pick a clock in the lobby: 1-minute bullet, 3｜2, 5-minute blitz or 10｜5. Each side has its own timer with a Fischer increment added after every move, and if your flag falls you lose on time."],
      ["Can I undo or flip the board?", "Yes — Undo takes back moves one at a time (both your move and the computer's), Flip turns the board around, and “flip each turn” auto-rotates so the player to move always sees their side."],
      ["Is my game saved?", "Yes — the current game is saved in your browser, so you can close the tab and come back to it. There's no account and nothing leaves your device."],
      ["Is it free?", "Completely free, with no sign-up, and it works offline once loaded."],
    ],
  },
  {
    slug: "chess-puzzle",
    view: "chesspuzzle",
    nav: "Daily Chess Puzzle",
    title: "Daily Chess Puzzle — Free Tactic Every Day | SpinDecks",
    description:
      "A free daily chess puzzle from real games — the same for everyone, every day. Find the best move: checkmates, forks, pins and winning material. Easy on Monday, tough by Saturday, with a daily leaderboard and unlimited practice puzzles. No sign-up.",
    h1: "Daily Chess Puzzle",
    hubDesc: "A real chess tactic every day, the same for everyone — gentle on Monday, tough by Saturday. Find the best move and top the daily leaderboard.",
    intro:
      "A fresh chess puzzle every day — the same one for everyone, so you can compare with friends. Each puzzle is a real position from the <b>Lichess open puzzle database</b> (released into the public domain), picked for quality from puzzles played thousands of times. Your opponent has just moved and their move is highlighted: find the <b>best move</b>. Some days it's a checkmate, some days a fork, a pin, a skewer or simply winning a piece, and longer puzzles carry on — your opponent replies and you find the next move. You might be White or Black (your pieces are always at the bottom). Difficulty follows the week: <b>Monday is gentle (about 900), Saturday is tough (about 1900)</b> and Sunday sits in the middle. A wrong move costs a point but you can keep trying, and the fewer tries (and the faster) you solve it, the higher you land on the day's leaderboard. After solving you see the puzzle's themes, the full solution and its rating, and you can keep going with unlimited practice puzzles. There's a daily streak to keep up, and it's free with no account. Want a full game instead? Try <a href=\"/chess/\">Chess</a> — against the computer or a friend.",
    steps: [
      "Press Play today's puzzle. Your opponent's move is played and highlighted.",
      "Tap one of your pieces to light up its legal moves, then tap a square to move.",
      "Find the best move; if the line goes on, your opponent replies and you find the next one.",
      "Solve it in as few tries as you can, then try a practice puzzle.",
    ],
    whoFor: [
      ["Daily players", "a quick, satisfying brain-teaser every day — the same puzzle for everyone, with a leaderboard and a streak."],
      ["Improvers", "real tactics from real games, rated from beginner to club strength, with the themes named so you learn the patterns."],
      ["Teachers & clubs", "a ready daily starter for a chess club or a logic warm-up, easiest at the start of the week."],
    ],
    faq: [
      ["What's the daily chess puzzle?", "Each day everyone gets the same position from a real game. Your opponent has just moved; find the best move — a checkmate, a fork, a pin, or a move that wins material — and play out the rest of the line."],
      ["Where do the puzzles come from?", "From the Lichess open puzzle database, which Lichess releases into the public domain (CC0). We pick well-rated, popular puzzles and check every solution with our own chess engine."],
      ["How hard are they?", "It follows the week: Monday's puzzle is the gentlest (rated about 900), and each day gets harder up to Saturday (about 1900). Sunday is in the middle. The rating is shown before you start."],
      ["How is it scored?", "You start at 1000 points for the day. Each wrong move costs 200, with a small time penalty, and solving cleanly scores highest. Your score goes on the day's leaderboard, ranked by points then speed."],
      ["Can I play more than one?", "Yes — after the daily, tap Practice puzzle for as many extra puzzles as you like. They don't count for the leaderboard."],
      ["Do I need an account?", "No. Everyone can play and appear on the leaderboard under a name you choose — no sign-up needed."],
    ],
  },
  {
    slug: "codebreaker",
    view: "codebreaker",
    nav: "Codebreaker",
    title: "Maths Codebreaker — Free Worksheet & Quiz Generator | SpinDecks",
    description:
      "Make a codebreaker worksheet or an online quiz in seconds. Students solve questions and decode each answer into a letter to crack a hidden message — the message is never shown up front, so they can't guess the joke. Any topic (AI-written) or built-in maths, printable to A4 or playable online. Free, no sign-up.",
    h1: "Maths Codebreaker — worksheet & quiz generator",
    hubDesc: "Crack a hidden message by solving questions and decoding the answers. The message stays hidden until it's solved — no guessing. Built-in maths or any AI topic; print to A4 or play online.",
    intro:
      "A codebreaker built so students actually do the maths. Choose what the code should spell — type your own message, or pick a maths joke that's hidden whole (setup and punchline both go into the code, so knowing the gag doesn't help). Then choose the questions: built-in maths (times tables, addition, subtraction, multiplication, division or square numbers) generated locally with guaranteed-correct answers, or an AI-written set on ANY topic you type — the solar system, Roman numerals, World Cup facts — where the AI only uses whole-number answers. Every distinct letter gets a code number, each letter of the message gets its own question, and the clues are shuffled: pupils solve each one, decode its letter, and drop it into its numbered box to unjumble the message. There's no clue and no message on show, so there's nothing to guess. Print it to A4 for the class with a one-click teacher answer key, or switch to Play online — a quiz where the message assembles itself as each clue is cracked, and the player never sees it beforehand. Share a play link and pupils get the puzzle with the answer still hidden.",
    steps: [
      "Type the message to hide, or pick a maths joke (it's hidden whole, setup and punchline).",
      "Pick the questions: built-in maths, or type any topic and let AI write them. Set a difficulty.",
      "Press “Teacher worksheet” to print to A4, or “Play online” for a self-marking quiz.",
      "Pupils solve the shuffled clues, decode each letter, and reassemble the hidden message.",
    ],
    whoFor: [
      ["Teachers", "a starter, plenary or cover lesson that forces the working — no clue to guess from, a built-in answer key, and any topic you like."],
      ["Tutors", "targeted practice wrapped in a puzzle, on any subject, printable or on screen."],
      ["Anyone", "a proper code to crack — do the maths, unjumble the clues, reveal the message."],
    ],
    faq: [
      ["How does it stop pupils guessing the joke?", "The message is never shown and there's no clue printed. For jokes, the whole thing — setup and punchline — is hidden in the code, and the clues are shuffled, so the only way to read it is to solve every question, decode each letter, and put the letters back in order."],
      ["How does a codebreaker work?", "Each distinct letter is given a code number. Students work out each maths answer, use the code key to turn the number into a letter, then write each letter in its numbered box to reassemble the message. Because the answers are the code, they have to do the maths."],
      ["Can the questions be about any topic?", "Yes — switch to “AI topic” and type anything (the solar system, Roman numerals, a sports quiz). The AI writes short questions with whole-number answers, which is what the code needs. Built-in maths topics work offline with guaranteed-correct answers."],
      ["What's the difference between worksheet and play online?", "The worksheet is a printable A4 sheet with blank boxes and a teacher answer key. Play online is a quiz: pupils type answers, each correct one drops its letter into place, and the message assembles itself — without ever being shown first. You can share a play link so pupils get it with the answer hidden."],
      ["Is there an answer key?", "Yes — on the worksheet, “Show answers” reveals the full message and every question's answer for the teacher, and it's included if you print with it showing."],
      ["Is it free?", "Completely free, with no sign-up, and the maths topics work in your browser offline (AI topics need a connection)."],
    ],
  },
  {
    slug: "pairs",
    view: "pairs",
    nav: "Pairs",
    title: "Pairs — Free Classroom Matching & Memory Game | SpinDecks",
    description:
      "A match-the-answer memory game for the whiteboard. Flip cards to pair each question with its answer, solo or in two teams. Uses any question set. Free, no sign-up, works offline.",
    h1: "Pairs — classroom matching game",
    intro:
      "A memory-and-matching game for the whiteboard. Flip two cards to match each question with its answer — perfect for key terms, vocabulary and definitions. Play as a whole class or split into two teams, and it uses the same question sets as The BT Dojo.",
    steps: [
      "Pick a question set and how many pairs to play with.",
      "Choose whole-class or two-team mode, then press “Start”.",
      "Tap two cards to flip them — a question and its matching answer stay face-up.",
      "In team mode a match keeps your turn; a miss passes over. Most pairs wins.",
    ],
    whoFor: [
      ["Teachers", "a matching starter for terms and definitions, played as a class or as teams."],
      ["Tutors", "recall and pairing practice — vocabulary, translations, formulae."],
      ["Anyone", "a quick memory game on any topic."],
    ],
    faq: [
      ["Where do the questions come from?", "The same sets as The BT Dojo — built-in packs plus anything you make in the editor or generate with AI."],
      ["How are the cards matched?", "Each question card pairs with its answer card. Only questions with distinct answers are used, so there are no ambiguous duplicates on the board."],
      ["Can two teams play?", "Yes — switch to two-team mode. A match scores a point and keeps your turn; a miss passes to the other team."],
      ["Is it free and private?", "Completely free, with no sign-up, and your sets stay in your browser. It works offline once loaded."],
    ],
  },
  {
    slug: "bingo",
    view: "bingo",
    nav: "Bingo",
    title: "Classroom Bingo — Free Question Bingo Caller & Card Maker | SpinDecks",
    description:
      "Whole-class bingo for the whiteboard. You call the questions, students mark the answers on their cards. Print cards from any question set and reveal answers one at a time. Free, no sign-up, works offline.",
    h1: "Classroom bingo",
    intro:
      "Whole-class bingo built from your questions. Print a set of cards for the class (or have students fill a blank grid from the answer pool), then call questions one at a time — the class works out each answer and marks it off. First to a line or full house wins. It uses the same question sets as The BT Dojo.",
    steps: [
      "Pick a question set and a card size (3×3, 4×4 or 5×5).",
      "Print cards for the class, or show the answer pool so students fill their own grid.",
      "Press “Start calling”, read the question, then “Reveal answer” when the class is ready.",
      "Students mark the answer if it's on their card. Keep calling until someone shouts bingo.",
    ],
    whoFor: [
      ["Teachers", "a whole-class recap where everyone plays at once — times tables, vocabulary, key facts."],
      ["Tutors", "a relaxed group game that still drills recall."],
      ["Anyone", "quiz bingo for a club or family night on any topic."],
    ],
    faq: [
      ["Where do the questions come from?", "The same sets as The BT Dojo — built-in packs plus anything you make in the editor or generate with AI."],
      ["How do students get cards?", "Print a batch of randomly generated cards from the “Print cards” button, or show the answer pool on the board and have students copy any answers they like into a blank grid."],
      ["How does the caller work?", "It shows one question at a time. You reveal the answer when the class is ready, and each revealed answer is added to a “called” list so you can check a winning card."],
      ["Is it free and private?", "Completely free, with no sign-up, and your sets stay in your browser. It works offline once loaded."],
    ],
  },
  {
    slug: "class-quiz",
    view: "classquiz",
    nav: "Class quiz",
    title: "Class Quiz — Free Team Quiz Game for the Whiteboard | SpinDecks",
    description:
      "Run a team quiz on the whiteboard. Split the class into teams (from a saved wheel if you like), reveal each answer and tap the team that got it — scores keep themselves. Free, no sign-up, works offline.",
    h1: "Class quiz — team quiz game",
    intro:
      "A team quiz for the whole class, run from the board. Split students into teams — from one of your saved wheels or just numbered teams — then work through a question set. Reveal each answer, tap the team that got it, and the scoreboard updates itself. It uses the same question sets as The BT Dojo.",
    steps: [
      "Pick a question set, how many questions (4–10 for a quick starter, or all) and how many teams to play with.",
      "Optionally choose a saved class wheel — students are split into balanced teams automatically.",
      "Press “Start quiz”, read the question, then “Reveal answer”.",
      "Tap the team that got it right (or “No one”) and the score updates. Finish any time for the final standings.",
    ],
    whoFor: [
      ["Teachers", "a whole-class team quiz for recap or revision, with automatic scoring."],
      ["Tutors & clubs", "a group quiz where everyone's involved and the scores keep themselves."],
      ["Anyone", "a pub-style team quiz on any topic."],
    ],
    faq: [
      ["Where do the questions come from?", "The same sets as The BT Dojo — built-in packs (GCSE maths and “aiming for grade” sets included) plus anything you make in the editor or generate with AI."],
      ["Can I run a short starter?", "Yes — set “How many questions” to 4–10 for a quick starter quiz instead of the whole set (the rounds setting then splits those questions up as usual). SpinDecks Live has the same option for the devices game."],
      ["How are teams made?", "Choose a saved wheel and the class is split into balanced teams automatically (sizes differ by at most one), or just play with numbered teams. Re-shuffle before you start if you like."],
      ["How is scoring handled?", "After you reveal each answer, tap the team that got it right to add a point. The scoreboard is always on screen, and the final standings show at the end."],
      ["Is it free and private?", "Completely free, with no sign-up, and your sets stay in your browser. It works offline once loaded."],
    ],
  },
  {
    slug: "grid-claim",
    view: "gridclaim",
    nav: "Grid claim",
    title: "Grid Claim — Free Two-Team Connect Quiz Game | SpinDecks",
    description:
      "A two-team connect game for the whiteboard. Answer questions to claim tiles — one team joins left to right, the other top to bottom. First to bridge their sides wins. Free, no sign-up, works offline.",
    h1: "Grid claim — connect quiz game",
    intro:
      "A two-team strategy quiz for the board. Teams take turns answering to claim tiles on a grid: Team 1 tries to build an unbroken path from left to right, Team 2 from top to bottom. Answer correctly to claim a tile — and block your rivals' route. It uses the same question sets as The BT Dojo.",
    steps: [
      "Pick a question set and a grid size (4×4, 5×5 or 6×6).",
      "On your turn, tap an open tile and read the question that appears.",
      "Reveal the answer — if the team got it, claim the tile in your colour; a miss leaves it open and passes over.",
      "First team to connect their two sides wins. If the grid fills up, the most tiles wins.",
    ],
    whoFor: [
      ["Teachers", "a tactical whole-class team game where answering and blocking both matter."],
      ["Tutors & clubs", "a connect-four-meets-quiz for two teams on any topic."],
      ["Anyone", "a strategic quiz duel for revision or a games night."],
    ],
    faq: [
      ["Where do the questions come from?", "The same sets as The BT Dojo — built-in packs plus anything you make in the editor or generate with AI."],
      ["How do you win?", "Team 1 wins by connecting the left and right sides with their tiles; Team 2 by connecting top and bottom. If the whole grid is claimed with no path, whoever has the most tiles wins."],
      ["What happens on a wrong answer?", "The tile stays open and it becomes the other team's turn, so a miss can hand your rivals the tile you wanted."],
      ["Is it free and private?", "Completely free, with no sign-up, and your sets stay in your browser. It works offline once loaded."],
    ],
  },
  {
    slug: "countdown",
    view: "countdown",
    nav: "Countdown",
    title: "Countdown Game — Free Letters, Numbers & Conundrum | SpinDecks",
    description:
      "The classic letters, numbers and conundrum game for the whiteboard. Pick your letters, reach the target number, or crack the nine-letter conundrum — each with a 30-second clock. Free, no sign-up, works offline.",
    h1: "Countdown — letters, numbers & conundrum",
    intro:
      "The classic letters-and-numbers game as a classroom starter. In the letters round, choose vowels and consonants and make the longest word. In the numbers round, pick your six numbers and reach the target. Or crack the nine-letter conundrum. Each round has its own 30-second clock. A great warm-up — no question set needed.",
    steps: [
      "Choose a round: Letters, Numbers or Conundrum.",
      "Letters: tap Vowel or Consonant nine times, then start the 30-second clock and find the longest word.",
      "Numbers: choose how many large numbers, deal your six and a target, then race the clock to reach it.",
      "Conundrum: unscramble the nine-letter word before the clock runs out, then reveal the answer.",
    ],
    whoFor: [
      ["Teachers", "a quick literacy or numeracy starter that needs no set-up or content."],
      ["Tutors", "mental-maths and vocabulary practice with a bit of time pressure."],
      ["Anyone", "a solo or team brain-teaser in the style of the TV show."],
    ],
    faq: [
      ["Does it need a question set?", "No — Countdown is self-contained. It deals random letters, numbers and conundrums, so you can start straight away."],
      ["How are the letters and numbers chosen?", "Letters are drawn from weighted vowel and consonant pools like the show; numbers come from the four large tiles (25, 50, 75, 100) and two sets of 1–10, with a random three-digit target."],
      ["Does it check my word or solution?", "No — the class or teacher judges the best word or the closest number, just like the show. The clock and the puzzle are what it provides."],
      ["Is it free and private?", "Completely free, with no sign-up, and it works offline once loaded."],
    ],
  },
  {
    slug: "hangman",
    view: "hangman",
    nav: "Hangman",
    title: "Hangman — Free Classroom Word Guessing Game | SpinDecks",
    description:
      "The classic word-guessing game for the whiteboard. Pick a category for a random word or type your own secret word, then the class guesses letters. Free, no sign-up, works offline.",
    h1: "Hangman — classroom word game",
    intro:
      "The classic hangman word game, built for the whiteboard. Choose a category for a random word — animals, countries, science and more — or type your own secret word for the class, then guess letters one at a time before the drawing is complete. A quick, no-prep starter or time-filler.",
    steps: [
      "Pick a category, or choose “Type my own word” and enter a secret word (it's masked as you type).",
      "Press Start — the hidden word shows as blanks, with an on-screen A–Z keyboard.",
      "Tap a letter (or use your keyboard). Correct letters fill the blanks; wrong ones add to the drawing.",
      "Solve the word before six misses. Press “Change word” for another go.",
    ],
    whoFor: [
      ["Teachers", "a zero-prep starter or reward game — use a category or drop in this week's spellings or vocabulary."],
      ["Tutors", "spelling and vocabulary practice, one word at a time."],
      ["Anyone", "the word game everyone knows, on any screen."],
    ],
    faq: [
      ["Can I use my own words?", "Yes — choose “Type my own word” and enter a secret word or short phrase. It's masked while you type so the class can't peek, perfect for spellings or topic vocabulary."],
      ["What categories are included?", "Animals, countries, food, science, sport and space, each with a set of words picked at random."],
      ["How many wrong guesses are allowed?", "Six — the classic hangman figure is drawn one piece at a time, and the word is revealed if you run out."],
      ["Is it free and private?", "Completely free, with no sign-up, and it works offline once loaded."],
    ],
  },
  {
    slug: "noughts-and-crosses",
    view: "noughts",
    nav: "Noughts & crosses",
    title: "Noughts & Crosses — Free Online Tic-Tac-Toe | SpinDecks",
    description:
      "Play noughts and crosses (tic-tac-toe) on the whiteboard — two players, or one player against the computer. Running score, big clear board. Free, no sign-up, works offline.",
    h1: "Noughts & crosses",
    intro:
      "Noughts and crosses (tic-tac-toe) for the board. Play as two players taking turns, or one player against the computer — which plays a perfect game, so the best you can force is a draw. The board is big and clear for a classroom, and the running score keeps itself.",
    steps: [
      "Choose two players or “vs Computer”, then press Start.",
      "Tap a square to place your mark — crosses always go first.",
      "Get three in a row across, down or diagonally to win; the winning line lights up.",
      "Press “New round” to play again (the loser starts), or reset the scores any time.",
    ],
    whoFor: [
      ["Teachers", "a quick brain-break or reward game on the board — two students, or the class against the computer."],
      ["Families", "the classic pencil-and-paper game with no pencil and paper."],
      ["Anyone", "a 30-second game to settle who's right."],
    ],
    faq: [
      ["Can I play against the computer?", "Yes — switch to “vs Computer” and you play as crosses. The computer plays perfectly, so you can draw but never beat it — good for showing why the game is a draw with best play."],
      ["Does it keep score?", "Yes — wins for each side and draws are tallied and saved in your browser. Reset them any time."],
      ["Who goes first?", "Crosses always start a game; after each round the other side starts the next one."],
      ["Is it free and private?", "Completely free, with no sign-up, and it works offline once loaded."],
    ],
  },
  {
    slug: "lexicon",
    view: "lexicon",
    nav: "Lexicon",
    title: "Lexicon — Free Five-Letter Word Puzzle for the Classroom | SpinDecks",
    description:
      "Guess the five-letter word in six tries — a Wordle-style puzzle in the SpinDecks style. A daily word for everyone, endless practice, a maths-vocabulary mode with meanings, or set your own word for the class. Free, no sign-up, works offline.",
    h1: "Lexicon — five-letter word puzzle",
    intro:
      "Guess the hidden five-letter word in six tries. Each guess shows which letters are right and in the right place (green), in the word but misplaced (amber), or not in it at all (grey). Play today's word — the same for everyone, drawn from a bank of over 800 everyday and maths words so it won't repeat for years — keep a streak, practise endlessly, or type your own word for the class to solve. The <b>Maths words</b> mode picks from 100 maths terms (PRIME, RATIO, CHORD, PRISM, SURDS…) and shows what each one means when you finish, so it doubles as a vocabulary starter. Guesses must be real words, checked against a 6,700-word British English list.",
    steps: [
      "Choose a mode: today's word, practice, or set your own word for the class.",
      "Type a five-letter guess and press Enter (or use the on-screen keyboard).",
      "Read the colours — green is right, amber is in the word but misplaced, grey is out — and narrow it down.",
      "Solve it within six guesses. Today's word keeps a daily streak going.",
    ],
    whoFor: [
      ["Teachers", "a daily vocabulary and spelling starter — or set a topic word for the class to crack together."],
      ["Tutors", "letter patterns, spelling and reasoning practice, one puzzle at a time."],
      ["Anyone", "a quick daily word puzzle, no app or account needed."],
    ],
    faq: [
      ["Is it the same word for everyone each day?", "Yes — “today's word” is seeded from the date, so everyone gets the same puzzle each day. Solve it to keep your streak. Practice mode deals a fresh random word that doesn't affect your streak."],
      ["Can I set my own word for the class?", "Yes — choose “Set a word” and type a five-letter word (it's masked as you type). Great for topic vocabulary or a class challenge."],
      ["What do the colours mean?", "Green means the letter is correct and in the right place; amber means it's in the word but somewhere else; grey means it isn't in the word at all."],
      ["Is it free and private?", "Completely free, with no sign-up, and your streak stays in your browser. It works offline once loaded."],
    ],
  },
  {
    slug: "numberwang",
    view: "numberwang",
    nav: "Numberwang",
    title: "Numberwang — The Nonsense Maths Game for the Whiteboard | SpinDecks",
    description:
      "A gloriously silly maths game show for the classroom, an affectionate homage to the sketch. Take turns choosing a number and find out if it's Numberwang. Rotate the board! Free, no sign-up, works offline.",
    h1: "Numberwang — the nonsense maths game",
    intro:
      "The maths quiz that everyone loves to play — a light-hearted homage to the famous sketch. Two contestants, a board of numbers, and a host who decides what's Numberwang. Best not to ask how. A daft, no-prep bit of fun for the end of a lesson.",
    steps: [
      "Enter two contestants' names (optional) and how many Numberwangs win the game.",
      "Press “Let's play Numberwang!” — players take turns choosing a number on the board.",
      "The host announces whether it's Numberwang — on no logic at all, which is the point.",
      "Watch for “Rotate the board!” and “Wangernumb!”. First to the target is the champion.",
    ],
    whoFor: [
      ["Teachers", "a daft, no-stakes end-of-lesson treat that gets the whole class shouting numbers."],
      ["Fans of the sketch", "a playable tribute to the maths game show that makes no sense whatsoever."],
      ["Anyone", "a quick, silly two-player game for a bit of a laugh."],
    ],
    faq: [
      ["How is Numberwang decided?", "It isn't — that's the joke. The host's verdict is completely random, just like the sketch. There's no maths skill involved; it's pure nonsense and good fun."],
      ["Is this the official Numberwang?", "No — it's an original, unofficial homage made for a laugh. It doesn't use any material from the show; it just borrows the daft spirit of the sketch."],
      ["How many can play?", "Two contestants (or two teams calling out), racing to reach the target number of Numberwangs first."],
      ["Is it free and private?", "Completely free, with no sign-up, and it works offline once loaded."],
    ],
  },
  {
    slug: "maths-pirates",
    view: "pirates",
    nav: "Maths Pirates",
    title: "Pirate Game for Class — Grid Generator & Square Chooser | SpinDecks",
    description:
      "The classroom pirate game: a random square chooser for the board and a printable pirate game grid for every pupil, with gold and power-ups in a different place on each. Steal, bomb, swap and shield. Free, no sign-up, works offline.",
    h1: "Maths Pirates: the pirate game grid generator and square chooser",
    intro:
      "The classic pirate game for the whiteboard, with the grids and the square chooser done for you. Split the class into teams and take turns choosing squares on a shared grid to grab gold and power-ups — but bank it before a rival steals it! Steal, sink, bomb, swap, shield and mirror keep it tactical, and the scores keep themselves. Prefer the coordinates version? Print a unique treasure map for every pirate and call the squares from the board.",
    steps: [
      "Set the number of teams (and names), pick a grid size, then “Play on the board”.",
      "On your team's turn, click a square — or “Pick a random square” — to reveal gold or a power-up.",
      "Bank your gold to keep it safe; use Steal, Sink, Bomb, Swap and Gift on rivals, and hold a Shield or Mirror to defend.",
      "When the board's cleared, the most gold wins. Or use “Print maps” and the “Coordinate caller” for the print-and-play version.",
    ],
    whoFor: [
      ["Teachers", "a high-energy team game that rewards a bit of strategy — great as a reward or revision wrap-up."],
      ["Tutors", "practise coordinates and mental addition with a game everyone wants to win."],
      ["Anyone", "a tactical pirate treasure game for a group."],
    ],
    faq: [
      ["How do you play the board game?", "Teams take turns choosing a square on the shared grid. Gold goes into your “unbanked” pot, which rivals can steal or sink — until you land a Bank square and make it safe. Highest total when the board is cleared wins."],
      ["What are the power-ups?", "Gold (200–5000), Double, Bank, Steal, Sink, Bomb (unblockable), Swap, Gift 1000, Shield (blocks an attack), Mirror (reflects it back), Mystic Ball, and answer-a-question-to-steal. A legend explains each one."],
      ["Can I still print maps?", "Yes — “Print maps” makes a unique treasure map for every pirate, and the “Coordinate caller” calls squares at random or by click for everyone to check on their own map."],
      ["Is it free and private?", "Completely free, with no sign-up, and it works offline once loaded."],
    ],
  },
  {
    slug: "christmas-treasure",
    view: "xmas",
    nav: "Christmas Treasure",
    title: "Christmas Treasure — Festive Coordinates Game | SpinDecks",
    description:
      "A festive coordinate-reading game for the whiteboard — the Christmas version of Maths Pirates. Print a unique Santa's map for every player, then call grid squares at random or by click. Presents and festive power-ups (snowballs, snow forts, the Grinch-grab) in a different arrangement on every map. Free, no sign-up, works offline.",
    h1: "Christmas Treasure — festive coordinates game",
    intro:
      "A Christmas twist on Maths Pirates. Split the class into teams and take turns choosing squares on a shared grid to collect presents and festive power-ups — but load them onto Santa's sleigh before a rival grabs them! Grinch-grab, freeze, snowball, swap, snow fort and icicle keep it tactical, and the scores keep themselves. Prefer the coordinates version? Print a unique Santa's map for every player and call the squares from the board.",
    steps: [
      "Set the number of teams (and names), pick a grid size, then “Play on the board”.",
      "On your team's turn, click a square — or “Pick a random square” — to reveal presents or a power-up.",
      "Load presents onto the sleigh to keep them safe; use Grab, Freeze, Snowball, Swap and Give on rivals, and hold a Snow fort or Icicle to defend.",
      "When the board's cleared, the most presents wins. Or use “Print maps” and the “Caller” for the print-and-play version.",
    ],
    whoFor: [
      ["Teachers", "a festive end-of-term team game that rewards a bit of strategy — perfect for the last week before the holidays."],
      ["Tutors", "practise coordinates and mental addition with a Christmas game everyone wants to win."],
      ["Anyone", "a tactical festive treasure game for a group."],
    ],
    faq: [
      ["How is this different from Maths Pirates?", "Same tactical coordinates game, reskinned for Christmas: gold becomes presents, banking becomes loading Santa's sleigh, and the power-ups get festive names and icons — the Grinch-grab, Freeze, a random Snowball, a Snow fort shield and an Icicle mirror. The question wheel asks Christmas trivia."],
      ["How do you play the board game?", "Teams take turns choosing a square on the shared grid. Presents go into your “undelivered” pile, which rivals can grab or freeze — until you land a Sleigh square and make them safe. Most presents when the board is cleared wins."],
      ["What are the power-ups?", "Presents (200–5000), Double, Sleigh (bank), Grab (steal), Freeze, Snowball (unblockable, random), Swap, Give 1000, Snow fort (blocks a raid), Icicle (reflects it back), Snow globe, and answer-a-question-to-grab. A legend explains each one."],
      ["Can I print maps?", "Yes — “Print maps” makes a unique Santa's map for every player, and the “Caller” calls squares at random or by click for everyone to check on their own map."],
      ["Is it free and private?", "Completely free, with no sign-up, and it works offline once loaded."],
    ],
  },
  {
    slug: "christmas-quiz",
    view: "xquiz",
    nav: "Christmas Quiz",
    title: "Christmas Quiz 2026 — Free Classroom & Family Quiz | SpinDecks",
    description:
      "A ready-to-run Christmas quiz in ten rounds — Christmas trivia, finish-the-lyric, guess the song, festive emoji films, puzzles, logic & riddles, guess the celebrity, pop culture, the year in news and general knowledge. Host it on the whiteboard with big question slides and one-click answers, swap-and-mark team scores at the end of each round, and print an answer key. Topical rounds refresh with AI so it's always up to date. Free, no sign-up.",
    h1: "Christmas Quiz 2026 — the whole-class festive quiz",
    intro:
      "A complete Christmas quiz you can run straight from the whiteboard. It comes in ten rounds — Christmas Crackers, Finish the Lyric, Guess the Song, Festive Emoji Films, Christmas Puzzles, Logic & Riddles, Guess the Celebrity, Pop Culture, The Year in News and General Knowledge — with a big question on screen and the answer one click away. The Christmas round mixes easy questions with a few tough ones for differentiation. Split the room into teams and, pub-quiz style, swap-and-mark at the end of each round: enter each team's round score once and the totals keep themselves, with a printable answer key for the host. Two rounds (Pop Culture and The Year in News) can be freshened with AI, so the quiz updates every year — this is the 2026 edition.",
    steps: [
      "Add team names if you want to keep score (optional), then press “Start the quiz”.",
      "Read each question off the screen; hit “Reveal answer” (or the space bar) when teams have answered.",
      "At the end of each round, swap answer sheets, mark them, and type each team's round score — totals update automatically.",
      "Use the ← → arrow keys to move between slides and rounds. On the Pop Culture and News rounds, hit “Freshen” for this year's questions.",
    ],
    whoFor: [
      ["Teachers", "an end-of-term quiz that's ready to go — no prep, big slides, swap-and-mark team scoring and a printable answer key."],
      ["Families", "a living-room Christmas quiz for all ages, with rounds everyone can join in."],
      ["Youth groups & offices", "a festive quiz night in minutes, refreshed for the current year."],
    ],
    faq: [
      ["What rounds are there?", "Ten: Christmas Crackers (trivia, with harder questions mixed in), Finish the Lyric, Guess the Song (audio-free clues), Festive Emoji Films, Christmas Puzzles (anagrams & riddles), Logic & Riddles (brain-teasers), Guess the Celebrity, Pop Culture, The Year in News, and General Knowledge."],
      ["How does scoring work?", "Pub-quiz style: teams answer a whole round, then you swap answer sheets and mark them, and enter each team's score for that round once (not after every question). The running totals and final standings keep themselves. Scoring is optional."],
      ["Can I do a photo 'Guess the Celebrity' round?", "Yes — tap “Celebrity photos” on the start screen and add your own pictures (we can't include famous faces ourselves for copyright). Each photo is automatically disguised with a Santa hat and sunglasses, and reveals the full picture on click. Photos are stored only on your device; if you add none, the round uses written clues."],
      ["How does it “update each year”?", "The hand-written rounds stay reliable, and the two topical rounds — Pop Culture and The Year in News — have a “Freshen” button that writes brand-new questions for the current year with AI (and caches them). So the 2026 edition can become the 2027 edition with a click."],
      ["How do I host it?", "Put it on the whiteboard or a shared screen. Each question shows large; press “Reveal answer” (or Space) for the answer, and the arrow keys move between slides. There's a printable answer key for the quizmaster."],
      ["Are the AI questions always right?", "The AI rounds are auto-generated and usually spot-on, but give them a quick read before the quiz — the built-in questions are hand-checked."],
      ["Is it free and private?", "Completely free, with no sign-up. The core quiz works offline; the “Freshen” buttons need an internet connection."],
    ],
  },
  {
    slug: "lobster-pots",
    view: "lobster",
    nav: "Lobster Pots",
    title: "Lobster Pots: Free Online Fishing Game | SpinDecks",
    description:
      "Run a lobster boat for ten days. Fish near the shore or risk the storms far out, beat four rival skippers, then spend your catch in a 3D village: hats, pets, a cottage. One Daily Catch a day. Free, no sign-up. A printable classroom version too.",
    h1: "Lobster Pots: the fishing game",
    ownHow: true, // the class version has its own rules, in its own fold
    // The game itself is at /lobster-pots/play/ (a Godot web export of the
    // Lobster Pots app, sharing its Daily Catch leaderboard). This page leads
    // with it; the print-and-play class version is folded underneath.
    hubDesc: "Outfish four rivals, then build up your village.",
    extraPaths: ["/lobster-pots/play/"],
    intro:
      "Lobster Pots is a free online fishing game. You have ten days, five pots and four rival skippers to beat, and one go a day. Each morning, look at the forecast and choose where to drop your pots: inshore is safe, midwater pays more, and offshore pays the most until a storm smashes your pots. Buy more pots, borrow from a shark if you dare, and finish worth more than anyone else. Then go ashore and spend your catch in the village.",
    steps: [
      "Check the forecast, then share your pots between inshore, midwater and offshore.",
      "Set sail. The weather is rolled on a dice, and you haul in whatever survived.",
      "Spend your money on more pots, and watch out for the evening's visitor.",
      "After ten days the richest skipper wins. Then it's ashore to the village, to spend your coins on hats, pets, boats and a house.",
      "There's one Daily Catch a day, and your score goes on the worldwide leaderboard.",
    ],
    whoFor: [
      ["Anyone", "a Daily Catch takes a few minutes, on a phone or a computer."],
      ["Families", "it's friendly, there's nothing to buy and no sign-up."],
      ["Teachers", "the printable version is a business maths game for a whole class: money, multiplication and risk."],
    ],
    faq: [
      ["Is Lobster Pots free?", "Yes, completely, with no sign-up. It runs in your browser, so there's nothing to install."],
      ["Can I carry on playing on another device?", "Yes. Sign in free with your email and your coins, village and medals come with you."],
      ["What is the Daily Catch?", "Ten days at sea against four rivals, and everyone gets one go a day. Your score goes on the day's worldwide leaderboard and adds up to 50 bonus points to your SpinDecks daily score."],
      ["What can you do in the village?", "Walk round a 3D fishing village and spend what you earned: hats, pets, boats, a cottage, and things for the whole village such as a big wheel. There are 17 medals too, and each one wins something to play with."],
      ["How do I play it with a class?", "Open “Play it with a class” on this page and print a log sheet for each fisher. Each day they split their pots between inshore and offshore, you roll the weather for everyone, and you draw the event cards: Biscoes Bank loans, Dodgy Dave's cheap pots, the Inspector's fines and more. The biggest balance wins."],
      ["How does the weather work in the class version?", "Each day the teacher rolls for the class: around 75% of days are lovely (inshore £1, offshore £6 a pot) and 25% are storms (inshore £3, but every offshore pot is destroyed)."],
    ],
  },
  {
    slug: "great-elf-game",
    view: "elf",
    nav: "Elf Game",
    title: "The Great Elf Game — Christmas Maths to Print | SpinDecks",
    description:
      "A print-and-play Christmas business maths game. Each company runs a Christmas-tree business over the 24 days of advent with a team of elves: send them to the Nearby Woods, the Faraway Forest or the Forest Far Beyond, survive the weather and dodge the Tax Man. The teacher rolls the weather and fires the event cards. Free, no sign-up, works offline.",
    h1: "The Great Elf Game — print-and-play Christmas game",
    hubDesc: "A free print-and-play Christmas maths game: run an elf Christmas-tree business through advent — a festive end-of-term favourite.",
    intro:
      "The Great Elf Game is a free, print-and-play Christmas maths game and a favourite end-of-term activity: run a Christmas-tree business through the 24 days of advent and end with the biggest running total. Each day, companies split their elves between the Nearby Woods (a safe £10 a tree), the risky Faraway Forest (£20 — but nothing in a blizzard) and, once the Mountain Pass opens, the Forest Far Beyond (£50 — but a blizzard loses those elves). The teacher rolls the daily weather, fires event cards — a Mutiny in the ranks, the Tax Man, the Christmas Lottery, buying extra elves off a truck or by drone — and can draw random surprise cards to shake things up. Biscoes Bank lends to anyone who loses all their elves. A festive context for money, multiplication and a bit of nerve.",
    steps: [
      "Set the days of advent and elves per company, then “Print accounts sheets” — one per company.",
      "Each day, companies split their elves between the three woods on their sheet, before the weather is rolled.",
      "On the teacher board, roll the weather for the class and fire the day's event card — the Tax Man, Mutiny, the Lottery and more.",
      "Work out each day's takings and keep a running total. Biggest total on Christmas Eve wins.",
    ],
    whoFor: [
      ["Teachers", "a rich, festive context for money, multiplication and risk — runs over a lesson or a series of December starters."],
      ["Tutors", "practise arithmetic and decision-making with a game that rewards planning."],
      ["Anyone", "a light business game with a Christmas theme for a group."],
    ],
    faq: [
      ["How does the weather work?", "Each day the teacher rolls a die for the class: 1–4 is a sunny day (Nearby £10, Faraway £20, Far Beyond £50 a tree) and 5–6 is a blizzard (Nearby still £10, but the Faraway Forest earns nothing and any elves in the Forest Far Beyond are lost). It's the core risk of the game."],
      ["When can I use the Forest Far Beyond?", "Not until the Mountain Pass opens — by default on day 17, and the board locks that column until then. Once it's open the Forest Far Beyond pays £50 a tree, but a blizzard loses every elf you sent there for the rest of the season."],
      ["Can I get more elves during the game?", "Yes — a lorry visits twice selling elves off the back of a truck at the regular £75 each. Once the Mountain Pass opens you can also have elves air-dropped by Amazon drone, but that express service costs double at £150 each."],
      ["What if I lose all my elves?", "Biscoes Bank lends emergency money on the board so you can buy more. Interest is 50% a day and the debt grows automatically as the days pass, so whatever's still owed at the end comes off your final total — borrow carefully."],
      ["What are the event and surprise cards?", "Scheduled events fire on a timetable: a Mutiny in the ranks, the Tax Man (pay 10% now or gamble on 20% later), the Grand Christmas Lottery, the Mountain Pass opening, and the truck and drone elf sales. On top of those, random surprise cards — a reindeer delivery boost, elf flu, a golden tree, frostbite and more — pop up on their own now and then as you roll the daily weather (and the teacher can draw one any time), to keep every game different."],
      ["Do I need to print anything?", "Yes — print an accounts sheet for each company. The teacher board has the weather roller, the event and surprise cards with their dice and calculators, and the bank ledger, so there's nothing to print for that."],
      ["Is it good for the end of the Christmas term?", "Yes — The Great Elf Game is built for exactly that: a festive, low-prep maths activity for the last weeks of the Christmas term. Print an accounts sheet per company, put the teacher board on the whiteboard, and a class can play it in a single lesson or as a run of December advent starters."],
      ["Is it free and private?", "Completely free, with no sign-up, and it works offline once loaded."],
    ],
  },
  {
    slug: "quiz-dash",
    view: "dash",
    nav: "Quiz Dash",
    title: "Quiz Dash — Geometry-Dash-Style AI Quiz Game | SpinDecks",
    description:
      "A solo quiz runner: pick times tables or any topic (maths is always correct), then jump and double-jump past spikes, crates, platforms and bars and answer the gates. Build a streak for shields and hearts, climb the levels, and post to a global leaderboard. Free, no sign-up.",
    h1: "Quiz Dash — a geometry-dash-style AI quiz runner",
    intro:
      "A fast, arcade-style way to revise. Pick a maths quick-pick (times tables, addition, division, squares…) or type any topic — “Year 8 fractions”, “the Tudors”, “the periodic table” — and the questions are generated for you. Then play: your character auto-runs, you tap or press Space to jump — and again in mid-air to double-jump — past spikes, crates, floating platforms and overhead bars, and every so often you hit a question gate. Pick the right answer to blast through and build a streak that earns shields and extra hearts; get it wrong, or hit a hazard, and you lose a heart. It ramps up hard: the speed keeps climbing level after level, the hazards pack in and cluster into double, triple and quadruple spikes, and on maths topics the questions get tougher as you go — bigger numbers, then two-step sums — so a deep run is a real test. Post your distance to a global high-score board.",
    steps: [
      "Tap a maths quick-pick for instant, always-correct questions, or type any topic and press “Generate & play”. Choose a difficulty — Chill, Normal or Hard.",
      "Jump with Space, a tap or a click — press again in the air to double-jump. Clear spikes, land on floating platforms (they refresh your double-jump), hop crates and duck under overhead bars.",
      "At each gate, choose the right answer to pass — a wrong answer or a hazard costs a heart. Build an answer streak for a shield (every 3) and an extra heart (every 5).",
      "Climb the levels as you go, beat your best distance, and add your run to the global leaderboard.",
    ],
    whoFor: [
      ["Students", "turn revision into a quick arcade run — any subject, any topic, with correct maths built in."],
      ["Teachers", "a lesson-end brain-break that's still on-topic, with times tables and arithmetic generated accurately in seconds."],
      ["Anyone", "a bite-sized quiz game you can pick up for one more go — and a high score to chase."],
    ],
    faq: [
      ["Where do the questions come from?", "Maths topics — times tables, addition, subtraction, division, square numbers, doubling and halving — are generated right in your browser, so the answers are always correct. Anything else is written for you by AI, and you can also play from any of your saved quiz sets, fully offline."],
      ["My times-tables questions had wrong answers — is that fixed?", "Yes. Arithmetic is now built locally with guaranteed-correct answers and sensible near-miss options, instead of relying on the AI writer, so a times-tables run is always accurate. Use a quick-pick like “Times tables”, or type something like “7 times table”."],
      ["How do the streaks and powerups work?", "Each correct answer builds your streak. Every third correct answer in a row earns a shield that absorbs the next hit; every fifth gives you an extra heart (up to five). A longer streak also scores more distance, so accuracy pays off."],
      ["What obstacles are there?", "Spikes to jump, solid crates you can leap over or land on top of, floating platforms you can jump up onto (they refresh your double-jump so you can chain hops), and overhead bars you mustn't jump into. Press jump a second time in the air to double-jump, which helps you reach high platforms and control your landings."],
      ["What are the levels and difficulty?", "Pick Chill, Normal or Hard to set the starting pace. From there the challenge keeps climbing rather than levelling off: every level accelerates you (by a growing amount), the hazard gaps keep tightening, and the clusters grow — double, then triple, then quadruple spikes — alongside crates, platforms and overhead bars. On maths topics the questions scale up too: the numbers get bigger and, deeper in, turn into two-step sums. The deep end is genuinely hard, so there's always a further best to chase."],
      ["Is there a leaderboard?", "Yes — a separate global high-score board for each difficulty (Chill, Normal and Hard), shown as tabs, so you only compete with runs on the same setting. Post with a name of your choice, no account needed. The boards also show on the start screen, and your own personal best at each level you've reached is tracked on your device per difficulty."],
      ["What happens if I get one wrong?", "A wrong answer resets your streak and costs a heart — unless you're holding a shield, which takes the hit instead. Spikes work the same way. Lose all your hearts and the run ends."],
      ["Is it free?", "Yes — free, with no sign-up. It runs in your browser."],
    ],
  },
  {
    slug: "class-clash",
    view: "clash",
    nav: "Reef Rivals",
    // Hidden from the site (nav, footer, homepage, sitemap) while it's being
    // reconsidered. The page still generates at /class-clash/ and all code stays,
    // so removing this flag brings it fully back.
    hidden: true,
    title: "Reef Rivals — Free Classroom Reward & Gamification Game | SpinDecks",
    description:
      "Gamify your lessons for free with an ocean twist. Award points for great work and behaviour, let each student level up a sea creature and buy gear, then end the lesson with a contest — a Current Race, a Reef Rumble or a Shipwreck Dive — where the stats and items they chose decide who wins. Stir up mischief between rivals and climb the Reef Legends hall of fame. Links to your class name lists. No sign-up, works offline.",
    h1: "Reef Rivals — gamify your classroom (ocean edition)",
    intro:
      "A fun, flexible way to reward good work and behaviour. Each student has a sea creature with five stats — Bite, Speed, Guile, Luck and Armour — and a kind (Shark, Dolphin, Octopus, Crab or Pufferfish). Award points at the board for great work, effort, behaviour, helping out and teamwork; students spend those points to level up their creature's stats and buy gear from the reef market (jagged jaws, swift fins, lucky pearls and more) — or spend them on mischief against a rival, like a crab snatch, an ink cloud or a jellyfish sting. Then, at the end of a lesson, run a contest — a Current Race, a Reef Rumble or a Shipwreck Dive — and the stats and items each creature invested in change their chances, with random events to keep every outcome a surprise. Winners earn bonus points and climb the Reef Legends hall of fame, which tracks wins and streaks all term. Pick a class from your saved Wheel of Names lists to play with your real students; progress is kept between lessons.",
    steps: [
      "Pick a class from your saved name lists (or add a few ad-hoc creatures) and dive into the reef.",
      "Award points for great work, effort and behaviour — tap a student and choose a reason and amount.",
      "Students spend points to level up their creature's stats, buy gear, or cause mischief against a rival.",
      "End the lesson with a contest — Current Race, Reef Rumble or Shipwreck Dive — where their choices decide who wins, with random events along the way.",
    ],
    whoFor: [
      ["Teachers", "a motivating, low-prep reward system — recognise good work and behaviour, and cash it in as an exciting end-of-lesson contest."],
      ["Tutors", "keep a group invested over weeks as their creatures grow stronger and climb the hall of fame."],
      ["Clubs", "a light, repeatable game that rewards taking part."],
    ],
    faq: [
      ["How do students earn points?", "You award them at the board for whatever you value — great work, effort, good behaviour, helping a classmate, teamwork or a bonus. Tap a creature, pick a reason and an amount (+1 to +5), and it's logged instantly, with an undo if you tap the wrong one. There's also a quick “+1 to all”."],
      ["What do they spend points on?", "Three things: levelling up their creature's five stats (one point each), buying gear from the reef market (permanent boosts like Jagged Jaws, or one-use items like Pearl Dust, a Conch Horn, a Sea Sponge or a Lucky Starfish), and mischief against rivals — pinch points with a Crab Snatch, knock a stat with an Ink Cloud, swap points with a Riptide Swap, or hide in the reef to block the next attack."],
      ["How do the contests work?", "At the end of a lesson you run a contest — the Current Race (Speed and Luck), the Reef Rumble (Bite and Armour) or the Shipwreck Dive (Luck and Guile) — or hit “Surprise me”. Each creature's score comes from the stats and items they invested in, plus randomness and one or two random events, so investing wisely matters but there's always a chance for an upset. Winners earn bonus points."],
      ["What is the Reef Legends hall of fame?", "A season-long scoreboard: every contest win is tracked, along with each creature's best win streak and the points they've earned all term, with a champion crowned and a title (from Minnow up to Leviathan). Start a new season any time to reset the standings while keeping everyone's points, stats and gear."],
      ["Why are the contests different each time?", "Each contest rewards different stats, and there are random events (and the occasional whole-class twist like High Tide or Small Fry's Day), so a creature built for racing won't automatically win a rumble — it pays to invest across the board, and every contest plays out differently."],
      ["Can I use my own class?", "Yes — make a wheel of your students' names in the Wheel of Names tool, then choose it as the roster here. Each class's creatures keep their points, stats, gear and hall-of-fame record between lessons, stored in your browser."],
      ["Is it free and private?", "Completely free, with no sign-up, and it works offline once loaded. All progress is saved only in your own browser."],
    ],
  },
  {
    slug: "axiom",
    view: "axiom",
    nav: "Axiom",
    title: "Axiom — Free 2–4 Player Equation Board Game | SpinDecks",
    description:
      "A 2–4 player equation board game for the classroom, pass-and-play on one screen — maths Scrabble. Lay up to two number/operation tiles a turn onto an 8×8 board; a line scores when it reads as a true equation or inequality. Use ×2, gift a score, draw, swap and skip. First to the target wins. Free, no sign-up, works offline.",
    h1: "Axiom — the equation board game",
    intro:
      "A tactical maths tile game for 2–4 players on one shared screen — think Scrabble with sums. Everyone holds five number cards (−5 to 12) and five operation/action cards, plus a free, unlimited equals. On your turn you lay up to two cards from your hand (and as many free = tiles as you like) into one row or column of the shared 8×8 board. When a line of tiles — across or down — reads as a true statement it scores and locks in your colour, and lines can cross like a crossword: an = line scores the value it equals, a true inequality scores “X” plus a little more the wider the gap, and a true ≠ scores 5. Power-ups come from the operations deck and are free to use — double your best line with ×2, gift a line’s score to a rival (perfect for dumping a negative on them), draw extra cards, swap an un-locked tile, or skip a player — with a Block to foil them. First to the target score, or the top score when nobody can move, wins.",
    steps: [
      "Set 2–4 players and names, pick a target score and the inequality score “X”, then start.",
      "On your turn, tap a card then tap a board square to place it — up to two of your cards a turn, plus any free = tiles, all in one row.",
      "When a line of tiles reads as a true equation or inequality it scores and locks. Build on earlier tiles over several turns to complete longer lines — every placement must work toward a real sum, so you can't leave a false equation or block with dead tiles.",
      "Power-ups (×2, Gift) and actions (Draw, Extra tile, Swap, Skip, Block) are free — they don't use up a placement. Keep going until someone hits the target, or no one can move and the top score wins.",
    ],
    whoFor: [
      ["Teachers", "a competitive arithmetic game for a small group or a maths club — negative numbers, operations and quick mental calculation, with real tactics."],
      ["Families", "a pass-and-play tile game that rewards sharp sums and cheeky card play."],
      ["Anyone", "a strategic numbers game you can pick up in minutes."],
    ],
    faq: [
      ["How do you score points?", "A line of tiles scores the moment it reads as a true statement. An = line scores the value both sides equal (which can be negative!); a true inequality (<, ≤, >, ≥) scores the “X” you set at the start plus a little more the wider the gap between the two sides (capped at X), so a bold 12 × 3 > 5 beats a safe 4 > 3; a true ≠ scores 5. Longer lines earn a bonus (+1 per tile past the minimum of five), completing more than one calculation in a single go earns +5 for each extra, and a ×2 doubles your best line that turn. Scored lines lock in your colour."],
      ["How many tiles can I place a turn?", "Up to two cards from your hand, plus as many free = tiles as you like, all in one row or one column. Power-ups and action cards are free and don't count towards the two. You build longer equations up over several turns, like Scrabble — and lines can run across or down and cross each other at a shared tile."],
      ["Where can I place tiles?", "Crossword-style: your tiles must connect to the tiles already on the board — unless it's the opening play, or every tile down is part of a completed sum, in which case you may start a fresh line anywhere. Two symbols can't sit next to each other, but two numbers can: side-by-side number tiles combine into one multi-digit number (3 then 5 is 35, −2 then 0 is −20), and a negative tile may only lead a number."],
      ["Can I just place tiles to block?", "No — that's the point of the rule. Every placement has to build toward or complete a genuine equation: you can't leave a false sum like 3 + 4 = 8 on the board, and you can't dump an inert clump of digits with no operation just to wall off squares. If you're stuck, Discard & redraw instead of blocking."],
      ["How are equations worked out?", "Strictly left to right — there's no BIDMAS/order-of-operations, so 2 + 3 × 4 is (2 + 3) × 4 = 20. Every line must use at least one of the four operations, so a bare comparison like 4 > 2 doesn't count."],
      ["Where do the cards come from?", "You draw back up to five number cards and five operation cards each turn. The operations deck mixes the four operations, the relation tiles (< ≤ > ≥ ≠) and the power-up/action cards — so a ×2, Gift, Swap, Skip or Block is only yours to use once you've drawn it."],
      ["What do the power-ups and actions do?", "×2 doubles your best scoring line this turn; Gift sends a line's score to another player (great for dumping a negative on a rival); Draw +1 draws a card; Extra tile lets you place one more tile; Swap exchanges an un-locked board tile with one from your hand; Delete removes an un-locked board tile outright (handy for wrecking a rival's half-built line); Skip skips a rival's next turn; Block cancels a Skip or Gift aimed at you. All are free to play."],
      ["How does it end?", "When a player reaches the target score (20, 30 or 50, chosen at the start), the board fills, or everyone passes a round — then the highest score wins."],
      ["Is it free and private?", "Completely free, with no sign-up, and it works offline once loaded. It's played pass-and-play on one shared screen."],
    ],
  },
];

// The hub (/) — not a tool, a landing page linking to everything.
export const HUB = {
  title: "SpinDecks: Free Daily Puzzles, Games & Quizzes",
  description:
    "Free daily puzzles, new every day and the same for everyone: Deep Dive, Shoal, Angle, Percentile and Connections. Plus games, quizzes, wheels and timers.",
  h1: "Free daily puzzles",
  intro:
    "New every day. Play any three. No\u00a0sign\u2011up.",
};

// Legal / info pages. Sole trader; contact via hello@spindecks.app.
export const PAGES = {
  privacy: {
    slug: "privacy",
    title: "Privacy Policy | SpinDecks",
    description: "How SpinDecks handles your data: your wheels, lists and scores stay in your browser, and Google Analytics counts visits only if you allow it.",
    h1: "Privacy policy",
  },
  terms: {
    slug: "terms",
    title: "Terms of Use | SpinDecks",
    description: "The simple terms for using SpinDecks — a free set of browser tools provided as-is.",
    h1: "Terms of use",
  },
  about: {
    slug: "about",
    title: "About SpinDecks | Free Creator & Classroom Tools",
    description: "What SpinDecks is, who it’s for, and the principles behind it: free, no accounts, works offline.",
    h1: "About SpinDecks",
  },
};

/* ---------- the American page ----------
   /math-krillion/ is Deep Dive for the US: the same game, daily and boards, with
   American wording. It and /deep-dive/ point to each other with hreflang, so
   Google can show each country its own. */
const DIVE = TOOLS.find((t) => t.slug === "deep-dive");
export const US_DIVE = {
  ...DIVE,
  slug: "math-krillion", base: "deep-dive", lang: "en-US",
  title: "Deep Dive (Math Krillion): Free Daily Math Game | SpinDecks",
  description:
    "The math version of Krillion, free in your browser. Seven questions a day, all about numbers: a movie with a number in its title, something there are seven of, a prime number. The rarer your right answer, the deeper you dive. No sign-up.",
  h1: "Deep Dive (math Krillion): the daily math rarity game",
  intro:
    "A quick, addictive numbers game in the style of Krillion. You get seven questions with 25 seconds each: “Name a film with a number in its title”, “Name something there are seven of”, “Name something shaped like a hexagon”, plus two math ones like “Name a 3D shape” or “Name a prime number”. Every question has lots of right answers, and that's the twist. The one everybody gives (101 Dalmatians, the days of the week, a honeycomb) barely gets you wet, while the ones hardly anyone thinks of sink you to the ocean floor. The daily starts easy and gets harder, and rare answers in a row build a multiplier.",
  steps: [
    "Press Begin descent for today's dive: the same seven questions for everyone. After that, Dive again deals you seven new ones.",
    "Type one answer to each question within 25 seconds (there's no clock on your very first one). A wrong answer isn't punished: the clock just keeps running, so try another. If you give a real answer our list doesn't have, it's checked automatically while the clock pauses.",
    "The rarer your right answer, the deeper you sink: from 100 m up to 1,000 m a question. After each one you see what everyone else said.",
    "After seven questions, see your final depth, post it to the leaderboard and challenge a friend to beat it.",
  ],
  whoFor: [
    ["Anyone", "a daily puzzle to play over coffee and argue about in the group chat."],
    ["Friends and family", "play live together with a phone each, or pass one phone round. The rarest answer wins."],
    ["Teachers", "a five-minute warm-up that pushes students past the first obvious answer. Class mode has no timer and bigger text."],
  ],
  faq: [
    ["Is this the math version of Krillion?", "Yes. Deep Dive is a free, independent take on the quiz game Krillion, built around numbers and math. The idea is the same: any right answer scores, and the rarer it is, the deeper you go. In the UK it's called the <a href=\"/deep-dive/\">maths Krillion</a>; it's the same game with the same daily questions and the same leaderboard."],
    ["Do I need to be good at math?", "No. Five of the seven questions are general knowledge and pop culture with a number or a shape in them: movies, songs, TV, sports, places and history. The other two are math, like a shape, a unit or a prime number, and lots of answers count."],
    ["How does scoring work?", "Every right answer lands in one of six tiers: Tiddler (100 m), Keeper (150 m), Good catch (300 m), Rare catch (600 m), Prize catch (850 m) and Sunken treasure (1,000 m). What counts as rare comes from what other players really answered. Scoring on questions in a row builds a multiplier of up to ×2.2."],
    ["When does the new daily come out?", "At midnight UTC, which is 7 pm Eastern and 4 pm Pacific in winter, and an hour later in summer. Everyone in the world gets the same seven questions."],
    ["Can I play more than once a day?", "Yes. Dive again deals you seven new questions, as often as you like, and <a href=\"/math-krillion/?endless=1\">Endless dive</a> is the unlimited version. New questions keep coming until you've missed three. It starts easy, then gets harder and quicker, and it has its own leaderboard."],
    ["Can I play with friends?", "Yes, two ways. In a <a href=\"/math-krillion/?room=1\">live room</a>, 2 to 8 of you play at the same time on your own phones: one person makes the room and the rest join with a four-letter code, a link or a QR code. Or <a href=\"/math-krillion/?party=1\">pass one phone around</a> with 2 to 6 players. Either way the answers come up together and the rarest one goes deepest."],
    ["Is there a version where the most common answer wins?", "Yes: <a href=\"/maths-hivemind/\">Shoal</a>, the math version of Noillirk. It's Deep Dive in reverse: the answer most people would give scores most."],
    ["Is it free?", "Completely free, with nothing to sign up for. It runs in the browser on phones, tablets, laptops and Chromebooks. (Inspired by the game Krillion; this is an independent math version.)"],
  ],
};
