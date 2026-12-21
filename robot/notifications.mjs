import { scoreOpportunity, canonicalOpportunityURL, opportunityDate, opportunityAge, sameOpportunity } from './scoring.mjs';
import { leadAvailability } from './verification.mjs';
import { topicOf } from './lead-topics.mjs';

export const DEFAULTS={frequency:'daily',minimumScore:70,topics:[],deadlineReminders:true,weeklySummary:true,games:true};
export function preferences(input={}){
 input=input&&typeof input==='object'?input:{};
 const min=Number(input.minimumScore);
 return {frequency:['daily','weekly','off'].includes(input.frequency)?input.frequency:DEFAULTS.frequency,minimumScore:Number.isFinite(min)?Math.min(100,Math.max(70,Math.round(min))):70,
 topics:Array.isArray(input.topics)?input.topics.filter(x=>typeof x==='string').slice(0,20):[],deadlineReminders:input.deadlineReminders!==false,weeklySummary:input.weeklySummary!==false,games:input.games!==false};
}
const safeLink=value=>{const u=canonicalOpportunityURL(value);return u&&/^https:\/\//i.test(u)?u:''};
const clean=s=>String(s||'').trim().slice(0,160);
const dayGap=(today,date)=>opportunityDate(date)?opportunityAge(date,today):null;
const keyOf=(kind,identity,suffix='')=>kind+':'+identity+(suffix?':'+suffix:'');
export function buildNotifications({today,leadsDoc={},scout={},seed={},settings={},ledger={},games=[]}){
 const prefs=preferences(settings),seen=Object.fromEntries(Object.entries(ledger||{}).filter(([k,v])=>opportunityDate(v)&&dayGap(v,today)>=0&&dayGap(v,today)<=90).slice(-1000));
 const out={top:[],review:[],deadlines:[],reported:[],games:[],summary:null,ledger:seen};
 if(prefs.frequency==='off'||!opportunityDate(today))return out;
 const dow=new Date(today+'T00:00:00Z').getUTCDay(),digest=prefs.frequency==='daily'||dow===0;
 const allows=x=>!prefs.topics.length||prefs.topics.includes(topicOf(x));
 const raw=Array.isArray(leadsDoc.leads)?leadsDoc.leads:[],offers=Array.isArray(scout.items)?scout.items:[];
 const officialMissing=e=>(leadsDoc.officialChecks||[]).some(c=>c.link===e.link&&c.checkedOn===today&&c.state==='missing');
 const conflict=l=>['caution','reported-past','ambiguous'].includes(leadAvailability(l?.verification,today));
 const add=(group,key,name,link,details,score)=>{if(!seen[key]&&!out[group].some(x=>x.key===key)&&clean(name))out[group].push({key,name:clean(name),link:safeLink(link),details,score});};
 const verified=[];
 for(const e of offers){
  if(!e||!allows(e)||officialMissing(e)||!safeLink(e.link))continue;
  const related=raw.find(l=>sameOpportunity(e,l));if(conflict(related))continue;
  const m=scoreOpportunity({...e,verification:related?.verification},e,today);
  if(m.verified)verified.push(e);
  if(digest&&m.auto&&m.score>=prefs.minimumScore)add('top',keyOf('top',safeLink(e.link)),e.name,e.link,'Verified Top Pick',m.score);
 }
 if(digest)for(const l of raw){
  const age=dayGap(l.firstSeen,today);if(age===null||age<0||age>(prefs.frequency==='weekly'?6:1)||!allows(l)||conflict(l)||!safeLink(l.link))continue;
  if(offers.some(e=>sameOpportunity(e,l)))continue;
  const m=scoreOpportunity(l,null,today);
  if(m.tier==='priority'&&m.score>=prefs.minimumScore)add('review',keyOf('review',safeLink(l.link)),l.title,l.link,l.tag==='Job'?'Job — requirements need review':'Unverified — review first',m.score);
 }
 if(prefs.deadlineReminders){
  const dates=new Map();
  const put=(name,date,link)=>{if(clean(name)&&opportunityDate(date))dates.set(clean(name).toLowerCase(),{name,date,link});};
  for(const r of seed.deadlines||[])if(Array.isArray(r)&&r[6]==='Confirmed')put(r[4],r[2]||r[0],'');
  for(const d of scout.deadlines||[])if(d&&d.what){if(d.confidence==='Confirmed')put(d.what,d.end||d.date,d.link);else dates.delete(clean(d.what).toLowerCase());}
  for(const e of verified){if(e.closesOn)put(e.name,e.closesOn,e.link);}
  const unique=new Set();
  for(const d of [...dates.values()].reverse()){
   const n=dayGap(today,d.date);if(![7,3,1,0].includes(n))continue;
   const norm=clean(d.name).toLowerCase().replace(/\s*[-–—]\s*closes$/,'')+'|'+d.date;if(unique.has(norm))continue;unique.add(norm);
   add('deadlines',keyOf('deadline',norm,String(n)),d.name,d.link,n===0?'Due today':n===1?'Due tomorrow':n+' days remaining',100-n);
  }
  if(digest)for(const l of raw){
   const d=l.verification?.deadline,n=dayGap(today,d?.date);if(!allows(l)||d?.confidence!=='reported'||n===null||n<0||n>7||conflict(l)||!safeLink(l.link))continue;
   add('reported',keyOf('reported',safeLink(l.link),d.date),l.title,l.link,'Reported date '+d.date+' — confirm first',100-n);
  }
 }
 if(digest&&prefs.games&&(!prefs.topics.length||prefs.topics.includes('gaming')))for(const g of games){const link=safeLink(g.open_giveaway_url||g.gamerpower_url),date=String(g.end_date||'').slice(0,10);if(!link||opportunityDate(date)&&date<today)continue;add('games',keyOf('game',String(g.id||link)),g.title,link,opportunityDate(date)?'Reported end '+date:'Check availability',0);}
 for(const group of ['top','review','deadlines','reported','games'])out[group].sort((a,b)=>b.score-a.score||a.name.localeCompare(b.name));
 if(prefs.weeklySummary&&dow===5&&!seen['weekly:'+today]){
  const recent=raw.filter(l=>{const n=dayGap(l.firstSeen,today);return n!==null&&n>=0&&n<7;});
  out.summary={key:'weekly:'+today,discovered:recent.length,verified:verified.length};
 }
 return out;
}
export function markDelivered(ledger,keys,today){return Object.fromEntries([...Object.entries(ledger||{}),...keys.map(k=>[k,today])].slice(-1000))}
