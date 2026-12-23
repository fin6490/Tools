// what's painted flat on each place (road markings on the ground; pictures and menus on the walls), as pictures for iso.py
// node iso_flat.cjs OUTDIR [k=2]
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'); const D = path.join(__dirname, '../play/js/reality/'), OUT = process.argv[2], K = +(process.argv[3] || 2);
(async () => { const b = await chromium.launch(), p = await b.newPage(); await p.goto('about:blank');
  const src = ['isoart.js', 'engine.js', 'world.js'].map(f => fs.readFileSync(D + f, 'utf8')).join('\n');
  await p.evaluate(s => { const nothing = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : k === Symbol.iterator ? function* () {} : nothing, apply: () => nothing });
    let R = 1; Math.random = () => (R = (R * 16807) % 2147483647) / 2147483647; window.__seed = () => R = 1; window.App = { state: { settings: {}, equipped: {} } }; window.h = () => nothing;
    window.L2 = { state: { clues: {}, area: '' }, has: () => false, act() {} }; window.L2Life = { keeps() {} }; window.L2Night = { bottle() {}, hide() {}, enter() {} }; window.L2People = { place(A, id, x, y, o = {}) { return A.person({ x, y, ...o }); }, get: () => null };
    (0, eval)(s + '\n;Object.assign(window,{ISOART,R3,L2World});'); }, src);
  const names = await p.evaluate(() => Object.keys(L2World)), meta = {};
  for (const n of names) { const r = await p.evaluate(async ([n, K]) => { __seed(); await R3.go(n, L2World[n]); const m = R3.map, top = 200, w = (m.w + m.h) * 32 * K, h = ((m.w + m.h) * 16 + top) * K, ox = m.h * 32 * K, out = {};
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'), ts = (x, y, z = 0) => [ox + (x - y) * 32 * K, (top + (x + y) * 16 - z * 40) * K];
      for (const d of m.decals) { const [sx, sy] = ts(d.x, d.y); g.save(); g.translate(sx, sy); g.scale(K, K); d.draw(g, 0); g.restore(); } if (m.decals.length) out.g = cv.toDataURL('image/png');
      const ws = m.things.filter(t => t.kind === 'wall'); if (ws.some(q => (q.o.hang || []).length)) { g.clearRect(0, 0, w, h); for (const q of ws) ISOART.wall(g, { ...q, o: { ...q.o, hang: (q.o.hang || []).map(i => ({ ...i, label: null })) } }, ts, K, 64, 32, 40, 0); out.w = cv.toDataURL('image/png'); }
      return { out, meta: { w, h, ox, top, K } }; }, [n, K]);
    for (const [k, v] of Object.entries(r.out)) fs.writeFileSync(`${OUT}/${n}_flat_${k}.png`, Buffer.from(v.split(',')[1], 'base64')); meta[n] = r.meta; }
  fs.writeFileSync(`${OUT}/flat.json`, JSON.stringify(meta)); console.log(Object.keys(meta).length, 'places'); await b.close(); })();
