import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {topicOf, TOPIC_LABELS, balancedLeads, orderedFetch, parseAshby} from '../robot/lead-topics.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('topical classification covers English and Arabic interests and respects source topic',()=>{
 for(const [lead,expected] of [
  [{title:'Free potato cultivation and irrigation workshop'},'agriculture'],
  [{title:'تدريب مجاني للمزارعين في زراعة البطاطس'},'agriculture'],
  [{title:'Free AI agent course'},'ai'],
  [{title:'Remote data analyst',tag:'Job'},'career'],
  [{title:'Free SolidWorks simulation training'},'engineering'],
  [{title:'Shopify merchant grant'},'business'],
  [{title:'Free Lightroom presets'},'creative'],
  [{title:'Microsoft Power BI certification'},'data'],
  [{title:'Travel scholarship'},'travel'],
  [{title:'anything',topic:'gaming'},'gaming']
 ])assert.equal(topicOf(lead),expected,lead.title);
});
test('topic retention reserves space for rare relevant leads without breaking time order or cap',()=>{
 const leads=[...Array.from({length:300},(_,i)=>({id:'s'+i,topic:'travel'})),{id:'rare1',topic:'career'},{id:'rare2',topic:'agriculture'}];
 const chosen=balancedLeads(leads,300,12);
 assert.equal(chosen.length,300);assert.ok(chosen.some(l=>l.id==='rare1'));assert.ok(chosen.some(l=>l.id==='rare2'));assert.deepEqual(chosen,leads.filter(x=>chosen.includes(x)));
});
test('bounded fetching preserves source order and isolates failures',async()=>{
 let active=0,max=0;const order=[];
 const result=await orderedFetch([0,1,2,3,4],2,async n=>{active++;max=Math.max(max,active);await new Promise(r=>setTimeout(r,n===0?10:1));active--;order.push(n);if(n===2)throw Error('fixture error');return n*2});
 assert.equal(max,2);assert.notEqual(order[0],0);
 assert.deepEqual(result.map(x=>x.ok?x.value:'error'),[0,2,'error',6,8]);
});
test('Ashby only accepts listed fully remote postings with actual Egypt/worldwide locations',()=>{
 const job={title:'Data Analyst',jobUrl:'https://jobs.ashbyhq.com/example/1',workplaceType:'Remote',isListed:true,publishedAt:'2026-12-22',descriptionPlain:'Analytics'};
 const jobs=[{...job,location:'EMEA'},{...job,location:'Egypt',workplaceType:'Hybrid'},{...job,location:'Worldwide'},{...job,location:'Egypt',isListed:false},{...job,location:'US',secondaryLocations:[{location:'Cairo',address:{addressCountry:'Egypt'}}]},{...job,location:'Worldwide excluding Egypt'}];
 const valid=parseAshby(JSON.stringify({jobs}));
 assert.equal(valid.length,2);assert.ok(valid[0].desc.includes('Worldwide'));assert.ok(valid[1].desc.includes('Egypt'));
});
test('browser and collector topic classification are identical',()=>{
 const html=read('index.html'),code=html.split('/* TOPICS START */')[1]?.split('/* TOPICS END */')[0];
 assert.ok(code);const ctx=vm.createContext({});vm.runInContext(code,ctx);
 const labels=JSON.parse(vm.runInContext('JSON.stringify(TOPIC_LABELS)',ctx));
 assert.deepEqual(labels,TOPIC_LABELS);
 const lead={title:'تدريب زراعة البطاطس'};ctx.lead=lead;
 assert.equal(vm.runInContext('topicOf(lead)',ctx),topicOf(lead));
});
test('all sources have unique names, valid topics and relevant configured coverage',()=>{
 const config=JSON.parse(read('robot/sources.json'));
 const sources=[...config.feeds,...config.searches];
 assert.ok(sources.length>=58);
 assert.equal(new Set(sources.map(x=>x.name||x.q)).size,sources.length);
 for(const s of sources)assert.ok(!s.topic||s.topic in TOPIC_LABELS);
 for(const key of ['career','ai','data','business','creative','engineering','agriculture'])assert.ok(sources.some(s=>s.topic===key));
});