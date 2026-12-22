// art.js — drawn artwork shared by Deep Dive, Shoal and the daily strip, in
// place of emoji (which render differently on every phone and look clip-art).
//   SEA.*        illustrated sea creatures and props for the animated scenes
//   ico(name)    small one-colour icons that sit in text (colour via CSS)
//   badge(g, h)  a medal-style achievement badge around an icon
//   medal(n)     gold / silver / bronze place medals
//   gameIcon(id) the icon for each daily game
// Every SVG is aria-hidden: the words beside it carry the meaning.

const A = 'aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"';
const svg = (vb, w, h, inner, cls = "") => `<svg viewBox="${vb}" width="${w}" height="${h}" class="art${cls ? " " + cls : ""}" ${A}>${inner}</svg>`;
const eye = (x, y, r, ink = "#1b2233") => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="${ink}" stroke-opacity=".35" stroke-width="1"/><circle cx="${x + r * 0.22}" cy="${y + r * 0.12}" r="${r * 0.52}" fill="${ink}"/><circle cx="${x + r * 0.42}" cy="${y - r * 0.18}" r="${r * 0.2}" fill="#fff"/>`;
const dot = (x, y, r, ink = "#1b2233") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${ink}"/><circle cx="${x + r * 0.35}" cy="${y - r * 0.35}" r="${r * 0.35}" fill="#fff"/>`;

/* ---------- sea creatures & props ---------- */
function fish(body, fin, ink, stripes = false) {
  const st = `stroke="${ink}" stroke-width="2" stroke-linejoin="round"`;
  return svg("0 0 64 44", 44, 30,
    `<path d="M15 22 L3 9 Q8 22 3 35 Z" fill="${fin}" ${st}/>`
    + `<path d="M26 11 Q35 0 46 10 Z" fill="${fin}" ${st}/>`
    + `<path d="M29 32 Q35 42 42 32 Z" fill="${fin}" ${st}/>`
    + `<ellipse cx="35" cy="22" rx="22" ry="13" fill="${body}" ${st}/>`
    + (stripes ? `<path d="M29.5 9.8 Q25.5 22 29.5 34.2" fill="none" stroke="#fff" stroke-width="4.2"/><path d="M41 9.6 Q38 22 41 34.4" fill="none" stroke="#fff" stroke-width="3.6"/>` : "")
    + `<ellipse cx="37" cy="15" rx="10" ry="3" fill="#fff" opacity=".28"/>`
    + `<path d="M35 25 q7 3 2 9 q-4-3-2-9z" fill="${fin}" ${st}/>`
    + eye(47, 19, 4.4)
    + `<path d="M53.5 25.5 q2.2 1.6 4 0" fill="none" stroke="${ink}" stroke-width="1.6" stroke-linecap="round"/>`);
}
function puffer() {
  const ink = "#b9791c";
  let spikes = "";
  for (let a = -150; a <= 150; a += 22) {
    const r = (a * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
    spikes += `<path d="M${(30 + 15 * c).toFixed(1)} ${(24 + 15 * s).toFixed(1)} L${(30 + 21 * c).toFixed(1)} ${(24 + 21 * s).toFixed(1)}"/>`;
  }
  return svg("0 0 56 48", 40, 34,
    `<path d="M12 24 L2 15 Q6 24 2 33 Z" fill="#f2b53a" stroke="${ink}" stroke-width="2" stroke-linejoin="round"/>`
    + `<g stroke="${ink}" stroke-width="2.2" stroke-linecap="round">${spikes}</g>`
    + `<circle cx="30" cy="24" r="16" fill="#ffd25e" stroke="${ink}" stroke-width="2"/>`
    + `<path d="M17 30 Q30 43 43 30 Q30 37 17 30Z" fill="#fff3cf"/>`
    + `<g fill="#e2a23a" opacity=".7"><circle cx="24" cy="16" r="1.8"/><circle cx="30" cy="13" r="1.5"/><circle cx="21" cy="23" r="1.6"/></g>`
    + `<path d="M27 26 q7 1 5 8 q-6-2-5-8z" fill="#f2b53a" stroke="${ink}" stroke-width="1.6" stroke-linejoin="round"/>`
    + eye(38, 19, 5)
    + `<ellipse cx="45.5" cy="27" rx="2.2" ry="1.8" fill="${ink}"/>`);
}
function turtle() {
  const ink = "#2f6b3c", skin = "#7fcd83", st = `stroke="${ink}" stroke-width="2" stroke-linejoin="round"`;
  return svg("0 0 64 44", 48, 33,
    `<path d="M18 16 Q10 9 7 3 Q16 5 23 13Z" fill="#6cbf72" ${st}/><path d="M43 15 Q49 7 57 4 Q53 12 47 17Z" fill="#6cbf72" ${st}/>`
    + `<ellipse cx="54" cy="23" rx="8" ry="6.5" fill="${skin}" ${st}/>`
    + `<path d="M16 30 Q8 36 5 42 Q14 41 22 33Z" fill="${skin}" ${st}/><path d="M40 31 Q46 40 55 42 Q51 34 45 29Z" fill="${skin}" ${st}/>`
    + `<path d="M11 27 C11 13 21 6 31 6 C41 6 51 13 51 27 Z" fill="#3f8f5a" ${st}/>`
    + `<g fill="#58a874" stroke="${ink}" stroke-width="1.4" stroke-linejoin="round"><path d="M25 13 L31 9.5 L37 13 L37 20 L31 23.5 L25 20Z"/><path d="M15.5 24 L18 17 L23.5 19 L23.5 26Z"/><path d="M46.5 24 L44 17 L38.5 19 L38.5 26Z"/></g>`
    + `<path d="M9 27 H53 Q51 32 45 32 H17 Q11 32 9 27Z" fill="#d8b878" stroke="#8a6d3b" stroke-width="2" stroke-linejoin="round"/>`
    + dot(57, 21, 2) + `<path d="M58 25.5 q-2 1.5 -4 .5" fill="none" stroke="${ink}" stroke-width="1.4" stroke-linecap="round"/>`);
}
function dolphin() {
  const ink = "#3b6f9e", st = `stroke="${ink}" stroke-width="2" stroke-linejoin="round"`;
  return svg("0 0 80 44", 64, 35,
    `<path d="M38 13 C38 7 34 3 28 2 C31 6 32 10 31 14 Z" fill="#5b93c7" ${st}/>`
    + `<path d="M12 27 C8 23 4 21 1 22 C4 25 6 27 7 29 C5 32 3 35 4 38 C8 35 11 31 12 28 Z" fill="#5b93c7" ${st}/>`
    + `<path d="M10 27 C20 16 36 11 54 12 C63 12.5 69 15.5 71 19 L78 21.5 C77.5 24 74 25 69 24.5 C63 30.5 50 34 35 33 C24 32 16 30.5 10 27 Z" fill="#74acdf" ${st}/>`
    + `<path d="M22 30 C34 33 52 31.5 64 26.5 C56 29 40 30.5 22 30Z" fill="#dcefff"/>`
    + `<path d="M30 17 C38 13.5 48 13 56 14.5" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="2.5" stroke-linecap="round"/>`
    + `<path d="M45 29 C44 35 40 38.5 35 40 C37.5 36 39 33 39 30.5 Z" fill="#5b93c7" ${st}/>`
    + dot(61, 18.5, 2.3) + `<path d="M66 22.6 Q69 23.6 72 22.2" fill="none" stroke="${ink}" stroke-width="1.5" stroke-linecap="round"/>`);
}
function shark() {
  const ink = "#4f6273", st = `stroke="${ink}" stroke-width="2" stroke-linejoin="round"`;
  return svg("0 0 88 44", 70, 35,
    `<path d="M40 14 C40 9 39 5 37 1 C44 4 49 9 52 14 Z" fill="#7d93a7" ${st}/>`
    + `<path d="M14 24 C10 16 6 9 2 5 C5 12 6 19 6 24 C6 29 4 35 2 40 C7 35 11 30 14 26 Z" fill="#7d93a7" ${st}/>`
    + `<path d="M12 25 C22 16 40 12 58 13 C70 14 80 18 86 23 C80 27 70 30 58 31 C40 33 22 31 12 25 Z" fill="#93a8bb" ${st}/>`
    + `<path d="M30 29.5 C44 31.5 62 30.5 80 25.5 C68 28.5 50 30 30 29.5 Z" fill="#eef3f7"/>`
    + `<path d="M50 29 C47 36 42 40 36 42 C40 37 42 33 42 30 Z" fill="#7d93a7" ${st}/>`
    + `<g fill="none" stroke="${ink}" stroke-width="1.5" stroke-linecap="round"><path d="M63 18 q-1.5 4 0 8"/><path d="M66.5 18 q-1.5 4 0 8"/><path d="M70 18.5 q-1.4 3.5 0 7"/></g>`
    + dot(76, 19.5, 2) + `<path d="M75 26 Q79 27.2 83 25.4" fill="none" stroke="${ink}" stroke-width="1.5" stroke-linecap="round"/>`);
}
function jelly() {
  return svg("0 0 44 56", 34, 44,
    `<g fill="none" stroke="#c4a6ff" stroke-width="2.2" stroke-linecap="round"><path d="M11 26 q-4 7 0 13 t0 13"/><path d="M33 26 q4 7 0 13 t0 13"/><path d="M18 27 q4 7 0 13 t0 11"/><path d="M26 27 q-4 7 0 13 t0 11"/></g>`
    + `<path d="M19 26 q1 10 -2 17 q6-6 6-17z M25 26 q-1 10 2 17 q-6-6-6-17z" fill="#ead9ff" opacity=".85"/>`
    + `<path d="M4 26 C4 12 12 4 22 4 C32 4 40 12 40 26 C36 24 33 28 29 26 C26 28 22 25 18 27 C15 25 11 28 8 26 C7 26 5 27 4 26 Z" fill="#d9c2ff" fill-opacity=".95" stroke="#8a63d2" stroke-width="2" stroke-linejoin="round"/>`
    + `<path d="M11 15 C13 10 17 8 21 7.5" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".7"/>`
    + `<circle cx="17" cy="18" r="1.7" fill="#4a2f7a"/><circle cx="27" cy="18" r="1.7" fill="#4a2f7a"/><path d="M20 21.5 q2 1.5 4 0" fill="none" stroke="#4a2f7a" stroke-width="1.3" stroke-linecap="round"/>`);
}
function squid() {
  const ink = "#a83d3d", body = "#f07c7c";
  return svg("0 0 40 64", 30, 48,
    `<path d="M20 4 L4 15 L13 19 Z M20 4 L36 15 L27 19 Z" fill="#e36262" stroke="${ink}" stroke-width="2" stroke-linejoin="round"/>`
    + `<g fill="none" stroke-linecap="round"><g stroke="${ink}" stroke-width="5"><path d="M14 40 q-3 8 -1 14"/><path d="M18 41 q-1 9 0 15"/><path d="M22 41 q1 9 0 15"/><path d="M26 40 q3 8 1 14"/></g><g stroke="${body}" stroke-width="2.8"><path d="M14 40 q-3 8 -1 14"/><path d="M18 41 q-1 9 0 15"/><path d="M22 41 q1 9 0 15"/><path d="M26 40 q3 8 1 14"/></g><g stroke="${ink}" stroke-width="1.8"><path d="M12 39 q-8 10 -4 23"/><path d="M28 39 q8 10 4 23"/></g></g>`
    + `<path d="M20 4 C27 10 29 21 28 32 C27.5 37 25 41.5 20 41.5 C15 41.5 12.5 37 12 32 C11 21 13 10 20 4 Z" fill="${body}" stroke="${ink}" stroke-width="2"/>`
    + `<g fill="#cf5757" opacity=".7"><circle cx="18" cy="16" r="1.6"/><circle cx="23" cy="21" r="1.3"/><circle cx="17" cy="25" r="1.2"/></g>`
    + `<path d="M16 9 C17.5 7 19 6 20 5.5" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".5"/>`
    + eye(16, 33, 3) + eye(24, 33, 3));
}
function octopus() {
  const ink = "#b24f43", body = "#ef8a7a";
  const arms = `<path d="M17 29 C10 33 6 39 9 45 C11 48.5 14.5 47 13.5 44"/><path d="M22 32 C19 39 19 45 23 48.5"/><path d="M28 33 C28 40 29 45 33 48 C35 49.5 37.5 47.5 35.5 45.5"/><path d="M34 32 C38 38 43 41 47 40 C50.5 39 49.5 36 47 36.5"/><path d="M39 28 C45 29 50 26 51 21"/>`;
  return svg("0 0 56 52", 46, 43,
    `<g fill="none" stroke-linecap="round"><g stroke="${ink}" stroke-width="7.6">${arms}</g><g stroke="${body}" stroke-width="4.6">${arms}</g></g>`
    + `<path d="M28 4 C39 4 45 12 45 21 C45 29 39 34.5 28 34.5 C17 34.5 11 29 11 21 C11 12 17 4 28 4 Z" fill="${body}" stroke="${ink}" stroke-width="2"/>`
    + `<g fill="#da6a5c" opacity=".75"><circle cx="21" cy="11" r="2"/><circle cx="34" cy="10" r="1.6"/><circle cx="38" cy="15" r="1.3"/></g>`
    + `<path d="M17 13 C19 9 22 7.5 25 7" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".5"/>`
    + eye(22.5, 21, 4.2) + eye(33.5, 21, 4.2)
    + `<ellipse cx="16.5" cy="27" rx="3" ry="2" fill="#ff6f8e" opacity=".45"/><ellipse cx="39.5" cy="27" rx="3" ry="2" fill="#ff6f8e" opacity=".45"/>`
    + `<path d="M25 28.5 Q28 31 31 28.5" fill="none" stroke="${ink}" stroke-width="1.8" stroke-linecap="round"/>`);
}
function anchor() {
  const paths = `<circle cx="20" cy="7" r="4"/><path d="M20 11 V42"/><path d="M11 17 H29"/><path d="M5 30 C6 38 12 43 20 43 C28 43 34 38 35 30"/>`;
  return svg("0 0 40 48", 32, 38,
    `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><g stroke="#46576a" stroke-width="7.5">${paths}</g><g stroke="#a9bccd" stroke-width="4.2">${paths}</g></g>`
    + `<path d="M1.5 32 L5 24.5 L9.5 31.5 Z M38.5 32 L35 24.5 L30.5 31.5 Z" fill="#a9bccd" stroke="#46576a" stroke-width="1.8" stroke-linejoin="round"/>`
    + `<path d="M18.6 14 V38" stroke="#dbe6f0" stroke-width="1.2" opacity=".7"/>`);
}
function chest() {
  const ink = "#5e3d1f";
  return svg("0 0 48 40", 40, 33,
    `<ellipse cx="24" cy="16.5" rx="17" ry="4" fill="#ffe27a" opacity=".85"/>`
    + `<rect x="6" y="18" width="36" height="19" rx="2.5" fill="#a8743f" stroke="${ink}" stroke-width="2"/>`
    + `<path d="M6 16 V11 C6 5.5 14 3 24 3 C34 3 42 5.5 42 11 V16 Z" fill="#bd844c" stroke="${ink}" stroke-width="2" stroke-linejoin="round"/>`
    + `<rect x="6.5" y="15.5" width="35" height="3" fill="#ffd95a"/>`
    + `<path d="M14 4.4 V36.5 M34 4.4 V36.5" stroke="#f4c542" stroke-width="3"/>`
    + `<path d="M9 8 C13 6 18 5.4 23 5.3" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".35"/>`
    + `<rect x="21" y="15.5" width="6" height="7.5" rx="1.2" fill="#f4c542" stroke="#a7801c" stroke-width="1.2"/><circle cx="24" cy="19" r="1" fill="#7a5a10"/>`
    + `<g stroke="#a7801c" stroke-width="1"><circle cx="41" cy="36" r="3.4" fill="#ffd95a"/><circle cx="45" cy="38" r="2.6" fill="#f4c542"/></g>`);
}
function crab() {
  const ink = "#a93a24", body = "#f26b4f";
  const claw = `<path d="M9 2 C4 1.5 1 6 2.5 10.5 C4 14.5 10 15 12.5 11.5 L8.5 8.5 L12.5 5.5 C12 3.5 10.8 2.2 9 2Z" fill="${body}" stroke="${ink}" stroke-width="2" stroke-linejoin="round"/>`;
  return svg("0 0 56 40", 44, 32,
    `<g fill="none" stroke="${ink}" stroke-width="2.6" stroke-linecap="round"><path d="M15 26 l-8 3.5 M16 30 l-7 6 M18.5 33 l-5 6"/><path d="M41 26 l8 3.5 M40 30 l7 6 M37.5 33 l5 6"/></g>`
    + `<g fill="none" stroke-linecap="round"><g stroke="${ink}" stroke-width="6"><path d="M16 21 C11 19 9 16 8.5 12"/><path d="M40 21 C45 19 47 16 47.5 12"/></g><g stroke="${body}" stroke-width="3"><path d="M16 21 C11 19 9 16 8.5 12"/><path d="M40 21 C45 19 47 16 47.5 12"/></g></g>`
    + claw + `<g transform="translate(56 0) scale(-1 1)">${claw}</g>`
    + `<path d="M23 19 L22 12 M33 19 L34 12" stroke="${ink}" stroke-width="2.2" stroke-linecap="round"/>`
    + `<ellipse cx="28" cy="26" rx="15" ry="10" fill="${body}" stroke="${ink}" stroke-width="2"/>`
    + `<path d="M19 22 C22 19 26 18 30 18" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".4"/>`
    + eye(22, 10, 3.2) + eye(34, 10, 3.2)
    + `<path d="M25 29 Q28 31.5 31 29" fill="none" stroke="${ink}" stroke-width="1.7" stroke-linecap="round"/>`);
}
const eyes = () => svg("0 0 48 18", 44, 16,
  `<g fill="#fff6b0"><path d="M2 9 C6 2 16 2 20 9 C16 15 6 15 2 9Z"/><path d="M28 9 C32 2 42 2 46 9 C42 15 32 15 28 9Z"/></g><g fill="#2a1a00"><ellipse cx="11" cy="9" rx="1.8" ry="4.6"/><ellipse cx="37" cy="9" rx="1.8" ry="4.6"/></g>`);
const boat = () => svg("0 0 48 48", 44, 44,
  `<path d="M24 5 V34 H8 Z" fill="#fdfdfd" stroke="#8fa2b6" stroke-width="1.5" stroke-linejoin="round"/>`
  + `<path d="M27 9 L41 33 H27 Z" fill="#ffe1d6" stroke="#d99b85" stroke-width="1.5" stroke-linejoin="round"/>`
  + `<path d="M25.5 2 V36" stroke="#6b4a2f" stroke-width="2.2" stroke-linecap="round"/><path d="M25.5 2 L33 4.6 L25.5 7.2Z" fill="#e2574c"/>`
  + `<path d="M4 36 H44 L38 45 H11 Z" fill="#e2574c" stroke="#a7372d" stroke-width="2" stroke-linejoin="round"/>`
  + `<path d="M7.5 39.5 H40.5" stroke="#fff" stroke-width="1.8"/>`);
const gull = () => svg("0 0 40 20", 30, 15,
  `<path d="M2 8 C8 3 14 4 19 11 C24 4 30 3 38 8 C31 7 25 9 20 15 C15 9 9 7 2 8Z" fill="#fff" stroke="#55667a" stroke-width="1.6" stroke-linejoin="round"/>`);
const kelp = () => svg("0 0 30 64", 24, 52,
  `<g stroke="#2f7a3f" stroke-width="1.6" stroke-linejoin="round"><path d="M14 64 C10 52 18 44 13 32 C9 22 16 14 14 4 C20 12 17 22 20 32 C24 44 16 52 18 64Z" fill="#4fae5c"/><path d="M8 64 C5 56 10 50 7 42 C12 48 12 56 12 64Z" fill="#3f9a4d"/></g>`
  + `<path d="M15.5 58 C14.5 48 17.5 40 15.5 30" stroke="#8ad48f" stroke-width="1.4" fill="none" opacity=".7"/>`);
const coral = () => svg("0 0 48 40", 40, 33,
  `<path d="M22 40 V29 C22 23 16 21 14 15 C13 11 15 8 17 9 C19 10 18 14 20 17 C21 13 20 7 23 5 C26 4 27 8 25 12 C24 15 25 19 27 20 C29 16 31 10 34 11 C37 12 35 17 33 20 C31 23 28 26 27 31 V40 Z" fill="#ff8fa3" stroke="#c4506a" stroke-width="2" stroke-linejoin="round"/>`
  + `<g fill="#ffd0da"><circle cx="17" cy="12" r="1"/><circle cx="23.5" cy="8" r="1"/><circle cx="33.5" cy="14" r="1"/></g>`);
const shell = () => svg("0 0 40 36", 30, 27,
  `<path d="M20 4 C8 4 2 14 4 24 L14 32 H26 L36 24 C38 14 32 4 20 4Z" fill="#ffd9c2" stroke="#c98b6a" stroke-width="2" stroke-linejoin="round"/>`
  + `<g stroke="#c98b6a" stroke-width="1.5" fill="none"><path d="M20 6 V31"/><path d="M13 8 L16 31"/><path d="M27 8 L24 31"/><path d="M7 14 L12 30"/><path d="M33 14 L28 30"/></g>`
  + `<path d="M14 32 H26 L24 35 H16Z" fill="#f2b99a" stroke="#c98b6a" stroke-width="1.5" stroke-linejoin="round"/>`);
function sun() {
  let rays = "";
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); rays += `<path d="M${(24 + 15 * c).toFixed(1)} ${(24 + 15 * s).toFixed(1)} L${(24 + 21 * c).toFixed(1)} ${(24 + 21 * s).toFixed(1)}"/>`; }
  return svg("0 0 48 48", 40, 40, `<g stroke="#ffb830" stroke-width="3" stroke-linecap="round">${rays}</g><circle cx="24" cy="24" r="11" fill="#ffd23f" stroke="#f0a020" stroke-width="2"/>`);
}
const cloud = () => svg("0 0 64 32", 52, 26,
  `<path d="M14 28 C6 28 3 22 6 18 C8 14 13 13 16 15 C17 8 24 4 31 6 C36 2 46 4 48 11 C55 10 61 15 59 21 C58 26 54 28 50 28Z" fill="#fff" opacity=".92"/>`);

export const SEA = {
  clown: fish("#ff8a3d", "#f26a1b", "#a8410c", true),
  blue: fish("#4fb3ff", "#2f8fe0", "#1d5c99"),
  yellow: fish("#ffd23f", "#f2b01e", "#9a6b06"),
  pale: fish("#bfd4e6", "#9db6cc", "#4f6273"),
  puffer: puffer(), turtle: turtle(), dolphin: dolphin(), shark: shark(), jelly: jelly(), squid: squid(),
  octopus: octopus(), anchor: anchor(), chest: chest(), crab: crab(), eyes: eyes(), boat: boat(), gull: gull(),
  kelp: kelp(), coral: coral(), shell: shell(), sun: sun(), cloud: cloud(),
};

/* ---------- small icons (24×24, one colour = currentColor) ---------- */
const G = {
  flame: `<path d="M12 1.8c1.2 3.6 5.4 5.6 5.4 10.9A5.4 5.4 0 0 1 12 22.2a5.4 5.4 0 0 1-5.4-5.4c0-2.8 1.5-4.5 2.8-5.9.2 1.7 1 2.9 2.3 3.4-.5-3.4-.9-8.3.3-12.5z"/><path d="M12 22.2a2.8 2.8 0 0 1-2.8-2.8c0-1.6 1.2-2.6 2-3.6.3 1 .8 1.6 1.6 1.9.6-1 .6-2.1.3-3.4 1.4 1.1 1.7 3.1 1.7 4.9A2.8 2.8 0 0 1 12 22.2z" fill="#fff" fill-opacity=".45"/>`,
  bulb: `<path d="M12 1.8a7 7 0 0 0-4 12.8V17h8v-2.4A7 7 0 0 0 12 1.8z"/><path d="M9 18.4h6V20a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2z"/><path d="M9.3 6.2A4 4 0 0 1 12 5" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.6" stroke-linecap="round"/>`,
  flag: `<path d="M4.5 2h2v20h-2z"/><path fill-rule="evenodd" d="M7.5 3.2c3.2-1.6 5.2 1.6 8.4 0l3.6-1.2v10.2l-3.6 1.2c-3.2 1.6-5.2-1.6-8.4 0zM10 4.2v3.2l2.8.4V4.6zm2.8 3.6v3.4l2.9-.2V7.6zM10 10.9v2.4c1-.2 1.9 0 2.8.3v-3.1zm5.7-7.2v3.9l2.4-.6V2.9z"/>`,
  trophy: `<path d="M6.5 2.5h11V4h3.2v3.4a4.2 4.2 0 0 1-4.1 4.2 5.5 5.5 0 0 1-3.6 3.2V17h3.3v2.2H7.7V17H11v-2.2a5.5 5.5 0 0 1-3.6-3.2 4.2 4.2 0 0 1-4.1-4.2V4h3.2zm-1.2 3.4v1.5c0 1 .6 1.9 1.5 2.2a6 6 0 0 1-.3-1.8V5.9zm12.2 0v1.9c0 .6-.1 1.2-.3 1.8.9-.3 1.5-1.2 1.5-2.2V5.9z"/><path d="M6 20.2h12V22H6z"/>`,
  lock: `<path fill-rule="evenodd" d="M7 10V7a5 5 0 0 1 10 0v3h1a1.5 1.5 0 0 1 1.5 1.5v8.5A1.5 1.5 0 0 1 18 21.5H6A1.5 1.5 0 0 1 4.5 20v-8.5A1.5 1.5 0 0 1 6 10zm2.2 0h5.6V7a2.8 2.8 0 0 0-5.6 0zM12 13.5a1.6 1.6 0 0 0-.8 3v2h1.6v-2a1.6 1.6 0 0 0-.8-3z"/>`,
  unlock: `<path fill-rule="evenodd" d="M7 10V7a5 5 0 0 1 9.7-1.7l-2.1.8A2.8 2.8 0 0 0 9.2 7v3H18a1.5 1.5 0 0 1 1.5 1.5v8.5A1.5 1.5 0 0 1 18 21.5H6A1.5 1.5 0 0 1 4.5 20v-8.5A1.5 1.5 0 0 1 6 10zM12 13.5a1.6 1.6 0 0 0-.8 3v2h1.6v-2a1.6 1.6 0 0 0-.8-3z"/>`,
  key: `<path fill-rule="evenodd" d="M15 2.5a6.5 6.5 0 0 0-6.2 8.5L2.5 17.3v4.2h4.2v-2.2h2.2v-2.2h2.2l1.9-1.9A6.5 6.5 0 1 0 15 2.5zm1.8 3a1.8 1.8 0 1 1 0 3.6 1.8 1.8 0 0 1 0-3.6z"/>`,
  bell: `<path d="M12 22a2 2 0 0 0 2-2h-4a2 2 0 0 0 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4a1.5 1.5 0 0 0-3 0v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z"/>`,
  calendar: `<path fill-rule="evenodd" d="M7 2h2.2v2h5.6V2H17v2h2a2 2 0 0 1 2 2v13.5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2zM5.2 9v10.3h13.6V9z"/>`,
  sparkle: `<path d="M10 2.5c.8 5 2.6 6.8 7.6 7.6-5 .8-6.8 2.6-7.6 7.6-.8-5-2.6-6.8-7.6-7.6 5-.8 6.8-2.6 7.6-7.6z"/><path d="M18.5 13.5c.4 2.3 1.2 3.1 3.5 3.5-2.3.4-3.1 1.2-3.5 3.5-.4-2.3-1.2-3.1-3.5-3.5 2.3-.4 3.1-1.2 3.5-3.5z"/>`,
  phone: `<path fill-rule="evenodd" d="M8 1.5h8a2 2 0 0 1 2 2v17a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-17a2 2 0 0 1 2-2zm.2 3v13h7.6v-13zM12 18.8a1 1 0 1 0 0 2 1 1 0 0 0 0-2z"/>`,
  dice: `<path fill-rule="evenodd" d="M5.5 3h13A2.5 2.5 0 0 1 21 5.5v13a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 18.5v-13A2.5 2.5 0 0 1 5.5 3zM8 6.4a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2zm8 0a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2zm-4 4a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2zm-4 4a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2zm8 0a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2z"/>`,
  wave: `<path d="M3 11.5C3 7 6.6 4 11 4c2.7 0 4.8 1 6.2 2.7-2.9-.6-5.6.7-6.1 3.4 1.2-.9 3-1 4.4-.2-2.5.4-6.3 1.6-8.4 3.6-1.6-.4-3-1-4.1-2z"/><path d="M2 15c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2v3c-2.5 0-2.5-2-5-2s-2.5 2-5 2-2.5-2-5-2-2.5 2-5 2z"/>`,
  bubble: `<path fill-rule="evenodd" d="M9.5 3a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zm0 2a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9zM18 14.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zm0 1.8a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4zM19 3.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"/><path d="M6.5 8.5a3 3 0 0 1 2.4-2.1" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>`,
  mask: `<path fill-rule="evenodd" d="M2.5 9a3.5 3.5 0 0 1 3.5-3.5h10A3.5 3.5 0 0 1 19.5 9v3a3.5 3.5 0 0 1-3.5 3.5h-2.8L11 13.4 8.8 15.5H6A3.5 3.5 0 0 1 2.5 12zm3.3-1.3a1 1 0 0 0-1 1v3.1a1 1 0 0 0 1 1h3.4l.9-.9V7.7zm6.1 0v4.2l.9.9h3.4a1 1 0 0 0 1-1V8.7a1 1 0 0 0-1-1z"/><path d="M20.5 3h2v11.5a6 6 0 0 1-6 6H13v-2.2h3.5a3.8 3.8 0 0 0 3.8-3.8z"/>`,
  moon: `<path d="M15.5 2.5a9.5 9.5 0 1 0 6 16.6A8.2 8.2 0 0 1 15.5 2.5z"/>`,
  ship: `<path d="M2.5 14h19l-2.7 5.4a2 2 0 0 1-1.8 1.1H7a2 2 0 0 1-1.8-1.1z"/><path fill-rule="evenodd" d="M5.5 8.5h11l2 4.5h-15zm3 1.5v1.5h1.5V10zm3.5 0v1.5h1.5V10z"/><path d="M9 3.5h3.2v4H9z"/>`,
  squid: `<path fill-rule="evenodd" d="M12 1.5c3.2 2.1 5.2 5.7 5.2 9.3l2.4 2-2.8.6a6 6 0 0 1-1.8 2.5V22h-1.6v-5.3h-.9v5.8h-1.6v-5.8H10v5.3H8.4V16a6 6 0 0 1-1.8-2.5L3.8 13l2.4-2C6.2 7.2 8.6 3.6 12 1.5zM9.8 11a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4zm4.4 0a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4z"/>`,
  anchor: `<path fill-rule="evenodd" d="M12 1.5a2.6 2.6 0 0 1 1.1 5V9h3.2v2.1h-3.2v8.8c2.8-.4 4.9-2.4 5.5-5h-2.3l3.5-3.5L23.3 15H21c-.8 4.1-4.5 7.2-9 7.2S3.8 19.1 3 15H.7l3.5-3.5L7.7 15H5.4c.6 2.6 2.7 4.6 5.5 5v-8.9H7.7V9h3.2V6.5A2.6 2.6 0 0 1 12 1.5zm0 1.6a1 1 0 1 0 0 2 1 1 0 0 0 0-2z"/>`,
  octopus: `<path fill-rule="evenodd" d="M12 1.8a7 7 0 0 1 7 7c0 2-.8 3.8-2 5 .8 1.5 2.4 2.5 4.2 2.6v2.1c-2.5 0-4.6-1.3-5.7-3.2l-.4.3v5.6h-2.1v-5h-2v5H8.9v-5.6l-.4-.3C7.4 18.2 5.3 19.5 2.8 19.5v-2.1c1.8-.1 3.4-1.1 4.2-2.6-1.2-1.2-2-3-2-5a7 7 0 0 1 7-7zM9.4 8.4a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8zm5.2 0a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8z"/>`,
  down: `<path d="M10.9 2h2.2v11.6l3.4-3.4 1.6 1.6-6.1 6.1-6.1-6.1 1.6-1.6 3.4 3.4z"/><path d="M3 19.5h18V22H3z"/>`,
  pearl: `<path d="M1.5 13h21a10.5 9 0 0 1-21 0z"/><path fill-rule="evenodd" d="M12 3.6a4.4 4.4 0 1 1 0 8.8 4.4 4.4 0 0 1 0-8.8zm-1.6 1.9a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6z"/>`,
  gem: `<path d="M7 3h10l4.5 6.2L12 21.5 2.5 9.2z"/><path d="M2.5 9.2h19L17 3l-2 6.2-3 12.3-3-12.3L7 3z" fill="#fff" fill-opacity=".3"/>`,
  chain: `<g fill="none" stroke="currentColor" stroke-width="2.6"><rect x="1.8" y="8.2" width="12" height="7.6" rx="3.8" transform="rotate(-38 7.8 12)"/><rect x="10.2" y="8.2" width="12" height="7.6" rx="3.8" transform="rotate(-38 16.2 12)"/></g>`,
  check: `<path fill-rule="evenodd" d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm-1.5 13.9 6.6-6.6-1.6-1.6-5 5-2.6-2.6-1.6 1.6z"/>`,
  lobster: `<path d="M4.3 2.2C2.2 3.4 1.6 6.4 3.2 8.3c1.3 1.5 3.5 1.7 4.8.6L6 7.4l2.3-1.1C7.9 4 6.4 2.4 4.3 2.2zm15.4 0c2.1 1.2 2.7 4.2 1.1 6.1-1.3 1.5-3.5 1.7-4.8.6L18 7.4l-2.3-1.1c.4-2.3 1.9-3.9 4-4.1z"/><path d="M12 7.4c1.9 0 3 1.6 3 3.6 0 1.6-.6 2.8-1.4 3.5l.4 1.5-.6 1.5.4 1.4L16 21.8H8l2.2-2.9.4-1.4-.6-1.5.4-1.5C9.6 13.8 9 12.6 9 11c0-2 1.1-3.6 3-3.6z"/><path d="M7.4 8.6 9.6 10.4M16.6 8.6l-2.2 1.8M9.2 12.2l-3.4 1.4M9.4 14l-3 2.2M14.8 12.2l3.4 1.4M14.6 14l3 2.2M10.8 7.6C10 5 8.6 3.4 7.2 2.6M13.2 7.6c.8-2.6 2.2-4.2 3.6-5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>`,
  star: `<path d="m12 2 2.9 6.3 6.9.8-5.1 4.6 1.4 6.8L12 17.1l-6.1 3.4 1.4-6.8-5.1-4.6 6.9-.8z"/>`,
  medal: `<path d="M6 2h4.2l1.8 4.6L13.8 2H18l-3.6 7.4a6.6 6.6 0 1 1-4.8 0z" opacity=".55"/><path fill-rule="evenodd" d="M12 9a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13zm0 2.4 1.2 2.6 2.8.3-2.1 1.9.6 2.8-2.5-1.4-2.5 1.4.6-2.8-2.1-1.9 2.8-.3z"/>`,
  sunrise: `<path d="M12 9.5a6 6 0 0 1 6 6H6a6 6 0 0 1 6-6zM2 17h20v2.2H2zM10.9 2.5h2.2v4.3h-2.2zM3.9 6.4l1.6-1.6 3 3-1.6 1.6zM18.5 4.8l1.6 1.6-3 3-1.6-1.6z"/>`,
  bird: `<path d="M2 10.5c3-1.1 6-.3 8.2 2.6.9-3 3.7-5.8 8.3-5.8l3.5 1.3-3.2 1.3c-.2 4.3-3.4 7.3-8 7.3-2.7 0-4.7-1.1-5.7-2.9-1.2-.2-2.3-1.4-3.1-3.8z"/>`,
  fish: `<path fill-rule="evenodd" d="M2 12c2.5-3.8 6.4-6 10.5-6 3 0 5.6 1.3 7.3 3.2L22.5 7v10l-2.7-2.2C18.1 16.7 15.5 18 12.5 18 8.4 18 4.5 15.8 2 12zm5.2-1.4a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4z"/>`,
  fish2: `<path fill-rule="evenodd" d="M1.5 8c1.7-2.5 4.3-4 7-4 2 0 3.7.9 4.9 2.1L15.2 4.6v6.8l-1.8-1.5C12.2 11.1 10.5 12 8.5 12c-2.7 0-5.3-1.5-7-4zM5 7.1a.9.9 0 1 0 0 1.8.9.9 0 0 0 0-1.8zM8.5 16c1.7-2.5 4.3-4 7-4 2 0 3.7.9 4.9 2.1l1.8-1.5v6.8l-1.8-1.5C19.2 19.1 17.5 20 15.5 20c-2.7 0-5.3-1.5-7-4zm3.5-.9a.9.9 0 1 0 0 1.8.9.9 0 0 0 0-1.8z"/>`,
  puffer: `<path fill-rule="evenodd" d="M12 5a7 7 0 1 1-6.6 9.3L2 16.5V7.5l3.4 2.2A7 7 0 0 1 12 5zm2.5 3.6a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6z"/><path d="M12 2.2v2M16.6 3.4l-1 1.7M20.2 7l-1.7 1M7.4 3.4l1 1.7M21.5 12h-2M12 21.8v-2M16.6 20.6l-1-1.7M20.2 17l-1.7-1" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>`,
  swirl: `<path d="M12 12.2a1.6 1.6 0 1 1 1.6-1.9 3.4 3.4 0 1 1-4.9-2.3 5.3 5.3 0 1 1-3.4 6.9 7.3 7.3 0 1 1 13.3-5.4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>`,
  crowd: `<path d="M12 3.5a3.2 3.2 0 1 1 0 6.4 3.2 3.2 0 0 1 0-6.4zM5.6 6.4a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zm12.8 0a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM6.6 20.5a5.4 5.4 0 0 1 10.8 0zM.8 19.5a4.2 4.2 0 0 1 5.9-3.8 7.2 7.2 0 0 0-1.3 3.8zm22.4 0h-4.6a7.2 7.2 0 0 0-1.3-3.8 4.2 4.2 0 0 1 5.9 3.8z"/>`,
  eye: `<path fill-rule="evenodd" d="M12 5c5 0 8.6 4 10 7-1.4 3-5 7-10 7S3.4 15 2 12c1.4-3 5-7 10-7zm0 2.8a4.2 4.2 0 1 0 0 8.4 4.2 4.2 0 0 0 0-8.4zm0 2.3a1.9 1.9 0 1 1 0 3.8 1.9 1.9 0 0 1 0-3.8z"/>`,
  chart: `<path d="M3.5 13h3.5v7.5H3.5zm6.8-5h3.5v12.5h-3.5zM17 3.5h3.5v17H17z"/>`,
  // the daily games
  angle: `<path d="M3.5 20.5h17M3.5 20.5 15.5 5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M10.5 20.5a7 7 0 0 0-2.6-5.3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`,
  ladder: `<path d="M6 2v20M18 2v20M6 6.5h12M6 11.5h12M6 16.5h12" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/>`,
  apple: `<path d="M12 7.4c-1.9-1.5-6.4-1.8-7.6 2.2-1.2 3.9 1 9.3 3.6 10.6 1.3.7 2 .2 2.6-.1.6-.3.9-.3 1.4 0 .7.3 1.3.8 2.6.1 2.6-1.3 4.8-6.7 3.6-10.6-1.2-4-5.7-3.7-6.2-2.2z"/><path d="M12 7.6c0-1.8.5-3.4 1.8-4.4M13.6 5.4c1.6-1.9 4-2 5-1.3-1 2-3.2 2.7-5 1.3z" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>`,
  divide: `<path fill-rule="evenodd" d="M5.5 2.5h13a3 3 0 0 1 3 3v13a3 3 0 0 1-3 3h-13a3 3 0 0 1-3-3v-13a3 3 0 0 1 3-3zM12 6.2a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2zM7 11v2h10v-2zm5 3.6a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2z"/>`,
  grid: `<path d="M3 3h5v5H3zm6.5 0h5v5h-5zM16 3h5v5h-5zM3 9.5h5v5H3zm6.5 0h5v5h-5zm6.5 0h5v5h-5zM3 16h5v5H3zm6.5 0h5v5h-5zm6.5 0h5v5h-5z"/>`,
  tiles: `<rect x="2.5" y="2.5" width="8.5" height="8.5" rx="2"/><rect x="13" y="2.5" width="8.5" height="8.5" rx="2" opacity=".7"/><rect x="2.5" y="13" width="8.5" height="8.5" rx="2" opacity=".45"/><rect x="13" y="13" width="8.5" height="8.5" rx="2" opacity=".85"/>`,
  domino: `<path fill-rule="evenodd" d="M8 1.5h8a2.5 2.5 0 0 1 2.5 2.5v16a2.5 2.5 0 0 1-2.5 2.5H8A2.5 2.5 0 0 1 5.5 20V4A2.5 2.5 0 0 1 8 1.5zm-.5 9.6v1.8h9v-1.8zM12 4.6a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm-2.4 10a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm4.8 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z"/>`,
  knight: `<path d="M6.5 22h11.5v-2.6H6.5z"/><path fill-rule="evenodd" d="M8 18.4h9.4c0-3.2-1.2-5.6-1.2-8.6 0-3.6-2.4-6.6-6-7.2L9.4 1.5 8.8 4 5.3 8.3 6.6 11l2.3-1.1 2.4.2-3.3 5c-.6 1-1 2.1-1 3.3zM11 5.6a.9.9 0 1 0 0 1.8.9.9 0 0 0 0-1.8z"/>`,
  letter: `<path fill-rule="evenodd" d="M5.5 2.5h13a3 3 0 0 1 3 3v13a3 3 0 0 1-3 3h-13a3 3 0 0 1-3-3v-13a3 3 0 0 1 3-3zM12 5.5 7 18.5h2.5l1.1-3h2.8l1.1 3H17zm0 4.6.9 3.4h-1.8z"/>`,
  pot: `<path d="M3 19h18M4.5 19a7.5 7.5 0 0 1 15 0M8.5 19v-7M12 19v-7.5M15.5 19v-7M5.5 15.2h13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M12 4v3.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`,
};
export const ico = (name, cls = "") => `<svg viewBox="0 0 24 24" class="ico ico-${name}${cls ? " " + cls : ""}" fill="currentColor" ${A}>${G[name] || ""}</svg>`;

/* ---------- achievement badges ---------- */
const HUES = {
  depth: ["#2d67b3", "#4f96e6", "#1f4f8f"], rare: ["#6a3fc2", "#9b6bf0", "#4f2b99"], chain: ["#cc5a1c", "#ff8a3d", "#a3440f"],
  streak: ["#2b8a52", "#45b36b", "#1f6b3e"], dives: ["#b7860c", "#f0b429", "#8a6406"], early: ["#c2456e", "#ef6f98", "#99304f"],
  locked: ["#5c616c", "#80868f", "#474b54"],
};
// A medal: coloured disc with a ring and ribbon, the icon in white. `n` adds a
// small number tag (for the streak badges).
export function badge(name, hue = "depth", n = "") {
  const [ring, face, rib] = HUES[hue] || HUES.depth;
  return `<svg viewBox="0 0 48 52" width="40" height="44" class="badge-svg" ${A}>`
    + `<path d="M14.5 33 9.5 47l6.3-2.7 3.2 6 4.5-13.5zm19 0 5 14-6.3-2.7-3.2 6-4.5-13.5z" fill="${rib}"/>`
    + `<circle cx="24" cy="22" r="19.5" fill="${ring}"/><circle cx="24" cy="22" r="16" fill="${face}"/>`
    + `<path d="M11 15a15 15 0 0 1 21-7" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2" stroke-linecap="round"/>`
    + `<g transform="translate(13.5 11.5) scale(.875)" fill="#fff" color="#fff">${G[name] || ""}</g>`
    + (n !== "" ? `<circle cx="37" cy="35" r="7.5" fill="#fff" stroke="${ring}" stroke-width="2"/><text x="37" y="38.6" text-anchor="middle" font-size="${String(n).length > 1 ? 8.5 : 10}" font-weight="800" font-family="system-ui,-apple-system,Segoe UI,sans-serif" fill="${rib}">${n}</text>` : "")
    + `</svg>`;
}
export const lockedBadge = () => badge("lock", "locked");

/* ---------- place medals ---------- */
const MEDALS = [["#f4c542", "#a7801c"], ["#d3d9e0", "#7c8794"], ["#e0965a", "#9a5a28"]];
export function medal(place) {
  const [c, dk] = MEDALS[place - 1] || MEDALS[2];
  return `<svg viewBox="0 0 24 24" class="ico ico-medal" ${A}><path d="M6.5 1h4.2l2.1 6.2H8.6z" fill="#4f96e6"/><path d="M17.5 1h-4.2l-2.1 6.2h4.2z" fill="#e2574c"/><circle cx="12" cy="15" r="7.6" fill="${c}" stroke="${dk}" stroke-width="1.5"/><text x="12" y="18.7" text-anchor="middle" font-size="10" font-weight="800" font-family="system-ui,-apple-system,Segoe UI,sans-serif" fill="${dk}">${place}</text></svg>`;
}

/* ---------- daily game icons ---------- */
const GAME = {
  angle: ["angle", "#f08a3c"], percentile: ["ladder", "#2fb5a3"], "axiom-daily": ["divide", "#7a6cf0"], "maths-grid": ["grid", "#3f9be6"],
  shoal: ["fish", "#2aa7d8"], connections: ["tiles", "#a35ee0"], pips: ["domino", "#e0a52a"], "chess-puzzle": ["knight", "#8a8f99"],
  lexicon: ["letter", "#45b36b"], "emoji-algebra": ["apple", "#e5484d"], "deep-dive": ["mask", "#3d7fe0"], "lobster-pots": ["lobster", "#e2574c"],
};
export function gameIcon(id, cls = "") {
  const [name, colour] = GAME[id] || ["star", "#888"];
  return `<svg viewBox="0 0 24 24" class="ico gico${cls ? " " + cls : ""}" style="color:${colour}" fill="currentColor" ${A}>${G[name]}</svg>`;
}
