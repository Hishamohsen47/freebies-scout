import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const ctx=vm.createContext({Date,Map,Set});
vm.runInContext(html.split('/* ANALYTICS START */')[1].split('/* ANALYTICS END */')[0],ctx);
const run=(s,values={})=>{Object.assign(ctx,values);return JSON.parse(vm.runInContext('JSON.stringify('+s+')',ctx))};
test('adaptive signals arise from explicit actions and not inherited catalog rows or auto saves',()=>{
 const items=[{id:'a',added:'Daily scout',status:'To do',topic:'ai'},{id:'b',added:'Original',status:'Claimed',topic:'ai'},{id:'c',added:'From leads',originLeadId:'c',originTopic:'data',originSourceId:'provider',status:'Claimed',actionChangedOn:'2026-12-22'}];
 const v=run('[preferenceDelta(signalProfile(items,[],x=>x.topic),"ai",""),preferenceDelta(signalProfile(items,[],x=>x.topic),"data","provider")]',{items});
 assert.equal(v[0],0);assert.ok(v[1]>0&&v[1]<=10);
});
test('dismissal shifts ranking down, undo restores neutral and duplicates do not inflate preferences',()=>{
 const feedback=Array.from({length:30},()=>({id:'one',topic:'data',sourceId:'provider'}));
 const v=run('[preferenceDelta(signalProfile([],feedback,x=>x.topic),"data","provider"),preferenceDelta(signalProfile([],[],x=>x.topic),"data","provider")]',{feedback});
 assert.ok(v[0]<0&&v[0]>=-10);assert.equal(v[1],0);
});
test('rank adjustments are bounded, and many positive actions do not exceed ten',()=>{
 const items=Array.from({length:100},(_,i)=>({id:String(i),added:'From leads',originTopic:'data',originSourceId:'provider',status:'Claimed'}));
 const r=run('[preferenceDelta(signalProfile(items,[],x=>x.topic),"data","provider"),adjustedRank(98,10),adjustedRank(2,-10)]',{items});
 assert.deepEqual(r,[10,100,0]);
});
test('only saved claimed estimates and manually provided unique skills count; missing values remain unknown',()=>{
 const items=[{status:'Claimed',savingEGP:100.5,skills:'SQL,sql, Power BI'},{status:'Claimed',savingEGP:null,skills:'SQL'},{status:'To do',savingEGP:999,skills:'Ignored'},{status:'Claimed',savingEGP:-5}];
 const r=run('analyticsSnapshot(items,[],[],"2026-12")',{items});
 assert.equal(r.savingEGP,100.5);assert.equal(r.valued,1);assert.equal(r.skills.find(x=>x.name==='SQL').count,2);
 assert.equal(r.monthly.completed,0);
});
test('monthly actual activity deduplicates actions and retained leads, never invents past actions',()=>{
 const activity=[{day:'2026-12-01',id:'a',kind:'saved'},{day:'2026-12-02',id:'a',kind:'saved'},{day:'2026-11-01',id:'b',kind:'saved'},{day:'2026-12-05',id:'b',kind:'applied'},{day:'invalid',id:'z',kind:'completed'}];
 const retained=[{id:'r',firstSeen:'2026-12-01'},{id:'r',firstSeen:'2026-12-01'},{id:'q',firstSeen:'2026-11-01'}];
 const r=run('analyticsSnapshot([],activity,retained,"2026-12").monthly',{activity,retained});
 assert.equal(r.saved,1);assert.equal(r.applied,1);assert.equal(r.completed,0);assert.equal(r.retained,1);
});
test('source quality uses actual run outcomes and known local provenance',()=>{
 const history=[{sources:[{id:'x',ok:true,added:3},{id:'x',ok:true,added:3},{id:'y',ok:false,added:0}]},{sources:[{id:'x',ok:false,added:0}]}];
 const items=[{originSourceId:'x',status:'Claimed'},{originSourceId:'x',status:'To do'},{status:'Claimed'}];
 const r=run('sourceAnalytics(history,items)',{history,items});
 assert.deepEqual(r[0],{id:'x',runs:2,ok:1,added:3,saved:2,claimed:1});
});
test('analytics stays separate from verified scoring and automatic picks',()=>{
 assert.match(html,/adaptiveDelta:ui\.adaptive/);
 const score=html.split('/* SCORING START */')[1].split('/* SCORING END */')[0];
 assert.doesNotMatch(score,/adaptiveDelta|preferenceDelta|adjustedRank/);
});
