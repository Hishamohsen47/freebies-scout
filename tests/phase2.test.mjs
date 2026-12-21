import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const read=p=>readFileSync(new URL('../'+p, import.meta.url),'utf8');
const code=html.split('/* ANALYTICS START */')[1].split('/* ANALYTICS END */')[0]+html.slice(html.indexOf('function valid('),html.indexOf('const saveUI='));
const backups=html.slice(html.indexOf('function backupEnvelope('),html.indexOf('function exportCSV('));
const state={v:2,items:[{id:'a',name:'SQL',note:'preserve',status:'Doing'}],deadlines:[{id:'d',what:'Deadline'}],deleted:{items:['removed'],deadlines:[]}};
const ctx=(extra={})=>({str:x=>typeof x==='string'?x:'',S:{...state},canSave:true,KEY:'freebies-scout',TODAY:'2026-12-22',...extra});
test('malformed item and deletion arrays are rejected',()=>{
  for(const s of [{items:[null],deadlines:[]},{items:[{name:'A'}],deadlines:[],deleted:{items:'broken'}},{items:[],deadlines:[{}]}]){
    assert.equal(vm.runInNewContext(code+'\nvalid(candidate)',ctx({candidate:s})),false);
  }
});
test('backup preview preserves date and supports legacy backups',()=>{
  const result=vm.runInNewContext(code+backups+'\nJSON.stringify([backupPreview(JSON.stringify({app:"Freebies Scout",backupVersion:1,exportedOn:"2026-12-21",state:candidate})),backupPreview(JSON.stringify(candidate))])',ctx({candidate:state}));
  const [current,legacy]=JSON.parse(result);
  assert.equal(current.exportedOn,'2026-12-21');assert.equal(legacy.exportedOn,'');
  assert.deepEqual(current.state,state);assert.deepEqual(legacy.state,state);
});
test('unknown backup version is rejected even with valid-looking arrays',()=>{
  assert.throws(()=>vm.runInNewContext(code+backups+'\nreadBackup(JSON.stringify({...candidate,app:"Freebies Scout",backupVersion:99,state:candidate}))',ctx({candidate:state})),/not a Freebies Scout backup/);
});
test('a damaged local state is not silently overwritten',()=>{
  let writes=0;
  const source=code+'\nload(); JSON.stringify({canSave,rawRecovery})';
  const context=ctx({S:null,rawRecovery:'',ui:{},UIK:[],localStorage:{getItem:()=>'{broken',setItem:()=>writes++},fresh:()=>{context.S={ui:{},lastVisit:''}},rollFocus:()=>false,DATA:{version:''},flash:''});
  const testResult=JSON.parse(vm.runInNewContext(source,context));
  assert.equal(testResult.canSave,false);assert.equal(testResult.rawRecovery,'{broken');assert.equal(writes,0);
});
test('Pages publishes only runtime files and Telegram never logs chat identity',()=>{
  assert.match(read('.github/workflows/leads.yml'),/path: _site/);
  assert.doesNotMatch(read('robot/telegram.mjs'),/Found your chat id:.*CHAT/);
});
test('service worker cache includes current data and rejects arbitrary URL caching',()=>{
  const sw=read('sw.js');
  assert.match(sw,/leads\.json/);assert.match(sw,/scout\.json/);
  assert.match(sw,/new URL\('index\.html',.*scope/);
  assert.doesNotMatch(sw,/c\.put\(req,/);
});
test('failed restore preserves existing state and successful restore keeps notes and markers',()=>{
  const previous={items:[{id:'prior',name:'Prior'}],deadlines:[]};let writes=0;
  const context=ctx({S:previous,rawRecovery:'',DATA:{version:'2026-11-30'},ui:{},UIK:[],candidate:state,localStorage:{setItem(){writes++;throw Error('quota')}},blank:()=>({}),FIT:{T:'Top pick',U:'Useful'},STS:['Doing','To do','Claimed'],CONFS:['Expected'],BASE:'2026-11-30',isDate:x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x),uid:(n,set)=>n,seedItems:()=>[],seedDls:()=>[],mergeItems(){},mergeDls(){}});
  assert.equal(vm.runInNewContext(code+backups+'\nrestoreState(candidate)',context),false);
  assert.equal(context.S,previous);assert.equal(writes,1);
  context.localStorage.setItem=(k,v)=>{context.saved=JSON.parse(v)};
  assert.equal(vm.runInNewContext('restoreState(candidate)',context),true);
  assert.equal(context.saved.items[0].note,'preserve');assert.equal(context.saved.items[0].status,'Doing');
  assert.deepEqual(context.saved.deleted.items,['removed']);assert.deepEqual(context.saved.analyticsActivity,[]);assert.deepEqual(context.saved.analyticsFeedback,[]);assert.equal(context.saved.analyticsSince,'2026-12-22');
});
test('offline navigation and feed fallback use canonical cached public URLs', async()=>{
  const handlers={};const cached=new Map();const requests=[];const base='https://example.test/freebies-scout/';
  const cache={match:async key=>cached.get(key),put:async(key,res)=>cached.set(key,res),addAll:async keys=>keys.forEach(key=>cached.set(key,{ok:true,type:'cached',url:key})),add:async key=>cached.set(key,{ok:true,type:'cached',url:key})};
  const context={URL,Set,Promise,self:{registration:{scope:base},addEventListener:(name,handle)=>handlers[name]=handle,skipWaiting:async()=>{},clients:{claim:async()=>{}}},location:{origin:'https://example.test'},caches:{open:async()=>cache,keys:async()=>[]},fetch:async key=>{requests.push(key);throw Error('offline')}};
  vm.runInNewContext(read('sw.js'),context);
  let result;handlers.install({waitUntil:p=>result=p});await result;
  const request={method:'GET',mode:'navigate',url:base+'?url=https://private.example'};
  handlers.fetch({request,respondWith:p=>result=p});
  assert.equal((await result).url,base+'index.html');assert.deepEqual(requests,[base+'index.html']);
  handlers.fetch({request:{method:'GET',mode:'cors',url:base+'leads.json?timestamp=123'},respondWith:p=>result=p});
  assert.equal((await result).url,base+'leads.json');
  assert.ok(![...cached.keys()].some(key=>key.includes('?')));
});