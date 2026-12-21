// Daily Telegram notification digest. Only public curated/collected opportunities enter this process.
import { readFile, writeFile } from 'node:fs/promises';
import { buildNotifications, markDelivered, preferences } from './notifications.mjs';
import { cairoDay } from './verification.mjs';
const TOKEN=(process.env.TELEGRAM_BOT_TOKEN||'').trim(),CHAT=(process.env.TELEGRAM_CHAT_ID||'').trim();
const APP='https://hishamohsen47.github.io/freebies-scout/';
if(!TOKEN||!CHAT){console.log('Configure the private Telegram bot and destination secrets to enable notifications.');process.exit(0)}
const TODAY=cairoDay(),LEADS=new URL('../leads.json',import.meta.url);
const read=async(path,fallback)=>{try{return JSON.parse(await readFile(path,'utf8'))}catch{return fallback}};
const leadsDoc=await read(LEADS,{leads:[]});
if(leadsDoc.lastMessage===TODAY){console.log('Already delivered today. Duplicate digest suppressed.');process.exit(0)}
const html=await readFile(new URL('../index.html',import.meta.url),'utf8'),m=html.match(/<script type="application\/json" id="seed">([\s\S]*?)<\/script>/);
const seed=m?JSON.parse(m[1].replace(/<\\\//g,'</')):{deadlines:[]};
const scout=await read(new URL('../scout.json',import.meta.url),{}),settings=await read(new URL('./notifications.json',import.meta.url),{});
let games=[];const prefs=preferences(settings);
if(prefs.frequency!=='off'&&prefs.games&&(prefs.frequency==='daily'||new Date(TODAY+'T00:00:00Z').getUTCDay()===0)&&(!prefs.topics.length||prefs.topics.includes('gaming'))){try{const r=await fetch('https://www.gamerpower.com/api/giveaways?type=game&platform=pc&sort-by=date',{signal:AbortSignal.timeout(8000),headers:{'user-agent':'FreebiesScout/1.0'}});if(r.ok){const g=await r.json();if(Array.isArray(g))games=g.slice(0,60)}}catch{}}
const plan=buildNotifications({today:TODAY,leadsDoc,scout,seed,settings,ledger:leadsDoc.notificationLedger,games});
const esc=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const parts=['<b>Freebies Scout — '+TODAY+'</b>'],sent=[];
const sections=[['deadlines','Confirmed deadlines'],['top','Verified Top Picks'],['review','Priority review'],['reported','Reported deadlines — unconfirmed'],['games','New free PC games (check availability)']];
for(const [group,label] of sections){
 const rows=plan[group].slice(0,group==='deadlines'?6:4);if(!rows.length)continue;
 const lines=[];
 for(const x of rows){const name=esc(x.name),line='• '+(x.link?'<a href="'+esc(x.link)+'">'+name+'</a>':name)+' — '+esc(x.details)+(group==='top'||group==='review'?' ('+x.score+'/100)':'');
  if(parts.join('\n').length+lines.join('\n').length+line.length+150>3500)break;
  lines.push(line);sent.push(x.key);}
 if(lines.length)parts.push('\n<b>'+label+'</b>\n'+lines.join('\n'));
}
if(plan.summary){parts.push('\n<b>Weekly discovery summary</b>\n'+plan.summary.discovered+' leads found in the past 7 days; '+plan.summary.verified+' currently checked offers in scope. Open the app for your private progress.');sent.push(plan.summary.key)}
if(!sent.length){console.log('No new priority alerts or deadline milestones.');process.exit(0)}
parts.push('\n<a href="'+APP+'">Open Freebies Scout</a>');
const result=await fetch('https://api.telegram.org/bot'+TOKEN+'/sendMessage',{method:'POST',headers:{'content-type':'application/json'},signal:AbortSignal.timeout(15000),body:JSON.stringify({chat_id:CHAT,text:parts.join('\n'),parse_mode:'HTML',disable_web_page_preview:true})}).catch(()=>null);
if(!result?.ok){console.error('Telegram delivery failed; alerts remain eligible for retry.');process.exit(1)}
const body=await result.json().catch(()=>({}));if(!body.ok){console.error('Telegram delivery was not confirmed.');process.exit(1)}
leadsDoc.lastMessage=TODAY;leadsDoc.notificationLedger=markDelivered(plan.ledger,sent,TODAY);
await writeFile(LEADS,JSON.stringify(leadsDoc,null,1)+'\n');console.log('Delivered '+sent.length+' notifications.');
