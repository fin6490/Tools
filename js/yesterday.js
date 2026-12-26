// yesterday.js — "Yesterday's answers" for the Deep Dive and Shoal lobbies: the
// previous daily's prompts with what everyone said (from the shared answer log,
// via the dive_prompt_stats RPC), and the player's own answer if they played.
// A reason to come back: today's lobby settles yesterday's arguments.
import { el, escapeHtml } from "./quizkit.js?v=20261226i";
import { diveStats } from "./supa.js?v=20261226i";
import { track } from "./track.js?v=20261226i";
import { crowded, ifCrowd } from "./busy.js?v=20261226i";

const memo = new Map(); // key → Promise of stats, so re-drawing the lobby doesn't refetch
const plain = (s) => String(s || "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
const pct = (n, t) => (t ? Math.max(1, Math.round((100 * n) / t)) : 0);

// opts: { game, day, prompts: [{ text, pk }], mine: [{ d, k } | null] | null,
//         label: "dive" | "shoal", kick?, foot? }. kick/foot replace the
// "Yesterday's dive · #N" heading and the closing line (the archive uses them). mine[i].d is what the player typed, .k the
// same canonical key the answer log uses (so "101 dalmatians" finds its row).
export function renderYesterday(mount, { game, day, prompts, mine = null, label = "dive", kick = "", foot = "" } = {}) {
  if (!mount || !Array.isArray(prompts) || !prompts.length) return;
  const key = game + ":" + day;
  if (!memo.has(key)) memo.set(key, diveStats(prompts.map((p) => p.pk)).catch(() => ({})));
  const det = document.createElement("details");
  det.className = "yd";
  const sum = el("summary", "yd-sum", `<span class="yd-kick">${kick ? escapeHtml(kick) : `Yesterday's ${label === "shoal" ? "Shoal" : "dive"} · #${day}`}</span><span class="yd-ttl">See what everyone said</span><span class="yd-tease muted"></span>`);
  det.appendChild(sum);
  const body = el("div", "yd-body");
  det.appendChild(body);
  mount.appendChild(det);
  let opened = false;
  det.addEventListener("toggle", () => { if (det.open && !opened) { opened = true; track("yesterday_open", { game }); } });
  memo.get(key).then((st) => {
    if (!mount.isConnected) return;
    const rows = prompts.map((p, i) => ({ p, s: st && st[p.pk], me: mine ? mine[i] : null })).filter((r) => r.s && r.s.total >= 3 && Array.isArray(r.s.top) && r.s.top.length);
    if (!rows.length) { det.remove(); return; }
    const total = rows.reduce((a, r) => a + r.s.total, 0);
    const first = rows[0];
    sum.querySelector(".yd-tease").innerHTML = `“${escapeHtml(plain(first.p.text))}”: ${escapeHtml(String(first.s.top[0][1] || first.s.top[0][0]))} led with ${pct(first.s.top[0][2], first.s.total)}%.${crowded(total / rows.length) ? ` ${total.toLocaleString("en-GB")} answers in all.` : ""}`;
    body.innerHTML = "";
    rows.forEach(({ p, s, me }) => {
      const item = el("div", "yd-item");
      item.appendChild(el("p", "yd-q", escapeHtml(plain(p.text))));
      const top = s.top.slice(0, 3);
      const bars = el("div", "yd-bars");
      top.forEach(([ans, disp, n], j) => {
        const w = pct(n, s.total);
        bars.appendChild(el("div", "yd-bar" + (j === 0 ? " lead" : ""), `<span class="yd-fill" style="width:${w}%"></span><span class="yd-ans">${escapeHtml(String(disp || ans))}</span><span class="yd-pc">${w}%</span>`));
      });
      item.appendChild(bars);
      let meLine = "";
      if (me && me.d) {
        const hit = me.k ? s.top.find(([ans]) => ans === me.k) : null;
        const share = hit ? pct(hit[2], s.total) : 0;
        meLine = `You said <b>${escapeHtml(String(me.d))}</b>` + (hit ? (hit[2] <= 1 ? " · nobody else did" : ` · ${share}% said it too`) : " · hardly anyone else did");
      }
      const meta = [meLine, ifCrowd(s.total, (n) => `${n} answers`)].filter(Boolean).join(" · ");
      if (meta) item.appendChild(el("p", "yd-meta muted", meta));
      body.appendChild(item);
    });
    body.appendChild(el("p", "yd-foot muted", foot ? escapeHtml(foot) : label === "shoal" ? "The top answer scored most. Today's seven are waiting." : "The answers most people gave were the shallow ones. Today's dive is waiting."));
  });
}
