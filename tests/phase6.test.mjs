import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildNotifications,markDelivered,preferences} from '../robot/notifications.mjs';
const today='2026-12-22';
const checked={name:'Power BI data analytics course',category:'Courses',what:'Free data analytics training in Egypt',link:'https://example.org/course',cost:'Free course',eligibility:'Worldwide',checkedOn:today,closesOn:'2026-12-25',fit:'Useful'};
const raw={id:'r',title:'Free SQL data analytics course in Egypt',tag:'Course',summary:'Apply now',firstSeen:today,link:'https://publisher.example/course',topic:'data'};
const build=(extra={})=>buildNotifications({today,scout:{items:[checked]},leadsDoc:{leads:[raw]},...extra});
test('server and browser share exactly the same scoring logic',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8').replace(/\r\n/g,'\n');
 const module=readFileSync(new URL('../robot/scoring.mjs',import.meta.url),'utf8').replace(/\r\n/g,'\n');
 assert.equal(module.split('\n\nexport {')[0].trim(),html.split('/* SCORING START */')[1].split('/* SCORING END */')[0].trim());
});
test('verified top picks, priority review and milestone deadlines are separate',()=>{
 const p=build();assert.equal(p.top.length,1);assert.equal(p.review.length,1);assert.equal(p.deadlines.length,1);assert.equal(p.deadlines[0].details,'3 days remaining');
});
test('only successfully delivered alerts are deduplicated; new deadline milestone is independent',()=>{
 const p=build(),ledger=markDelivered(p.ledger,[p.top[0].key,p.deadlines[0].key],today);
 const second=build({ledger});assert.equal(second.top.length,0);assert.equal(second.deadlines.length,0);assert.equal(second.review.length,1);
 assert.equal(build({today:'2026-12-24',ledger}).deadlines[0].details,'Due tomorrow');
});
test('reported dates never become confirmed reminders; caution and expired leads are excluded',()=>{
 const v={...raw,verification:{deadline:{date:'2026-12-25',confidence:'reported'},risk:[]}};
 const p=build({scout:{items:[]},leadsDoc:{leads:[v,{...v,id:'bad',link:'https://bad.example/',verification:{risk:['fee']}}]}});
 assert.equal(p.reported.length,1);assert.equal(p.deadlines.length,0);assert.equal(p.review.length,1);
});
test('missing and stale official evidence do not generate verified Top Picks',()=>{
 assert.equal(build({leadsDoc:{officialChecks:[{link:checked.link,checkedOn:today,state:'missing'}]}}).top.length,0);
 assert.equal(build({scout:{items:[{...checked,checkedOn:'2026-11-01'}]}}).top.length,0);
});
test('topic, minimum score, weekly and off preferences affect only appropriate groups',()=>{
 assert.deepEqual(preferences({minimumScore:20}).minimumScore,70);
 assert.equal(build({settings:{topics:['gaming']}}).top.length,0);
 assert.equal(build({settings:{minimumScore:100}}).review.length,0);
 const weekly=build({settings:{frequency:'weekly'}});assert.equal(weekly.top.length,0);assert.equal(weekly.deadlines.length,1);
 const off=build({settings:{frequency:'off'}});assert.equal(off.deadlines.length,0);
});
test('confirmed date corrections suppress duplicate and expected reminders',()=>{
 const p=build({scout:{items:[],deadlines:[{what:'Event',date:'2026-12-25',confidence:'Expected'}]},seed:{deadlines:[['2026-12-25',null,null,'','Event','','Confirmed']]}});
 assert.equal(p.deadlines.length,0);
});
test('new game notices are preserved and expired games are excluded',()=>{
 const games=[{id:1,title:'Game',open_giveaway_url:'https://example.org/game',end_date:'2026-12-24'},{id:2,title:'Old game',open_giveaway_url:'https://example.org/old',end_date:'2026-12-20'}];
 const p=build({games});assert.equal(p.games.length,1);assert.equal(build({games,ledger:markDelivered({},[p.games[0].key],today)}).games.length,0);
});
