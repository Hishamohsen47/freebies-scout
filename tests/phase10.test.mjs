import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync('index.html','utf8');
const get=()=>{const b=html.split('/* PORTABILITY START */')[1]?.split('/* PORTABILITY END */')[0];assert.ok(b,'portability functions unavailable');const csv=html.slice(html.indexOf('const csvCell='),html.indexOf('function exportCSV('));return new Function(b+csv+';return {planBackupMerge,applyBackupMerge,spreadsheetCell:csvCell,reviewCatalog};')()};
const state=(items=[],deadlines=[],deleted={items:[],deadlines:[]})=>({items,deadlines,deleted,dismissed:[],analyticsActivity:[],analyticsFeedback:[],ui:{theme:'dark'}});
test('merge previews notes, status and deletions; default keeps local records',()=>{
 const {planBackupMerge,applyBackupMerge}=get();
 const a=state([{name:'Course',id:'course',note:'PC',status:'Claimed'},{name:'Keep',id:'keep'}]);
 const b=state([{name:' course ',id:'phone-course',note:'Phone',status:'To do'},{name:'New',id:'keep',note:'new'}],[],{items:['keep'],deadlines:[]});
 const p=planBackupMerge(a,b);assert.equal(p.conflicts.length,2);assert.equal(p.added,1);
 const merged=applyBackupMerge(a,b,p,[]);assert.equal(merged.items.find(x=>x.name==='Course').note,'PC');assert.ok(merged.items.some(x=>x.name==='Keep'));assert.equal(new Set(merged.items.map(x=>x.id)).size,3);assert.equal(a.items.length,2);
 const changed=applyBackupMerge(a,b,p,p.conflicts.map(x=>x.id));assert.equal(changed.items.find(x=>x.id==='course').note,'Phone');assert.ok(!changed.items.some(x=>x.name==='Keep'));assert.ok(changed.deleted.items.includes('keep'));
});
test('existing deletion can be kept or explicitly reversed; repeated merge is idempotent',()=>{
 const {planBackupMerge,applyBackupMerge}=get();
 const a=state([],[],{items:['gone'],deadlines:[]}), b=state([{id:'g',name:'Gone'}]);
 let p=planBackupMerge(a,b);assert.equal(p.conflicts.length,1);assert.equal(applyBackupMerge(a,b,p,[]).items.length,0);
 const c=applyBackupMerge(a,b,p,[p.conflicts[0].id]);assert.equal(c.items.length,1);assert.deepEqual(c.deleted.items,[]);p=planBackupMerge(c,b);assert.equal(p.conflicts.length,0);assert.equal(applyBackupMerge(c,b,p,[]).items.length,1);
});
test('deadlines and activity merge with remapped identities and no repeated events',()=>{
 const {planBackupMerge,applyBackupMerge}=get();
 const a=state([{name:'Course',id:'local'}],[{what:'Deadline',id:'d',date:'2027-02-01'}]),b=state([{name:'Course',id:'remote'}],[{what:'Deadline',id:'remote-d',date:'2027-03-01'}]);
 b.analyticsActivity=[{id:'remote',day:'2026-12-22',kind:'saved'}];const p=planBackupMerge(a,b);
 assert.equal(p.conflicts.length,1);const c=applyBackupMerge(a,b,p,[p.conflicts[0].id]);assert.equal(c.deadlines[0].date,'2027-03-01');assert.equal(c.deadlines[0].id,'d');assert.equal(c.analyticsActivity[0].id,'local');const d=applyBackupMerge(c,b,planBackupMerge(c,b),[]);assert.equal(d.analyticsActivity.length,1);
});
test('CSV protects formula cells and review flags duplicates, expiry and known missing links',()=>{
 const {spreadsheetCell,reviewCatalog}=get();assert.equal(spreadsheetCell('=1+2'),"'=1+2");assert.equal(spreadsheetCell('A,B'),'"A,B"');
 const issues=reviewCatalog([{name:'A',id:'a',link:'https://example.com',autoTopClosesOn:'2026-01-01'},{name:'B',id:'b',link:'https://example.com'}],[],[{link:'https://example.com',state:'missing',checkedOn:'2026-12-22'}],'2026-12-22');
 assert.equal(issues.filter(x=>x.reason.includes('duplicate')).length,2);assert.ok(issues.some(x=>x.reason.includes('expired')));assert.ok(issues.some(x=>x.reason.includes('missing')));
});
