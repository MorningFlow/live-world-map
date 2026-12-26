// Gives Lively's saved copy of the panel the new controls while keeping every value already chosen.
import { readFileSync, writeFileSync, existsSync } from 'node:fs'; import { basename, join, resolve } from 'node:path';
const lib = process.argv[2], saved = resolve(lib, '../../SaveData/wpdata', basename(lib), '1/LivelyProperties.json');
if (!existsSync(saved)) { console.log('no saved settings yet'); process.exit(); }
const read = f => JSON.parse(readFileSync(f, 'utf8').replace(/^\uFEFF/, '')), now = read(join(lib, 'LivelyProperties.json')), old = read(saved); let kept = 0;
for (const k in now) if (now[k].type !== 'label' && k in old && old[k].value !== now[k].value) { let v = old[k].value; if (now[k].type === 'slider') v = Math.min(now[k].max, Math.max(now[k].min, v)); now[k].value = v; kept++; console.log('kept', k, v); }
writeFileSync(saved, JSON.stringify(now, null, 2)); console.log('settings merged,', kept, 'of your changes kept');
