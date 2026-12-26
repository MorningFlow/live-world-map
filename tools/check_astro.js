// Compares astro.js with JPL Horizons. Viewed from the Moon's centre, Horizons lists the spot on Earth
// under the Moon (qty 14) and under the Sun (qty 15); the Moon's lit fraction (10) is asked for from Earth.
const A = require('../wallpaper/astro.js');
const times = ['2026-03-20T14:46','2026-06-21T00:00','2026-08-12T17:46','2026-12-26T08:25','2027-02-06T16:00','2027-07-18T03:15','2028-10-05T21:30','2030-01-15T12:00'];
const wrap = d => ((d + 180) % 360 + 360) % 360 - 180;
async function get(body, center, qty) {
  const q = new URLSearchParams({ format:'text', COMMAND:`'${body}'`, OBJ_DATA:"'NO'", EPHEM_TYPE:"'OBSERVER'", CENTER:`'${center}'`, QUANTITIES:`'${qty}'`, CSV_FORMAT:"'YES'", TLIST_TYPE:"'JD'", TLIST: times.map(t => `'${Date.parse(t+'Z')/864e5+2440587.5}'`).join(' ') });
  const r = await (await fetch('https://ssd.jpl.nasa.gov/api/horizons.api?' + q, { signal: AbortSignal.timeout(40000) })).text();
  const m = r.split('$$SOE')[1]; if (!m) throw new Error(r.slice(0, 800));
  const head = r.split('$$SOE')[0].trim().split('\n').filter(l => l.includes('Date__')).pop();
  return { head, rows: m.split('$$EOE')[0].trim().split('\n').map(l => l.split(',').map(s => s.trim())) };
}
(async () => {
  const [E, M] = await Promise.all([get('399', '500@301', '14,15'), get('301', '500@399', '10')]);
  console.log(E.head); console.log(E.rows[0].join('|'));
  const worst = [0, 0, 0];
  times.forEach((t, i) => {
    const s = A.sky(new Date(t + 'Z')), r = E.rows[i].slice(3).map(Number);
    const err = (p, lon, lat) => Math.hypot(wrap(p.lon - lon) * Math.cos(lat * Math.PI/180), p.lat - lat);
    const e = [err(s.sun, r[2], r[3]), err(s.moon, r[0], r[1]), Math.abs(s.moonLit*100 - M.rows[i][3])];
    e.forEach((v, k) => worst[k] = Math.max(worst[k], v));
    console.log(t, 'sun', s.sun.lat.toFixed(2), s.sun.lon.toFixed(2), 'err', e[0].toFixed(3), '| moon', s.moon.lat.toFixed(2), s.moon.lon.toFixed(2), 'err', e[1].toFixed(3), '| lit', (s.moonLit*100).toFixed(1), 'vs', M.rows[i][3]);
  });
  console.log('worst: sun', worst[0].toFixed(3), 'deg | moon', worst[1].toFixed(3), 'deg | lit', worst[2].toFixed(2), '%');
})();
