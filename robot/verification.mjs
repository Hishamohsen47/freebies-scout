// Deterministic evidence: feed statements are not proof of offer validity.
const MONTHS='january february march april may june july august september october november december'.split(' ');
const AR_MONTHS=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
export const cairoDay=(now=new Date())=>new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
const validDay=s=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
const digits=s=>s.replace(/[٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)%16));
const dateOf=(y,m,d)=>{const s=[y,String(m).padStart(2,'0'),String(d).padStart(2,'0')].join('-');return validDay(s)?s:null};
export function extractDeadline(value){
  const text=digits(String(value||'')).replace(/\s+/g,' ');
  // Require an explicit closing label and full year. Ignore publication/event dates, relative dates and ambiguous numeric formats.
  const labels=/(?:\b(?:application|registration|submission|entry)\s+deadline\b|\bdeadline\b|\b(?:applications?|registration|submissions?|entries)\s+clos(?:e|es|ing)\b|\bapply\s+by\b|آخر موعد(?: للتقديم| للتسجيل)?|الموعد النهائي(?: للتقديم| للتسجيل)?|يغلق التسجيل|يغلق التقديم)\s*(?:is\s+|on\s+|by\s+|في\s+|هو\s+)?[:：–—-]?\s*/giu;
  const found=new Set();let unknown=false;
  for(const match of text.matchAll(labels)){
    const t=text.slice(match.index+match[0].length,match.index+match[0].length+70);
    let m=t.match(/^(\d{4})-(\d{2})-(\d{2})(?!\d)/),date;
    if(m)date=dateOf(m[1],+m[2],+m[3]);
    else if(m=t.match(/^(\d{1,2})(?:st|nd|rd|th)?\s+([\p{L}]+)\.?,?\s+(\d{4})(?!\d)/iu)){
      const mon=MONTHS.findIndex(x=>x===m[2].toLowerCase()||x.slice(0,3)===m[2].toLowerCase());const ar=AR_MONTHS.indexOf(m[2]);
      date=dateOf(m[3],(mon>=0?mon:ar)+1,+m[1]);
    }else if(m=t.match(/^([A-Za-z]+)\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})(?!\d)/i)){
      const mon=MONTHS.findIndex(x=>x===m[1].toLowerCase()||x.slice(0,3)===m[1].toLowerCase());date=dateOf(m[3],mon+1,+m[2]);
    }
    if(date)found.add(date);else unknown=true;
  }
  return found.size===1&&!unknown?{date:[...found][0],confidence:'reported'}:found.size>1||unknown&&found.size?{date:null,confidence:'ambiguous'}:null;
}
export function assessLead({title='',summary='',link='',kind='',checkedOn='',previous=null},today){
  const text=title+' '+summary;
  const deadline=extractDeadline(text);
  const risk=[];
  if(/\b(?:processing fee|application fee|upfront fee|advance fee|pay to apply|refundable deposit|wire transfer|guaranteed income|guaranteed job|free trial|credit card required)\b|رسوم التقديم|رسوم التسجيل|ادفع مقدمًا/iu.test(text.replace(/\b(?:no|zero|without)\s+(?:an?\s+)?(?:processing|application|upfront|advance)\s+fee\b/giu,'')))risk.push('Payment or misleading-offer signal');
  if(/\b(?:excluding Egypt|except Egypt|not (?:eligible|available) in Egypt|US citizens only|UK residents only|undergraduate students only)\b|غير متاح في مصر|باستثناء مصر/iu.test(text))risk.push('Eligibility restriction');
  if(!/^https:\/\//i.test(link))risk.push('Non-HTTPS link');
  const official=(kind==='ashby'&&/^https:\/\/jobs\.ashbyhq\.com\//i.test(link))||(kind==='greenhouse'&&/^https:\/\/(?:job-boards|boards)\.greenhouse\.io\//i.test(link));
  const listing=official&&checkedOn===today?{checkedOn,source:'Employer job-board API'}:previous?.listing||null;
  return {deadline:deadline||null,risk,listing};
}
// This is a review hint, not an assertion that an opportunity has closed.
export function leadAvailability(verification,today){
  if(verification?.risk?.length)return 'caution';
  const d=verification?.deadline;
  if(d?.confidence==='reported'&&validDay(d.date)&&d.date<today)return 'reported-past';
  if(d?.confidence==='ambiguous')return 'ambiguous';
  if(verification?.listing?.checkedOn===today)return 'listed';
  if(verification?.listing)return 'listing-stale';
  return 'unchecked';
}

const OFFICIAL_HOSTS=new Set(['sqlbolt.com','learning.sap.com','learn.microsoft.com','academy.hubspot.com','www.worldphoto.org','support.google.com','polyhaven.com','huggingface.co','blogs.solidworks.com']);
export async function checkOfficialLink(link,day,fetcher=fetch){
  let u;try{u=new URL(link)}catch{return null}
  if(u.protocol!=='https:'||u.username||u.password||u.port||!OFFICIAL_HOSTS.has(u.hostname))return null;
  try{
    // Never follow redirects or visit arbitrary lead URLs. A response is link evidence, not offer verification.
    const opts={redirect:'manual',signal:AbortSignal.timeout(6500)};
    let r=await fetcher(u.href,{...opts,method:'HEAD'});
    // Some providers return a different HEAD response. Confirm missing status with a normal GET; discard the body.
    if([404,410,405,501].includes(r.status)){r=await fetcher(u.href,{...opts,method:'GET'});await r.body?.cancel().catch(()=>{});}
    const status=r.status;
    return {link,checkedOn:day,state:status===404||status===410?'missing':status>=200&&status<300?'reachable':'unknown',httpStatus:status};
  }catch{return {link,checkedOn:day,state:'unknown'}}
}

