import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const html = read('index.html');
const seed = JSON.parse(html.match(/<script type="application\/json" id="seed">([\s\S]*?)<\/script>/)[1]);

test('the app script compiles and published data has the expected shape', () => {
  for (const [, script] of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) new vm.Script(script);
  assert.ok(seed.catalog.length && seed.deadlines.length);
  for (const [file, fields] of [
    ['leads.json', ['leads', 'sources']],
    ['scout.json', ['items', 'deadlines']],
    ['robot/sources.json', ['feeds', 'searches']],
  ]) {
    const data = JSON.parse(read(file));
    for (const field of fields) assert.ok(Array.isArray(data[field]), file + ': ' + field);
    if (file === 'scout.json' && (data.items.length || data.deadlines.length)) {
      assert.ok(Number.isFinite(Date.parse(data.updated)));
    }
  }
});

test('games refresh on Today as well as on the Games tab', () => {
  const route = html.slice(html.indexOf('function route()'), html.indexOf('function setStatus('));
  assert.match(route, /(?:'today'\s*\|\||\|\|\s*ui\.view\s*===\s*'today')/);
  assert.match(route, /maybeGW\(\)/);
});

test('a queued collector checks out current main before reading the digest marker', () => {
  const collector = read('.github/workflows/leads.yml').split('\n  deploy:')[0];
  assert.match(collector, /actions\/checkout@v4\s+with:\s+ref: main/);
});

test('a failed giveaways response preserves the previous cache', async () => {
  const game = html.slice(html.indexOf('function fetchGW()'), html.indexOf('function liveGW()'));
  const cached = [{ t: 'Previously cached' }];
  const gw = { status: 'idle', list: cached, at: 42 };
  await new Promise(resolve => {
    const context = {
      gw, ui: { view: 'today' }, AbortController, setTimeout, clearTimeout,
      fetch: async () => ({ ok: false, status: 503, json: async () => ({ error: 'feed unavailable' }) }),
      renderBadges() {}, renderView: resolve,
    };
    vm.runInNewContext(game + '\nfetchGW()', context);
  });
  assert.equal(gw.status, 'error');
  assert.equal(gw.list, cached);
  assert.equal(gw.at, 42);
});

test('checked updates preserve user edits, status and deletion markers', () => {
  const merge = html.slice(html.indexOf('function mergeItems('), html.indexOf('function valid('));
  const edited = { id: 'a', name: 'SQL practice', what: 'My notes', status: 'Doing', edited: true };
  const regular = { id: 'b', name: 'Data course', what: 'Old copy', status: 'Claimed' };
  const S = { items: [edited, regular], deadlines: [], deleted: { items: ['deleted item'], deadlines: [] } };
  const context = {
    S, norm: s => String(s).toLowerCase(), str: s => String(s ?? ''),
    IF: ['what'], STS: ['To do', 'Doing', 'Claimed'],
  };
  vm.runInNewContext(merge + `
    mergeItems([
      { name: 'SQL practice', what: 'New copy' },
      { name: 'Data course', what: 'Updated copy', status: 'To do' },
      { name: 'Deleted item', what: 'Should stay deleted' },
    ]);
  `, context);
  assert.equal(edited.what, 'My notes');
  assert.equal(edited.status, 'Doing');
  assert.equal(regular.what, 'Updated copy');
  assert.equal(regular.status, 'Claimed');
  assert.equal(S.items.length, 2);
});

test('verified cards include only checked, eligible, still-open offers', () => {
  const app = read('index.html');
  const start = app.indexOf('function verifiedOffers(');
  assert.ok(start >= 0);
  const code = app.split('/* SCORING START */')[1].split('/* SCORING END */')[0]+'\n'+app.slice(start, app.indexOf('function renderToday()', start));
  const today = '2026-12-04';
  const offer = { name: 'Example', cost: 'Free', eligibility: 'Worldwide', checkedOn: today, link: 'https://example.com/' };
  const items = [offer, { ...offer, name: 'Expired', closesOn: '2026-12-03' }, { ...offer, name: 'Open now', closesOn: '2027-01-05' }, { ...offer, name: 'Unverified', checkedOn: '' }, { ...offer, name: 'Skipped' }];
  const result = vm.runInNewContext(code + '\nverifiedOffers(items).map(x => x.name).join(",")', {
    items, TODAY: today, URL, officialLinkCheck:()=>null,
    S: { items: [{ name: 'Skipped', status: 'Skip' }], deleted: { items: [] } },
    norm: s => String(s).toLowerCase(), str: s => String(s ?? ''),
    urlOK: s => /^https?:/.test(s), isDate: s => /^\d{4}-\d{2}-\d{2}$/.test(s),
  });
  assert.equal(result, 'Open now,Example');
});

test('the news collector rejects roundups and awards already announced', () => {
  const collector = read('robot/fetch-leads.mjs');
  const rule = collector.match(/^const SKIP_NEWS = (.+);$/m)[1];
  const rejects = vm.runInNewContext(rule);
  for (const title of [
    '5 SQL Certifications for Your Data Career in 2027',
    'Why a Sales Analyst Certification Is the Key to Advancing Your Career in 2027',
    '«أسرارنا» يحصد جائزة يوسف شاهين لأفضل فيلم قصير',
  ]) assert.ok(rejects.test(title), title);
  assert.equal(rejects.test('Applications open for a free SQL certification exam voucher'), false);
});

test('new backups carry metadata and legacy backups remain readable', () => {
  const app = read('index.html');
  const start = app.indexOf('function backupEnvelope(');
  const end = app.indexOf('function exportCSV(', start);
  assert.ok(start >= 0 && end > start);
  const code = app.slice(start, end);
  const state = { v: 2, items: [{ name: 'SQL' }], deadlines: [] };
  const result = vm.runInNewContext(`
    const fresh = backupEnvelope(state, '2026-12-06');
    JSON.stringify({ fresh, legacy: readBackup(JSON.stringify(state)) });
  ` + code, { state, valid: value => value && typeof value === 'object' && Array.isArray(value.items) && Array.isArray(value.deadlines) });
  const parsed = JSON.parse(result);
  assert.equal(parsed.fresh.app, 'Freebies Scout');
  assert.equal(parsed.fresh.backupVersion, 1);
  assert.equal(parsed.fresh.exportedOn, '2026-12-06');
  assert.deepEqual(parsed.fresh.state, state);
  assert.deepEqual(parsed.legacy, state);
});

test('malformed backups are rejected before adoption', () => {
  const app = read('index.html');
  const start = app.indexOf('function backupEnvelope(');
  const end = app.indexOf('function exportCSV(', start);
  const code = app.slice(start, end);
  const makeContext = () => ({ valid: value => value && typeof value === 'object' && Array.isArray(value.items) && Array.isArray(value.deadlines) });
  assert.throws(() => vm.runInNewContext(code + `\nreadBackup('{"items":[]}')`, makeContext()), /not a Freebies Scout backup/);
  assert.throws(() => vm.runInNewContext(code + `\nreadBackup('{"state":{"items":[]}}')`, makeContext()), /not a Freebies Scout backup/);
});

test('source health distinguishes failures, quiet sources, and contributors', async () => {
  const { summarizeSources } = await import('../robot/source-health.mjs?test=' + Date.now());
  const result = summarizeSources([
    { name: 'Broken', ok: false, added: 0 },
    { name: 'Quiet', ok: true, added: 0 },
    { name: 'Useful', ok: true, added: 2 },
  ], [
    { source: 'Useful' }, { source: 'Useful' }, { source: 'Other' },
  ]);
  assert.deepEqual(result, [
    { name: 'Broken', status: 'failed', added: 0, leads: 0 },
    { name: 'Quiet', status: 'quiet', added: 0, leads: 0 },
    { name: 'Useful', status: 'contributing', added: 2, leads: 2 },
  ]);
});
