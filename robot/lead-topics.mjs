import { eligibleLocation } from './lead-rules.mjs';
/* TOPICS START */
const TOPIC_LABELS = Object.freeze({
  career:'Career & remote jobs', ai:'AI & cloud', data:'Data & certifications',
  business:'Business & e-commerce', creative:'Creative & design', engineering:'Engineering & materials',
  agriculture:'Agriculture', local:'Egypt & personal development', travel:'Travel & scholarships',
  gaming:'Gaming & software', other:'Other'
});
function topicOf(lead){
  if(lead?.topic&&Object.prototype.hasOwnProperty.call(TOPIC_LABELS,lead.topic))return lead.topic;
  const tag=String(lead?.tag||lead?.category||'');
  const text=[lead?.title,lead?.name,tag,lead?.summary,lead?.what].filter(Boolean).join(' ');
  if(/^(job|remote work)$/i.test(tag)||/\b(remote jobs?|remote roles?|career openings?|hiring|vacanc\w*)\b|وظائف|فرص عمل/i.test(text))return 'career';
  if(/agricultur\w*|potato\w*|farmers?|farming|irrigation|crop\w*|agri-food|زراعة|بطاطس|مزارع|ري المحاصيل/i.test(text))return 'agriculture';
  if(/\b(solidworks|ansys|cad|cae|simulation|materials engineering|manufactur\w*|engineering)\b|هندسة|تصنيع|محاكاة/i.test(text))return 'engineering';
  if(/\b(ai|artificial intelligence|machine learning|cloud|gemini|llm|agents?|hugging face|openai|aws|azure)\b|ذكاء اصطناعي|حوسبة سحابية/i.test(text))return 'ai';
  if(/\b(power bi|tableau|sql|sap|data analytics|data analysis|data tools|data analyst|supply chain|logistics|procurement|certific\w*|exam voucher)\b|تحليل البيانات|سلاسل الإمداد|شهادة/i.test(text))return 'data';
  if(/e-?commerce|shopify|small business|merchant|entrepreneur|marketing|startup|accelerat\w*|ad credit|مشروعات صغيرة|تجارة إلكترونية|تسويق|ريادة الأعمال/i.test(text))return 'business';
  if(/photograph\w*|filmmak\w*|lightroom|premiere|photoshop|davinci|blender|creative|design|presets?|plugins?|تصوير|أفلام|تصميم/i.test(text))return 'creative';
  if(/gaming|game giveaway|free game|dlc|software giveaway|shareware|software|ألعاب/i.test(text))return 'gaming';
  if(/scholarship|fully funded|fellowship|travel grant|exchange program|منحة|سفر/i.test(text))return 'travel';
  if(/egypt|cairo|alexandria|language|fitness|culture|workshop|event|مصر|القاهرة|لغة|ورشة|مهرجان/i.test(text))return 'local';
  return 'other';
}
/* TOPICS END */

export { TOPIC_LABELS, topicOf };

// Reserve a small place for each topic, then fill unused slots in original rank order.
export function balancedLeads(leads,limit=300,reserve=12){
  const max=Math.max(0,Math.floor(limit)),perTopic=Math.max(0,Math.min(Math.floor(reserve),Math.floor(max/Object.keys(TOPIC_LABELS).length)));
  const keep=new Set(),counts=new Map();
  for(const lead of leads){
    const key=topicOf(lead),n=counts.get(key)||0;
    if(n<perTopic&&keep.size<max){keep.add(lead);counts.set(key,n+1)}
  }
  for(const lead of leads){if(keep.size>=max)break;keep.add(lead)}
  return leads.filter(l=>keep.has(l)).slice(0,max);
}

// Bounded network workers, with processing returned in original source order.
export async function orderedFetch(sources,limit,fetchOne){
  let next=0;
  const results=new Array(sources.length);
  async function worker(){
    while(next<sources.length){
      const index=next++;
      try{results[index]={ok:true,value:await fetchOne(sources[index])}}catch(error){results[index]={ok:false,error}}
    }
  }
  await Promise.all(Array.from({length:Math.min(Math.max(1,limit),sources.length)},worker));
  return results;
}
export function parseAshby(json){
  const data=JSON.parse(json);
  if(!Array.isArray(data.jobs))throw new Error('invalid Ashby response');
  const output=[];
  for(const j of data.jobs){
    if(!j?.title||!/^https:\/\/jobs\.ashbyhq\.com\//i.test(j.jobUrl||'')||j.isListed===false)continue;
    if(j.workplaceType?j.workplaceType!=='Remote':j.isRemote!==true)continue;
    const locations=[{location:j.location,address:j.address},...(Array.isArray(j.secondaryLocations)?j.secondaryLocations:[])];
    const eligible=locations.filter(l=>l&&(!/\b(exclud\w*|except|not|ineligible)\b/i.test(l.location||''))&&(eligibleLocation(l.location)||/^(egypt|eg)$/i.test(l.address?.addressCountry||'')));
    if(!eligible.length)continue;
    const where=eligible.map(l=>[l.location,l.address?.addressCountry].filter(Boolean).join(', ')).join('; ');
    output.push({title:j.title,link:j.jobUrl,date:j.publishedAt||'',desc:'Open to: '+where+'. '+String(j.descriptionPlain||'').slice(0,500),src:''});
  }
  return output.slice(0,60);
}
