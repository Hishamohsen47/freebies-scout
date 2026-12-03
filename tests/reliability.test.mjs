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
