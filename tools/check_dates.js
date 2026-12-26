// Every 7 minutes for 400 days: do the dates printed either side of the 12 AM line match the local dates there?
const src = require('fs').readFileSync(__dirname + '/../wallpaper/main.js', 'utf8');
const code = src.slice(src.indexOf('const midnightLon'), src.indexOf('// Simplified course'));
const { datesAt } = new Function(code + '\nreturn { datesAt };')();
const day = (t, lon) => Math.floor((t + lon / 15 * 36e5) / 864e5), n = d => Math.floor(d.getTime() / 864e5);
let bad = 0, c = 0;
for (let t = Date.UTC(2026, 11, 26); t < Date.UTC(2028, 0, 30); t += 7 * 6e4) {
  const d = datesAt(new Date(t)), e = .05; c++;
  const right = d.lon + e < 180 ? day(t, d.lon + e) : n(d.is), left = d.lon - e > -180 ? day(t, d.lon - e) : n(d.was);
  if (n(d.is) !== right || n(d.was) !== left || d.lon > 180 || d.lon <= -180.001) if (bad++ < 5) console.log('BAD', new Date(t).toISOString(), d);
}
console.log(c, 'moments checked,', bad, 'wrong');
