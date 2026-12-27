import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const readJson = async (name) => JSON.parse(await readFile(new URL(name, root), 'utf8'));

const leads = await readJson('leads.json');
const scout = await readJson('scout.json');
const sources = await readJson('robot/sources.json');
const sw = await readFile(new URL('sw.js', root), 'utf8');

const ok = (leads.sources || []).filter(s => s.ok).length;
const total = (leads.sources || []).length;
const failing = (leads.sources || []).filter(s => !s.ok);
const chronic = leads.chronicFailing || [];
const swMatch = sw.match(/const V = '([^']+)'/);

console.log('=== Freebies Scout Health ===');
console.log(`SW cache:      ${swMatch ? swMatch[1] : 'unknown'}`);
console.log(`Configured:    ${(sources.feeds || []).length} feeds, ${(sources.searches || []).length} searches`);
console.log(`leads.json:    ${leads.updated} | ${(leads.leads || []).length} leads | ${ok}/${total} sources ok`);
console.log(`scout.json:    ${scout.updated} | ${(scout.items || []).length} items | ${(scout.deadlines || []).length} deadlines`);

if (failing.length) {
  console.log('\nFailing on last run:');
  for (const s of failing) console.log(`  - ${s.name}: ${s.error}`);
}

if (chronic.length) {
  console.log('\nChronic failures (5+ consecutive runs):');
  for (const s of chronic) console.log(`  - ${s.name} (${s.streak} runs): ${s.error}`);
} else {
  console.log('\nChronic failures: none');
}
