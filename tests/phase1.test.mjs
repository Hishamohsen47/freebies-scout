import assert from 'node:assert/strict';
import test from 'node:test';
import { eligibleLocation, parseGreenhouse, isNearDuplicate } from '../robot/lead-rules.mjs';
import { summarizeSources, appendSourceHistory, sourceTrends } from '../robot/source-health.mjs';

test('job locations require explicit Egypt or worldwide eligibility', () => {
  for (const location of ['Egypt','Cairo, Egypt','Worldwide','Alexandria','مصر','القاهرة','Remote - Egypt']) assert.equal(eligibleLocation(location), true, location);
  for (const location of ['EMEA','Africa','Middle East','Europe','Worldwide excluding Egypt','Egypt not eligible','New Cairo, USA','Egyptian passport not accepted','']) assert.equal(eligibleLocation(location), false, location);
});
test('Greenhouse only returns Egypt-eligible jobs', () => {
  const jobs = ['Cairo, Egypt','EMEA','Worldwide'].map((name,i)=>({title:'Data Analyst '+i,absolute_url:'https://example.com/'+i,location:{name},updated_at:'2026-12-21',content:'Data analytics'}));
  assert.deepEqual(parseGreenhouse(JSON.stringify({jobs})).map(x=>x.title), ['Data Analyst 0','Data Analyst 2']);
});
test('similar titles from different employers are distinct', () => {
  assert.equal(isNearDuplicate('Remote senior data analyst role at Alpha','Remote senior data analyst role at Beta'),false);
  assert.equal(isNearDuplicate('Free SQL certification exam voucher applications open','Applications open for free SQL certification exam voucher'),true);
});
test('source reporting attributes a news lead to its query not its publisher', () => {
  const result = summarizeSources([{name:'Google News: query',id:'Google News: query',ok:true,added:1}],[{source:'Publisher',sourceId:'Google News: query'}]);
  assert.equal(result[0].leads,1);
});
test('history retains 14 actual runs without fabricating older data', () => {
  const date = n => new Date(Date.UTC(2026,11,n)).toISOString();
  const report = [{name:'Feed',ok:true,added:1,leads:1}];
  assert.equal(appendSourceHistory(undefined, date(1), report).length,1);
  let h = [];
  for(let n=1;n<=16;n++) h=appendSourceHistory(h,date(n),report);
  assert.equal(h.length,14);
  assert.equal(h[0].updated,date(3));
  assert.deepEqual(sourceTrends(h,'Feed'),{runs:14,contributing:14,failed:0});
});