// art.js — drawn artwork shared by Deep Dive, Shoal and the daily strip, in
// place of emoji (which render differently on every phone and look clip-art).
//   ico(name)    small one-colour icons that sit in text (colour via CSS)
//   badge(g, h)  a medal-style achievement badge around an icon
//   medal(n)     gold / silver / bronze place medals
//   gameIcon(id) the icon for each daily game
// Every SVG is aria-hidden: the words beside it carry the meaning.

const A = 'aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"';
const svg = (vb, w, h, inner, cls = "") => `<svg viewBox="${vb}" width="${w}" height="${h}" class="art${cls ? " " + cls : ""}" ${A}>${inner}</svg>`;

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
  lock: `<path fill-rule="evenodd" d="M12 1.5a5.2 5.2 0 0 0-5.2 5.2v3H5.6A1.6 1.6 0 0 0 4 11.3v9.1A1.6 1.6 0 0 0 5.6 22h12.8a1.6 1.6 0 0 0 1.6-1.6v-9.1a1.6 1.6 0 0 0-1.6-1.6h-1.2v-3A5.2 5.2 0 0 0 12 1.5zm-2.6 8.2v-3a2.6 2.6 0 0 1 5.2 0v3zM12 12.9a1.9 1.9 0 0 0-1 3.5v2.1h2v-2.1a1.9 1.9 0 0 0-1-3.5z"/>`,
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
  locker: ["lock", "#2a9fb0"],
};
export function gameIcon(id, cls = "") {
  const [name, colour] = GAME[id] || ["star", "#888"];
  return `<svg viewBox="0 0 24 24" class="ico gico${cls ? " " + cls : ""}" style="color:${colour}" fill="currentColor" ${A}>${G[name]}</svg>`;
}
