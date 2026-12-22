import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync('index.html','utf8'), manifest=JSON.parse(readFileSync('manifest.webmanifest','utf8')),sw=readFileSync('sw.js','utf8');
test('red identity is shared by the workspace and install theme',()=>{
  assert.match(html,/--brand:#D93A26/i);
  assert.match(html,/--gold:#FFCC29/i);
  assert.match(html,/--header:#D93A26/i);
  assert.match(html,/--bg:#FAF9F6/i);
  assert.match(html,/--bg:#191B20/i);
  assert.equal(manifest.theme_color.toLowerCase(),'#d93a26');
  assert.match(html,/class="brand-mark"/);
  assert.match(sw,/freebies-scout-\d{4}-\d{2}-\d{2}-p\d+/);
});
test('density preference is available and persisted with UI state',()=>{
  assert.match(html,/data-density-set="compact"/);
  assert.match(html,/data-density-set="comfortable"/);
  assert.match(html,/const UIK=\[[^\]]*'density'/);
  assert.match(html,/dataset\.density=/);
});
