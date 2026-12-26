// puzzleboard.js — a shared daily leaderboard block for the puzzle games
// (Maths Connections, Maths Pips, Chess daily puzzle). No sign-in: every player
// auto-lands on the board under a display name they can edit. Reads/writes the
// public puzzle_scores table via supa.js. Renders into a mount element: a name
// row, the player's rank, and today's top list. Daily runs only are ranked;
// practice runs show the board read-only. Safe no-op when Supabase is off.
import { el, escapeHtml, shortList } from "./quizkit.js?v=20261226c";
import { friendTag, nameFriends } from "./leagues.js?v=20261226c";
import { QUIET, ifCrowd } from "./busy.js?v=20261226c";
import { enabled as supaEnabled, topPuzzleScores, submitPuzzleScore, puzzleRankPct, puzzlePlayPlace } from "./supa.js?v=20261226c";

const NAME_KEY = "spindeck.name";
const ADJ = ["Swift", "Clever", "Prime", "Golden", "Cosmic", "Brave", "Sharp", "Lucky", "Mega", "Quantum", "Nimble", "Bright", "Bold", "Rapid", "Sly", "Zen"];
const NOUN = ["Otter", "Falcon", "Comet", "Fox", "Panther", "Cipher", "Vector", "Raptor", "Badger", "Phoenix", "Lynx", "Sparrow", "Dragon", "Tiger", "Owl", "Wolf"];

// A stable per-browser display name, generated once and kept across games.
export function displayName() {
  try {
    let n = localStorage.getItem(NAME_KEY);
    if (!n) { n = ADJ[Math.floor(Math.random() * ADJ.length)] + " " + NOUN[Math.floor(Math.random() * NOUN.length)] + " " + (10 + Math.floor(Math.random() * 90)); localStorage.setItem(NAME_KEY, n); }
    return n;
  } catch { return "Anon"; }
}
function setName(n) { try { localStorage.setItem(NAME_KEY, String(n || "").trim().slice(0, 24) || "Anon"); } catch {} }

const fmtTime = (s) => { s = Math.max(0, Math.round(s || 0)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
const medal = (i) => (i + 1) + ".";

// Render the board into `mount`. opts: { game, day, score, secs, moves, practice,
// detail } — detail is a short extra column label per row builder (optional).
export async function renderPuzzleBoard(mount, opts) {
  const { game, day, score = 0, secs = 0, moves = 0, practice = false, preview = false, picks, onPosted } = opts || {};
  if (!mount) return;
  if (!supaEnabled) { mount.hidden = true; return; }
  mount.hidden = false;
  mount.innerHTML = "";
  const box = el("div", "lb");
  box.appendChild(el("p", "lb-ttl", "Today's leaderboard"));
  const body = el("div", "lb-body");
  box.appendChild(body);
  mount.appendChild(box);

  const submittedKey = `spindeck.lb.${game}.${day}`;
  const alreadySubmitted = () => { try { return localStorage.getItem(submittedKey) === "1"; } catch { return false; } };
  const markSubmitted = () => { try { localStorage.setItem(submittedKey, "1"); } catch {} };

  const list = el("div", "lb-list");
  const status = el("p", "lb-status muted");
  const nudge = el("p", "lb-nudge"); nudge.hidden = true;   // "you beat X%" percentile
  const early = el("p", "lb-early"); early.hidden = true;   // 1st/2nd/3rd to play today

  async function drawList() {
    const rows = await topPuzzleScores({ game, day, scope: "today", limit: 50 });
    list.innerHTML = "";
    if (preview) mount.hidden = !rows.length;   // no empty box on a start page
    if (!rows.length) { list.appendChild(el("p", "muted lb-empty", "Today's board is open.")); return; }
    const myName = displayName();
    rows.forEach((r, i) => {
      const mine = r.name === myName;
      const row = el("div", "lb-row" + (mine ? " me" : ""));
      row.innerHTML = `<span class="lb-rank">${medal(i)}</span><span class="lb-name" ${friendTag(r.device_id)}>${escapeHtml(r.name)}</span><span class="lb-score">${(+r.score || 0)} pts</span><span class="lb-secs">${fmtTime(r.secs)}</span>`;
      list.appendChild(row);
    });
    nameFriends(list).catch(() => {});
    if (preview) shortList(body, list, rows.length, 5);
  }

  async function drawRank() {
    const [rp, pl] = await Promise.all([
      puzzleRankPct({ game, score, day }),
      puzzlePlayPlace({ game, day }),
    ]);
    nudge.hidden = false;
    if (rp && rp.total >= 3) {
      nudge.innerHTML = rp.pct >= 50
        ? `🎉 You beat <b>${rp.pct}%</b> of today's ${ifCrowd(rp.total, (n) => `${n} `)}players!`
        : `You're ahead of <b>${rp.pct}%</b> of today's ${ifCrowd(rp.total, (n) => `${n} `)}players — keep climbing!`;
    } else {
      nudge.textContent = `You scored ${score} pts.`;
    }
    if (!QUIET && pl && pl.place >= 1 && pl.place <= 3) {
      early.hidden = false;
      early.textContent = pl.place === 1 ? "🥇 You were the 1st to play today!"
        : pl.place === 2 ? "🥈 You were the 2nd to play today!"
        : "🥉 You were the 3rd to play today!";
    }
  }

  // Read-only board: a pre-play lobby preview, or a practice run (not ranked).
  if (preview || practice) {
    if (practice) body.appendChild(el("p", "muted lb-note", "Practice runs aren't ranked — here's today's daily board:"));
    body.appendChild(list);
    await drawList();
    return;
  }

  // Name row (editable) + submit. Auto-submit once per day so everyone lands on
  // the board; changing the name posts an updated run.
  const nameRow = el("div", "lb-namerow");
  const label = el("span", "lb-namelbl", "Playing as");
  const input = el("input", "lb-nameinput"); input.type = "text"; input.maxLength = 24; input.value = displayName();
  const saveBtn = el("button", "btn ghost lb-save", "Save & post");
  nameRow.append(label, input, saveBtn);
  body.append(nameRow, early, nudge, status, list);

  // Once posted, the board keeps only your best entry (deduped server-side on
  // read), so re-posting can't flood it. We still lock the button after a
  // successful post to avoid pointless repeat rows — editing the name posts once more.
  function lockPosted(nm) {
    nameRow.innerHTML = "";
    nameRow.append(el("span", "lb-namelbl", "On the board as"), el("b", "lb-postedname", nm));
    const edit = el("button", "btn ghost lb-edit", "Change name");
    edit.addEventListener("click", () => { markUnsubmittedUI(); });
    nameRow.append(edit);
  }
  function markUnsubmittedUI() {
    nameRow.innerHTML = "";
    const input2 = el("input", "lb-nameinput"); input2.type = "text"; input2.maxLength = 24; input2.value = displayName();
    const save2 = el("button", "btn ghost lb-save", "Save & post");
    save2.addEventListener("click", () => post(input2, save2));
    nameRow.append(el("span", "lb-namelbl", "Playing as"), input2, save2);
  }

  async function post(inp, btn) {
    inp = inp || input; btn = btn || saveBtn;
    btn.disabled = true;
    const nm = (inp.value || "").trim().slice(0, 24) || displayName();
    setName(nm);
    try {
      await submitPuzzleScore({ game, name: nm, score, secs, moves, day, mode: "daily", picks });
      markSubmitted();
      if (onPosted) try { onPosted(); } catch {}
      await drawRank();
      await drawList();
      lockPosted(nm);
    } catch (e) {
      status.textContent = "Couldn't post your score — you can try again.";
      btn.disabled = false;
    }
  }
  saveBtn.addEventListener("click", () => post(input, saveBtn));

  await drawRank();
  await drawList();
  if (alreadySubmitted()) { lockPosted(displayName()); if (onPosted) try { onPosted(); } catch {} }
  else { post(input, saveBtn); } // auto-submit once per day so everyone lands on the board
}
