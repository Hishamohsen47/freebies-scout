// Prints every freebie and deadline the app already knows (built into index.html plus scout.json),
// so whoever adds new finds can avoid duplicates.  Usage:  node robot/list-names.mjs
import { readFile } from 'node:fs/promises';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const m = html.match(/<script type="application\/json" id="seed">([\s\S]*?)<\/script>/);
const seed = m ? JSON.parse(m[1].replace(/<\\\//g, '</')) : { catalog: [], deadlines: [] };
let scout = { items: [], deadlines: [] };
try { scout = JSON.parse(await readFile(new URL('../scout.json', import.meta.url), 'utf8')); } catch { /* none yet */ }

console.log(`Built-in data version: ${seed.version}`);
console.log(`\nFREEBIES (${seed.catalog.length} built in + ${(scout.items || []).length} in scout.json)`);
for (const r of seed.catalog) console.log(`- ${r[0]}  [${r[1]}]`);
for (const x of scout.items || []) console.log(`- ${x.name}  [${x.category || 'Other'}]  (scout.json, ${x.addedOn || '?'})`);
console.log(`\nDEADLINES (${seed.deadlines.length} built in + ${(scout.deadlines || []).length} in scout.json)`);
for (const r of seed.deadlines) console.log(`- ${r[0] || 'no date'}  ${r[4]}`);
for (const x of scout.deadlines || []) console.log(`- ${x.date || 'no date'}  ${x.what}  (scout.json)`);
