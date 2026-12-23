// locale.js — American wording in the games for players in the Americas ("math",
// "color", "seasons" for "series"). Decided from the device's time zone, not its
// language: plenty of British browsers are set to US English. The /math-krillion/
// page (lang="en-US") always uses it. Only what's shown changes: prompts keep
// their original wording as keys, so everyone shares one crowd and one board.
const zone = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch { return ""; } })();
export const US = typeof document !== "undefined"
  && (document.documentElement.lang === "en-US" || /^(?:America|US|Canada)\/|^Pacific\/Honolulu$/.test(zone));

// Whole phrases first: prompts and examples that read oddly, or point to
// something an American wouldn't know.
const PHRASES = [
  ["more than ten series", "more than ten seasons"], ["Name a footballer famous for", "Name a soccer player famous for"],
  ["Name a football formation", "Name a soccer formation"], ["Name a road or motorway known by its number", "Name a road or highway known by its number"],
  ["Name a bank holiday or public holiday", "Name a public holiday"], ["Name a TV quiz or game show", "Name a TV game show or quiz show"],
  ["e.g. The Chase…", "e.g. Jeopardy!…"], ["e.g. the M25…", "e.g. Route 66…"], ["e.g. 999…", "e.g. 911…"], ["e.g. BBC One…", "e.g. ESPN2…"],
  ["e.g. a fiver, a grand…", "e.g. a buck, a grand…"], ["e.g. Doctor Who…", "e.g. The Simpsons…"], ["e.g. Winston Churchill…", "e.g. George Washington…"],
  ["e.g. beer…", "e.g. ice cream…"], ["e.g. the National Lottery…", "e.g. Powerball…"],
  ["on holiday for the sun", "on vacation for the sun"], ["Name a football club from anywhere", "Name a soccer club from anywhere"], ["Name a fizzy or soft drink", "Name a soda or soft drink"],
  ["Name a pudding or dessert", "Name a dessert"], ["Name a bank or building society", "Name a bank"], ["e.g. Barclays…", "e.g. Bank of America…"],
  ["the men's football World Cup", "the men's soccer World Cup"], ["e.g. a football match…", "e.g. a football game…"],
];
const WORDS = [
  [/(Trip )?\bMaths\b/g, (m, t) => (t ? m : "Math")], [/\bmaths\b/g, "math"], [/\bMATHS\b/g, "MATH"],
  [/\bcolour/g, "color"], [/^Colour/, "Color"], [/\bfavourite/g, "favorite"], [/^Favourite/, "Favorite"],
  [/\b(centi|milli|kilo|)metre(s?)\b/g, "$1meter$2"], [/^(Centi|Milli|Kilo|)metre(s?)\b/, "$1meter$2"], [/^Metre(s?)\b/, "Meter$1"],
  [/\b(milli|centi|)litre(s?)\b/g, "$1liter$2"], [/^Litre(s?)\b/, "Liter$1"],
  [/\bcentre\b/g, "center"], [/\bgrey\b/g, "gray"], [/\bjewellery\b/g, "jewelry"], [/\baluminium\b/g, "aluminum"], [/\baeroplane(s?)\b/g, "airplane$1"],
  [/\bper cent\b/g, "percent"], [/\bpractis(e|ing|ed)\b/g, (m, x) => "practic" + x], [/\b(recogn|organ|real|memor)is(e|ed|ing|es)\b/g, "$1iz$2"],
];
export function toUS(s) {
  let t = String(s);
  for (const [a, b] of PHRASES) if (t.includes(a)) t = t.split(a).join(b);
  for (const [re, b] of WORDS) t = t.replace(re, b);
  return t;
}
export const us = (s) => (US ? toUS(s) : s);

// Keep a game's panel in American wording as its screens are drawn. Players'
// names are left exactly as they typed them.
const SKIP = "input,textarea,script,style,.dd-bname,.lb-name,.cb-name,[data-asis]", ATTRS = ["placeholder", "aria-label", "title", "alt"];
const setText = (n) => { const v = n.nodeValue, w = toUS(v); if (w !== v) n.nodeValue = w; };
const setAttrs = (e) => ATTRS.forEach((a) => { const v = e.getAttribute(a); if (v) { const w = toUS(v); if (w !== v) e.setAttribute(a, w); } });
function sweep(node) {
  if (node.nodeType === 3) { if (!(node.parentElement && node.parentElement.closest(SKIP))) setText(node); return; }
  if (node.nodeType !== 1) return;
  if (node.matches("input,textarea")) { setAttrs(node); return; }
  if (node.closest(SKIP)) return;
  setAttrs(node);
  node.childNodes.forEach(sweep);
}
export function localise(roots) {
  if (!US) return;
  const mo = new MutationObserver((ms) => ms.forEach((m) => (m.type === "characterData" ? sweep(m.target) : m.addedNodes.forEach(sweep))));
  [...roots].forEach((r) => { sweep(r); mo.observe(r, { childList: true, subtree: true, characterData: true }); });
}
