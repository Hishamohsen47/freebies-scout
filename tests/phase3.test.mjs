import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const logic=html.split('/* SCORING START */')[1]?.split('/* SCORING END */')[0]||'';
const context=vm.createContext({URL,Date,Set,Map});
vm.runInContext(logic,context);
const evaluate=(src,values)=>{Object.assign(context,values);return JSON.parse(vm.runInContext('JSON.stringify('+src+')',context))};
const today='2026-12-22';
const official={name:'Power BI supplier quality free course for Egypt',category:'Portfolio projects',what:'Hands-on supply chain analytics project',link:'https://example.org/program',cost:'Free course',eligibility:'Open to Egyptian residents',checkedOn:today,closesOn:'2027-01-01',fit:'Useful'};
const raw={id:'l1',title:'Power BI supplier quality free course in Egypt',tag:'Course',summary:'Free course for Egypt; applications close soon',link:'https://publisher.example/news'};
test('raw high-fit headlines enter review and never qualify for automatic save',()=>{
 const result=evaluate('scoreOpportunity(raw,null,today)',{raw,today});
 assert.ok(result.score>=70&&result.score<=100);assert.equal(result.tier,'priority');assert.equal(result.auto,false);
});
test('checked official high-fit opportunity qualifies as Top Pick',()=>{
 const result=evaluate('scoreOpportunity(official,official,today)',{official,today});
 assert.ok(result.score>=90);assert.equal(result.tier,'top');assert.equal(result.auto,true);
 assert.equal(Object.values(result.points).reduce((a,b)=>a+b,0),result.score);
});
test('paid, restricted, stale, expired and unverified evidence never auto-saves',()=>{
 for(const patch of [{cost:'Free trial then paid'},{cost:'Paid certificate'},{eligibility:'Worldwide excluding Egypt'},{eligibility:'Egyptian undergraduate students only'},{checkedOn:'2026-10-01'},{closesOn:'2026-12-21'},{link:'http://example.org/program'},{fit:'Not for you'}]){
   const evidence={...official,...patch};assert.equal(evaluate('scoreOpportunity(evidence,evidence,today)',{evidence,today}).auto,false,JSON.stringify(patch));
 }
});
test('Arabic relevance detects eligible free learning and ambiguous details remain unverified',()=>{
 const result=evaluate('scoreOpportunity(raw,null,today)',{today,raw:{title:'تدريب مجاني تحليل البيانات للمصريين',tag:'Course',summary:'التقديم مفتوح والتسجيل يغلق قريبا'}});
 assert.ok(result.score>=70);assert.equal(result.auto,false);
});
test('canonical URL removes tracking but keeps distinct opportunity IDs',()=>{
 const res=evaluate('[canonicalOpportunityURL("https://example.org/courses?id=1&utm_source=x#top"),canonicalOpportunityURL("https://example.org/courses?id=2")]',{});
 assert.equal(res[0],'https://example.org/courses?id=1');assert.notEqual(res[0],res[1]);
});
test('dismissed and deleted evidence is blocked while matching uses trusted identity',()=>{
 const state={items:[],dismissed:['l1'],deleted:{items:[]}};
 const lead={...raw,link:official.link+'?utm_source=x'};
 assert.equal(evaluate('scoutBlocked(official,state,[lead])',{official,state,lead}),true);
 assert.equal(evaluate('scoutBlocked(official,state,[raw])',{official,state,raw}),false);
 state.deleted.items=[official.name.toLowerCase()];
 assert.equal(evaluate('scoutBlocked(official,state,[])',{official,state}),true);
});