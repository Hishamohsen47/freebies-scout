import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, mkdtemp, readdir } from 'node:fs/promises';
import { join, resolve, extname } from 'node:path';
import { tmpdir } from 'node:os';
import assert from 'node:assert/strict';
const root=process.cwd();
const fixtureUpdated=new Date().toISOString(),day=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()),close=new Date(Date.now()+5*86400000).toISOString().slice(0,10);
const approved={name:'Fixture Power BI supply chain analytics course',category:'Portfolio projects',what:'Practical data analysis training',link:'https://official.example/approved',cost:'Free course',eligibility:'Open to Egyptian residents',checkedOn:day,closesOn:close,fit:'Useful',addedOn:day,leadId:'fixture-approved'};
const unverified={id:'fixture-raw',title:'Fixture SQL free analytics course in Egypt',tag:'Course',summary:'Free data analytics in Egypt; applications close soon',link:'https://publisher.example/raw',firstSeen:day,topic:'data',verification:{deadline:{date:close,confidence:'reported'},risk:[]}};
const dismissed={...approved,name:'Fixture dismissed engineering course',link:'https://official.example/dismissed',leadId:'fixture-dismissed'};
const rawLeads=[{id:approved.leadId,title:approved.name,tag:'Course',summary:approved.what,link:approved.link+'?utm_source=fixture',firstSeen:day},unverified,{id:dismissed.leadId,title:dismissed.name,tag:'Course',summary:dismissed.what,link:dismissed.link,firstSeen:day}];
const profile=await mkdtemp(join(tmpdir(),'scout-browser-'));
const downloads=await mkdtemp(join(tmpdir(),'scout-download-'));
let offlineFixture=false;
let server=createServer(async(req,res)=>{
  if(offlineFixture){res.writeHead(503);res.end();return}
  const p=new URL(req.url,'http://localhost').pathname;console.log('Fixture HTTP',p);
  const f=resolve(root,p==='/'?'index.html':p.slice(1));
  if(!f.startsWith(root)){res.writeHead(403);res.end();return}
  try{let body=await readFile(f);if(p==='/scout.json'){const data=JSON.parse(body);body=JSON.stringify({...data,updated:fixtureUpdated,items:[...data.items,approved,dismissed]})}if(p==='/leads.json'){const data=JSON.parse(body);body=JSON.stringify({...data,leads:rawLeads})}res.setHeader('Content-Type',({'html':'text/html','js':'text/javascript','json':'application/json','webmanifest':'application/manifest+json','png':'image/png'})[extname(f).slice(1)]||'application/octet-stream');res.end(body)}catch{res.writeHead(404);res.end()}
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
  const saved="JSON.parse(localStorage.getItem('freebies-scout')||'null')";
  await until("!!"+saved+" && !!navigator.serviceWorker.controller");
  const initial=await ev(saved+'.items.length');assert.ok(initial>=216);
  await until(saved+".items.some(x=>x.name==='Fixture Power BI supply chain analytics course'&&x.fit==='T'&&x.autoTopScore>=90)");
  assert.ok(await ev(saved+".deadlines.some(x=>x.what.includes('Fixture Power BI supply chain analytics course'))"));
  assert.ok(!(await ev(saved+".items.some(x=>x.name==='Fixture SQL free analytics course in Egypt')")));
  await until("!!document.getElementById('action-center') && document.getElementById('action-center').textContent.includes('Fixture Power BI supply chain analytics course')");
  await ev("(()=>{const x=document.querySelector('#action-center select[aria-label=\"Status of Fixture Power BI supply chain analytics course\"]');x.value='Applied';x.dispatchEvent(new Event('change',{bubbles:true}))})()");
  await until(saved+".items.some(x=>x.name==='Fixture Power BI supply chain analytics course'&&x.status==='In progress'&&x.actionStage==='Applied')");
  await ev("(()=>{const s=document.getElementById('ac-min');s.value='95';s.dispatchEvent(new Event('change',{bubbles:true}))})()");
  assert.equal(await ev(saved+'.ui.acMin'),95);console.log('PASS: Action Center, application tracking and persisted local preference');
  await ev("location.hash='leads'");await until("!!document.querySelector('[data-lpriority]')");await ev("document.querySelector('[data-lpriority]').click()");await until("document.getElementById('leadlist').textContent.includes('Fixture SQL free analytics course in Egypt') && document.getElementById('leadlist').textContent.includes('Priority review')");
  assert.ok(!(await ev("document.getElementById('leadlist').textContent.includes('Fixture Power BI supply chain analytics course')")));
  await ev("(()=>{const s=document.getElementById('ltopic');s.value='agriculture';s.dispatchEvent(new Event('change'))})()");await until("document.getElementById('leadlist').textContent.includes('Nothing here')");
  assert.equal(await ev(saved+'.ui.ltopic'),'agriculture');
  await ev("(()=>{const s=document.getElementById('ltopic');s.value='data';s.dispatchEvent(new Event('change'))})()");await until("document.getElementById('leadlist').textContent.includes('Fixture SQL free analytics course in Egypt')");assert.ok(await ev("document.getElementById('leadlist').textContent.includes('Reported deadline:')"));console.log('PASS: reported dates visibly marked unconfirmed');console.log('PASS: personalized topic filter and preference persistence');console.log('PASS: verified Top Pick auto-save, confirmed deadline, unverified priority queue and deduplication');
  await ev("location.hash='analytics'");await until("!!document.getElementById('analytics-dashboard')");
  assert.ok(await ev(saved+".analyticsActivity.some(x=>x.kind==='applied')"));
  await ev("(()=>{const c=document.getElementById('adaptive-on');c.checked=false;c.dispatchEvent(new Event('change',{bubbles:true}))})()");assert.equal(await ev(saved+'.ui.adaptive'),false);
  await ev("location.hash='freebies'");await until("!document.getElementById('v-freebies').hidden");
  await ev("(()=>{const q=document.getElementById('q');q.value='Fixture Power BI supply chain analytics course';q.dispatchEvent(new Event('input',{bubbles:true}))})()");
  const fixtureId=await ev(saved+".items.find(x=>x.name==='Fixture Power BI supply chain analytics course').id");
  await ev("Array.from(document.querySelectorAll('[data-edit]')).find(x=>x.dataset.edit==="+JSON.stringify(fixtureId)+").click()");
  await until("document.getElementById('dlg-item').open");await ev("(()=>{const f=document.getElementById('fi');f.savingEGP.value='125.50';f.skills.value='Power BI, SQL';f.requestSubmit()})()");
  assert.ok(await ev(saved+".items.some(x=>x.name==='Fixture Power BI supply chain analytics course'&&x.savingEGP===125.5&&x.skills==='Power BI, SQL')"));
  await ev("(()=>{const x=Array.from(document.querySelectorAll('select.sts')).find(x=>x.dataset.sid==="+JSON.stringify(fixtureId)+");x.value='Claimed';x.dispatchEvent(new Event('change',{bubbles:true}));if(document.getElementById('dlg-proof').open)document.getElementById('fp-skip').click()})()");
  await ev("location.hash='analytics'");await until("!document.getElementById('v-analytics').hidden");
  await until("document.getElementById('analytics-dashboard').textContent.includes('Power BI') && document.getElementById('analytics-dashboard').textContent.includes('125.5')");
  assert.ok(await ev(saved+".analyticsActivity.some(x=>x.kind==='completed')"));console.log('PASS: analytics activity, manual savings, skills and adaptive preference');
  for(const width of [360,412,1280]){
    await send('Emulation.setDeviceMetricsOverride',{width,height:820,deviceScaleFactor:1,mobile:width<600});
    await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value:width===412?'dark':'light'}]});
    for(const tab of ['today','leads','games','freebies','analytics','deadlines','more']){
      await ev('location.hash='+JSON.stringify(tab));await until("!document.getElementById("+JSON.stringify('v-'+tab)+").hidden");
      assert.equal(await ev("document.querySelectorAll('.tabs a').length"),4);
      assert.equal(await ev("getComputedStyle(document.querySelector('.top')).backgroundColor"),'rgb(217, 58, 38)');
      assert.equal(await ev("document.getElementById('hero-summary').hidden"),tab!=='today');
      if(tab==='today'){
        assert.equal(await ev("document.getElementById('duewrap').parentElement.id"),'hero-deadlines');
        assert.equal(await ev("getComputedStyle(document.querySelector('.stat:first-child')).backgroundColor"),'rgb(255, 204, 41)');
        assert.ok(await ev("document.querySelector('#hero-summary .stat').getBoundingClientRect().width>0"));
      }
      if(tab==='deadlines')assert.equal(await ev("document.getElementById('duewrap').parentElement.id"),'deadline-strip-host');
      if(tab==='freebies'){
        await ev("(()=>{const q=document.getElementById('q');q.value='';q.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('[data-lv=cards]').click()})()");
        await until("!!document.querySelector('.f-T .stub')");
        assert.equal(await ev("getComputedStyle(document.querySelector('.f-T .stub')).backgroundColor"),'rgb(255, 204, 41)');
      }

      const overflow=await ev("Array.from(document.querySelectorAll('.tabs a,.finder,#hero-summary:not([hidden]) .stat,section[id^=v-]:not([hidden]) .tc,section[id^=v-]:not([hidden]) .ld,section[id^=v-]:not([hidden]) .panel')).filter(x=>x.getBoundingClientRect().right>innerWidth+2).map(x=>x.className).slice(0,4)");
      assert.deepEqual(overflow,[],tab+' width '+width+' '+JSON.stringify(overflow));
    }
    console.log('PASS: five-tab layout and seven routes at '+width+'px');
  }
  await ev("location.hash='more'");await until("!document.getElementById('v-more').hidden");
  for(const theme of ['light','dark']){
    await ev("document.querySelector('[data-theme-set="+theme+"]').click()");
    assert.equal(await ev("document.documentElement.dataset.theme"),theme);
    assert.equal(await ev("getComputedStyle(document.documentElement).getPropertyValue('--bg').trim().toLowerCase()"),theme==='light'?'#faf9f6':'#191b20');
    assert.equal(await ev("getComputedStyle(document.documentElement).getPropertyValue('--red').trim().toLowerCase()"),'#d93a26');
  }
  const relaxed=await ev("getComputedStyle(document.querySelector('#v-more .panel')).padding");
  await ev("document.querySelector('[data-density-set=compact]').click()");
  assert.equal(await ev(saved+".ui.density"),'compact');
  assert.equal(await ev("document.documentElement.dataset.density"),'compact');
  assert.notEqual(await ev("getComputedStyle(document.querySelector('#v-more .panel')).padding"),relaxed);
  assert.ok(await ev("document.querySelector('[data-density-set=compact]').getBoundingClientRect().height>=44"));
  const densityOrigin=await ev('performance.timeOrigin');await send('Page.reload');
  await until("performance.timeOrigin!=="+densityOrigin+" && document.documentElement.dataset.density==='compact' && !document.getElementById('v-more').hidden");
  assert.equal(await ev("document.querySelector('[data-density-set=compact]').getAttribute('aria-pressed')"),'true');
  await ev("document.querySelector('[data-density-set=comfortable]').click();document.querySelector('[data-theme-set=auto]').click()");
  assert.equal(await ev(saved+".ui.density"),'comfortable');
  console.log('PASS: classic red-and-gold identity in both themes, accessible density controls and persistence across reload');
  await send('Emulation.clearDeviceMetricsOverride');
  await ev("(()=>{const q=document.getElementById('everywhere');q.value='Fixture';q.dispatchEvent(new Event('input'))})()");
  await until("['edit','edd','lsave'].every(k=>document.querySelector('#matches [data-'+k+']'))");
  await ev("document.querySelector('#matches [data-edit]').click()");await until("document.getElementById('dlg-item').open");await ev("document.getElementById('dlg-item').close()");
  await ev("location.hash='leads'");await until("!!document.getElementById('min-lead')");
  await ev("(()=>{const s=document.getElementById('min-lead');s.value='90';s.dispatchEvent(new Event('change'))})()");
  assert.ok(!(await ev("document.getElementById('leadlist').textContent.includes('Fixture SQL')")));
  await ev("document.getElementById('reset-leads').click()");await until("document.getElementById('leadlist').textContent.includes('Fixture SQL')");
  await ev("document.querySelector('#leadlist [data-quick]').click()");
  await until(saved+".items.some(x=>x.originLeadId==='fixture-raw'&&x.added==='From leads')");
  console.log('PASS: cross-section search, score filter, reset and quick save');
  for(const tab of ['today','leads','games','deadlines','more']){await ev('location.hash='+JSON.stringify(tab));await until("!document.getElementById("+JSON.stringify('v-'+tab)+").hidden")}
  await ev("(async()=>{window.fixturePrompts=[];window.confirm=x=>{window.fixturePrompts.push(x);return true};const backup={app:'Freebies Scout',backupVersion:1,exportedOn:'2026-12-21',state:{v:2,seed:JSON.parse(document.getElementById('seed').textContent).version,items:[{name:'Fixture SQL',id:'fixture-sql',status:'Claimed',note:'keep this note',edited:true,fit:'T'},{name:'Fixture Power BI supply chain analytics course',id:'fixture-approved-custom',status:'To do',note:'My choice',edited:true,fit:'N',link:'https://official.example/approved'}],dismissed:['fixture-dismissed'],deadlines:[{what:'Fixture deadline',id:'fixture-due',date:'2027-01-01'}],deleted:{items:['sqlbolt interactive sql lessons'],deadlines:['removed deadline']}}};const transfer=new DataTransfer();transfer.items.add(new File([JSON.stringify(backup)],'fixture.json'));const input=document.getElementById('f-backup');input.files=transfer.files;input.dispatchEvent(new Event('change'));})()");
  await until(saved+".items.some(x=>x.id==='fixture-sql')");
  const result=await ev("({prompts:window.fixturePrompts,record:"+saved+".items.find(x=>x.id==='fixture-sql'),deleted:"+saved+".deleted})");
  assert.ok(result.prompts[0].includes('2026-12-21')&&result.prompts[0].includes('2 freebies, 1 deadlines'));assert.ok(result.prompts[1].includes('Download a backup'));assert.equal(result.record.note,'keep this note');assert.equal(result.record.status,'Claimed');assert.deepEqual(result.deleted.deadlines,['removed deadline']);
  let downloaded=false;for(let i=0;i<50;i++){if((await readdir(downloads)).some(n=>n.startsWith('freebies-scout-before-restore')&&n.endsWith('.json'))){downloaded=true;break}await pause(200)}assert.ok(downloaded,'Pre-restore backup file missing');
  console.log('PASS: real-browser backup date/count preview, pre-restore download, status and deletion markers');
  await ev("(()=>{const b={items:[{name:'Fixture SQL',id:'other-sql',note:'phone note',status:'To do'},{name:'Fixture additional device record',id:'extra-phone',note:'phone only'}],deadlines:[],deleted:{items:[],deadlines:[]}};const t=new DataTransfer();t.items.add(new File([JSON.stringify(b)],'merge.json'));const f=document.getElementById('f-merge');f.files=t.files;f.dispatchEvent(new Event('change'))})()");
  await until("document.getElementById('dlg-merge').open");
  assert.ok(await ev("document.getElementById('merge-summary').textContent.includes('1 new records, 1 conflicts')"));
  assert.ok(await ev("document.getElementById('merge-conflicts').textContent.includes('phone note')"));
  await ev("document.getElementById('merge-form').requestSubmit()");
  await until(saved+".items.some(x=>x.id==='extra-phone')");
  assert.equal(await ev(saved+".items.find(x=>x.id==='fixture-sql').note"),'keep this note');
  assert.equal(await ev(saved+".items.find(x=>x.id==='fixture-sql').status"),'Claimed');
  assert.ok(await ev(saved+".deleted.items.includes('sqlbolt interactive sql lessons')"));
  console.log('PASS: cross-device merge previews conflicts, keeps local choice, adds new records and retains deletions');

  let oldOrigin=await ev('performance.timeOrigin');await send('Page.reload');await until("performance.timeOrigin!=="+oldOrigin+" && !!navigator.serviceWorker.controller && "+saved+".items.some(x=>x.id==='fixture-sql') && !document.getElementById('v-more').hidden");
  assert.equal(await ev(saved+".items.find(x=>x.id==='fixture-sql').note"),'keep this note');
  assert.ok(await ev(saved+".deleted.items.includes('sqlbolt interactive sql lessons')"));assert.equal(await ev(saved+".items.find(x=>x.id==='fixture-approved-custom').fit"),'N');assert.equal(await ev(saved+".items.find(x=>x.id==='fixture-approved-custom').note"),'My choice');assert.ok(!(await ev(saved+".items.some(x=>x.name==='Fixture dismissed engineering course')")));console.log('PASS: progress survives reload, edited fit and dismissed lead preserved');
  const swVersion=(await readFile(join(root,'sw.js'),'utf8')).match(/const V = '([^']+)'/)[1];
  await until("caches.open("+JSON.stringify(swVersion)+").then(c=>c.keys()).then(k=>k.some(x=>x.url.endsWith('scout.json'))&&k.some(x=>x.url.endsWith('leads.json')))");
  offlineFixture=true;
  await send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
  oldOrigin=await ev('performance.timeOrigin');await send('Page.reload');await until("performance.timeOrigin!=="+oldOrigin+" && !!navigator.serviceWorker.controller && "+saved+".items.some(x=>x.id==='fixture-sql') && !document.getElementById('v-more').hidden");
  assert.equal(await ev(saved+".items.find(x=>x.id==='fixture-sql').note"),'keep this note');
  await until("document.getElementById('robot-status').textContent.includes('leads on file') && document.getElementById('scout-status').textContent.includes('Last update')");
  console.log('PASS: offline reopen and cached feeds with notes intact');
  offlineFixture=false;
  await send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});
  await ev("(()=>{window.fixtureOriginalSet=Storage.prototype.setItem;Storage.prototype.setItem=function(){throw Error('quota fixture')};let count=0;window.confirm=()=>++count===1;const data=new DataTransfer();data.items.add(new File([JSON.stringify({items:[{name:'Bad write'}],deadlines:[]})],'failed.json'));const input=document.getElementById('f-backup');input.files=data.files;input.dispatchEvent(new Event('change'))})()");
  await until("document.getElementById('toast-t').textContent.includes('Current progress was kept')");
  await ev("Storage.prototype.setItem=window.fixtureOriginalSet");
  assert.ok(await ev(saved+".items.some(x=>x.id==='fixture-sql')"));console.log('PASS: failed restore keeps stored progress');
}catch(e){console.error(e);process.exitCode=1}finally{ws?.close();chrome.kill();server.close()}
