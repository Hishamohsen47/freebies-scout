import test from 'node:test';
import assert from 'node:assert/strict';
import {extractDeadline,assessLead,leadAvailability,cairoDay,checkOfficialLink} from '../robot/verification.mjs';
const day='2026-12-22';
test('explicit dated deadlines in English, ISO and Arabic',()=>{
 for(const x of ['Application deadline: 5 January 2027','Apply by Jan 5, 2027','Registration closes on 2027-01-05','آخر موعد للتقديم: ٥ يناير ٢٠٢٧'])assert.deepEqual(extractDeadline(x),{date:'2027-01-05',confidence:'reported'});
});
test('unlabeled dates, no year, numeric ambiguity, invalid and conflicting dates are not inferred',()=>{
 for(const x of ['Published 2027-01-05','Deadline: tomorrow','Deadline: 5 January','Deadline: 05/01/2027','Deadline: February 30, 2027'])assert.equal(extractDeadline(x),null,x);
 assert.deepEqual(extractDeadline('Deadline: 5 January 2027. Submission deadline: 6 January 2027'),{date:null,confidence:'ambiguous'});
});
test('reported deadline never indicates confirmed expiry; today still open for review',()=>{
 const v=assessLead({title:'Apply by 22 December 2026',link:'https://example.org'},day);
 assert.equal(leadAvailability(v,day),'unchecked');
 assert.equal(leadAvailability(v,'2026-12-23'),'reported-past');
});
test('employer API listing is current only when observed today, not a free offer or a guarantee',()=>{
 const v=assessLead({kind:'ashby',link:'https://jobs.ashbyhq.com/test/a',checkedOn:day},day);
 assert.equal(leadAvailability(v,day),'listed');assert.equal(leadAvailability(v,'2026-12-23'),'listing-stale');
 assert.equal(leadAvailability(assessLead({kind:'ashby',link:'https://evil.example/',checkedOn:day},day),day),'unchecked');
});
test('payment and eligibility warning outrank current listing',()=>{
 const v=assessLead({title:'Guaranteed job, pay to apply',summary:'Excluding Egypt',link:'https://jobs.ashbyhq.com/test/a',kind:'ashby',checkedOn:day},day);
 assert.equal(v.risk.length,2);assert.equal(leadAvailability(v,day),'caution');
});
test('official link checks never follow redirects, never visit arbitrary hosts and never imply offer validity',async()=>{
 let calls=0;const request=async(url,opts)=>{calls++;assert.equal(opts.redirect,'manual');assert.ok(['HEAD','GET'].includes(opts.method));return {status:404}};
 assert.equal(await checkOfficialLink('https://untrusted.test/',day,request),null);
 assert.equal(await checkOfficialLink('https://sqlbolt.com@untrusted.test/',day,request),null);
 assert.equal((await checkOfficialLink('https://sqlbolt.com/',day,request)).state,'missing');
 assert.equal(calls,2);
 assert.equal((await checkOfficialLink('https://sqlbolt.com/',day,async(url,opts)=>({status:opts.method==='HEAD'?404:200}))).state,'reachable');
 assert.equal((await checkOfficialLink('https://sqlbolt.com/',day,async()=>({status:302}))).state,'unknown');
});
test('Cairo dates roll at local midnight',()=>assert.equal(cairoDay(new Date('2026-12-21T22:10:00Z')),day));
