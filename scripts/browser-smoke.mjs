import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, mkdtemp, readdir } from 'node:fs/promises';
import { join, resolve, extname } from 'node:path';
import { tmpdir } from 'node:os';
import assert from 'node:assert/strict';
const root=process.cwd();
const profile=await mkdtemp(join(tmpdir(),'scout-browser-'));
const downloads=await mkdtemp(join(tmpdir(),'scout-download-'));
let offlineFixture=false;
let server=createServer(async(req,res)=>{
  if(offlineFixture){res.writeHead(503);res.end();return}
  const p=new URL(req.url,'http://localhost').pathname;console.log('Fixture HTTP',p);
  const f=resolve(root,p==='/'?'index.html':p.slice(1));
  if(!f.startsWith(root)){res.writeHead(403);res.end();return}
  try{const body=await readFile(f);res.setHeader('Content-Type',({'html':'text/html','js':'text/javascript','json':'application/json','webmanifest':'application/manifest+json','png':'image/png'})[extname(f).slice(1)]||'application/octet-stream');res.end(body)}catch{res.writeHead(404);res.end()}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port+'/';
const chrome=spawn(process.env.CHROME_BIN || (process.platform==='win32'?'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe':'google-chrome'),['--headless',...(process.platform==='linux'?['--no-sandbox','--disable-dev-shm-usage']:[]),'--disable-gpu','--no-first-run','--no-default-browser-check','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:['ignore','ignore','pipe'],windowsHide:true});
let chromeError='';chrome.stderr.on('data',chunk=>{chromeError=(chromeError+String(chunk)).slice(-2500)});chrome.on('error',err=>{chromeError+=String(err)});
const pause=ms=>new Promise(r=>setTimeout(r,ms));
let ws, seq=0, pending=new Map();
try{
  let port;
  for(let i=0;i<100;i++){try{port=(await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0];break}catch{}await pause(150)}
  assert.ok(port,'Chrome debugger did not start: '+chromeError);
  const tabs=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
  ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
  await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
  ws.onmessage=e=>{const x=JSON.parse(e.data);if(x.method==='Runtime.exceptionThrown')console.log('Browser exception:',x.params?.exceptionDetails?.exception?.description||x.params?.exceptionDetails?.text);if(x.id&&pending.has(x.id)){const [r,j]=pending.get(x.id);pending.delete(x.id);x.error?j(Error(JSON.stringify(x.error))):r(x.result)}};
  const send=(method,params={})=>new Promise((r,j)=>{const id=++seq;pending.set(id,[r,j]);ws.send(JSON.stringify({id,method,params}))});
  const ev=async expression=>{const x=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(x.exceptionDetails)throw Error(x.exceptionDetails.exception?.description||x.exceptionDetails.text);return x.result.value};
  const until=async(expression)=>{for(let i=0;i<100;i++){try{if(await ev(expression))return}catch{}await pause(200)}console.log('Browser diagnostic',await ev("(async()=>({url:location.href,ready:document.readyState,state:typeof S,controller:!!navigator.serviceWorker?.controller,registrations:navigator.serviceWorker?(await navigator.serviceWorker.getRegistrations()).map(x=>({scope:x.scope,active:x.active?.state,installing:x.installing?.state})):[]}))()").catch(x=>String(x)));throw Error('timeout: '+expression)};
  await send('Page.enable');await send('Runtime.enable');await send('Network.enable');
  await send('Page.setDownloadBehavior',{behavior:'allow',downloadPath:downloads});
  await send('Page.navigate',{url});
  await until("typeof S!=='undefined' && !!S && !!navigator.serviceWorker.controller");
  const initial=await ev('S.items.length');
  assert.ok(initial>=216);
  for(const tab of ['today','leads','games','deadlines','more']){await ev('location.hash='+JSON.stringify(tab));await until('ui.view==='+JSON.stringify(tab))}
  const result=await ev("(async()=>{let prompts=[];window.confirm=x=>{prompts.push(x);return true};const backup={app:'Freebies Scout',backupVersion:1,exportedOn:'2026-12-21',state:{v:2,seed:DATA.version,items:[{name:'Fixture SQL',id:'fixture-sql',status:'Claimed',note:'keep this note',edited:true,fit:'T'}],deadlines:[{what:'Fixture deadline',id:'fixture-due',date:'2027-01-01'}],deleted:{items:['sqlbolt interactive sql lessons'],deadlines:['removed deadline']}}};await importBackup(new File([JSON.stringify(backup)],'fixture.json'));return {prompts,record:JSON.parse(localStorage.getItem(KEY)).items.find(x=>x.id==='fixture-sql'),deleted:S.deleted}})()");
  assert.ok(result.prompts[0].includes('2026-12-21')&&result.prompts[0].includes('1 freebies, 1 deadlines'));assert.ok(result.prompts[1].includes('Download a backup'));assert.equal(result.record.note,'keep this note');assert.equal(result.record.status,'Claimed');assert.deepEqual(result.deleted.deadlines,['removed deadline']);
  let downloaded=false;for(let i=0;i<50;i++){if((await readdir(downloads)).some(n=>n.startsWith('freebies-scout-before-restore')&&n.endsWith('.json'))){downloaded=true;break}await pause(200)}assert.ok(downloaded,'Pre-restore backup file missing');
  console.log('PASS: real-browser backup date/count preview, pre-restore download, status and deletion markers');
  let oldOrigin=await ev('performance.timeOrigin');await send('Page.reload');await until("performance.timeOrigin!=="+oldOrigin+" && typeof S!=='undefined' && S.items.some(x=>x.id==='fixture-sql')");
  assert.equal(await ev("S.items.find(x=>x.id==='fixture-sql').note"),'keep this note');
  assert.ok(await ev("S.deleted.items.includes('sqlbolt interactive sql lessons')"));
  console.log('PASS: progress survives reload');
  await until("caches.open('freebies-scout-2026-12-22').then(c=>c.keys()).then(k=>k.some(x=>x.url.endsWith('scout.json'))&&k.some(x=>x.url.endsWith('leads.json')))");
  offlineFixture=true;
  await send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
  oldOrigin=await ev('performance.timeOrigin');await send('Page.reload');await until("performance.timeOrigin!=="+oldOrigin+" && typeof S!=='undefined' && S.items.some(x=>x.id==='fixture-sql')");
  assert.equal(await ev("S.items.find(x=>x.id==='fixture-sql').note"),'keep this note');
  await until("leads.status==='ok' && scout.status==='ok'");
  console.log('PASS: offline reopen and cached feeds with notes intact');
  offlineFixture=false;
  await send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});
  const rollback=await ev("(async()=>{const original=Storage.prototype.setItem;Storage.prototype.setItem=function(){throw Error('quota fixture')};try{return [restoreState({items:[{name:'Bad write'}],deadlines:[]}),S.items.some(x=>x.id==='fixture-sql')]}finally{Storage.prototype.setItem=original}})()");
  assert.deepEqual(rollback,[false,true]);console.log('PASS: failed restore rolls back in-memory progress');
}catch(e){console.error(e);process.exitCode=1}finally{ws?.close();chrome.kill();server.close()}
