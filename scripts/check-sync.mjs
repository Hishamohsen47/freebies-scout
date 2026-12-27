import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const norm = (s) => s.replace(/\r\n/g, '\n').trim();

const html = await readFile(new URL('index.html', root), 'utf8');
const scoring = await readFile(new URL('robot/scoring.mjs', root), 'utf8');

const htmlBlock = html.split('/* SCORING START */')[1]?.split('/* SCORING END */')[0];
const modBlock = scoring.replace(/\r\n/g, '\n').split('\n\nexport {')[0];

if (!htmlBlock) {
  console.error('ERROR: Missing /* SCORING START */ markers in index.html');
  process.exit(1);
}
if (norm(htmlBlock) !== norm(modBlock)) {
  console.error('ERROR: Scoring logic drift between index.html and robot/scoring.mjs');
  process.exit(1);
}

const requiredAssets = ['index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'leads.json', 'scout.json', 'sw.js'];
const missing = requiredAssets.filter((f) => !existsSync(new URL(f, root)));
if (missing.length) {
  console.error('ERROR: Missing runtime assets:', missing.join(', '));
  process.exit(1);
}

console.log('Sync check OK: scoring logic matches and all runtime assets exist.');
