function opportunityName(s){return String(s||'').trim().toLowerCase().replace(/\s+/g,' ')}
function canonicalOpportunityURL(value){
  try{
    const raw=String(value||'');const markdown=raw.match(/\]\((https?:\/\/[^)\s]+)\)/);
    const u=new URL(markdown?markdown[1]:raw);
    if(!['http:','https:'].includes(u.protocol))return '';
    u.hash='';for(const k of [...u.searchParams.keys()])if(/^utm_|^(fbclid|gclid|mc_cid|mc_eid)$/i.test(k))u.searchParams.delete(k);
    u.searchParams.sort();if(u.pathname!=='/')u.pathname=u.pathname.replace(/\/+$/,'');
    return u.href;
  }catch(e){return ''}
}
function opportunityDate(value){return /^\d{4}-\d{2}-\d{2}$/.test(String(value||''))&&Number.isFinite(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value}
function opportunityAge(a,b){return Math.round((Date.parse(a)-Date.parse(b))/86400000)}
function trustedEvidence(e,today){
  if(!e||!String(e.name||'').trim()||!/^https:\/\//i.test(String(e.link||''))||!opportunityDate(e.checkedOn)||!opportunityDate(today))return {eligible:false,free:false,current:false,verified:false};
  const age=opportunityAge(today,e.checkedOn);
  const current=age>=0&&age<=(e.closesOn?14:30)&&(!e.closesOn||(opportunityDate(e.closesOn)&&e.closesOn>=today));
  const official=canonicalOpportunityURL(e.link);
  if(!official||/^(news\.google\.com|google\.[^/]+)$/i.test(new URL(official).hostname))return {eligible:false,free:false,current:false,verified:false};
  const eligibility=String(e.eligibility||'');
  const cost=String(e.cost||'');
  const blocked=/\b(exclud\w*|except|ineligible|not eligible|not available|undergraduate|high school|under\s+\d+|aged?\s+\d+\s*[-–]\s*\d+|students? only|citizens only)\b|غير متاح|باستثناء|للطلاب فقط/i;
  const eligible=!blocked.test(eligibility)&&(/egypt|worldwide|all countries|public (access|download)|any google user|مصر|المصريين|جميع الدول/i.test(eligibility)||e.eligibilityConfirmed===true);
  const free=!/\b(trial|paid|fee|deposit|subscription|purchase|partial)\b|رسوم|مدفوع/i.test(cost)&&/\bfree\b|fully funded|cc0|مجان|ممولة بالكامل/i.test(cost);
  return {eligible,free,current,verified:eligible&&free&&current};
}
function verificationState(v,today){
  if(v?.risk?.length)return 'caution';
  if(v?.deadline?.confidence==='reported'&&opportunityDate(v.deadline.date)&&v.deadline.date<today)return 'reported-past';
  if(v?.deadline?.confidence==='ambiguous')return 'ambiguous';
  if(v?.listing?.checkedOn===today)return 'listed';
  if(v?.listing)return 'listing-stale';
  return 'unchecked';
}
function verificationLabel(v,today){return ({caution:'Caution: review restrictions or fees','reported-past':'Reported deadline passed',ambiguous:'Conflicting deadline details',listed:'On employer board today; requirements not confirmed','listing-stale':'Employer listing needs recheck',unchecked:'Unverified'})[verificationState(v,today)]}
function scoreOpportunity(item,evidence,today){
  const title=String(item?.title||item?.name||'');
  const category=String(item?.tag||item?.category||'');
  const description=[title,category,item?.summary,item?.what,evidence?.what].filter(Boolean).join(' ');
  const strong=/\b(ai|artificial intelligence|machine learning|analytics|data analysis|data analyst|data tools|power bi|tableau|sql|python|sap|supply chain|procurement|logistics|engineering|remote work|remote job|e-?commerce|marketing|portfolio|automation|certification exam|exam voucher|photograph\w*|filmmak\w*|video edit|creative assets|cc0|agricultur|small business)\b|تحليل البيانات|ذكاء اصطناعي|سلاسل الإمداد|تسويق|هندسة|عمل عن بعد|تصوير|تجارة إلكترونية/i.test(description);
  const medium=/\b(course|training|certificate|workshop|scholarship|grant|competition|job|software|gaming|design|language|fellowship|event|startup|internship)\b|دورة|تدريب|منحة|مسابقة|وظيفة|شهادة|ورشة/i.test(description);
  const raw=[title,item?.summary,item?.what].filter(Boolean).join(' ');
  const verified=trustedEvidence(evidence,today);
  const fitBlocked=/^(not for you|x)$/i.test(String(evidence?.fit||''));
  const blocked=/\b(exclud\w* egypt|not (?:available|eligible) in egypt|paid only|free trial|undergraduate students only)\b|غير متاح في مصر|للطلاب فقط/i.test(raw);
  const local=/egypt|egyptian|cairo|alexandria|worldwide|مصر|المصري|القاهرة|الإسكندرية/i.test(raw);
  const freeText=/\bfree\b|fully funded|CC0|مجان|ممولة بالكامل/i.test(raw);
  const urgency=opportunityDate(evidence?.closesOn)?opportunityAge(evidence.closesOn,today):null;
  const points={
    relevance:strong?30:medium?18:6,
    eligibility:verified.eligible&&verified.current?20:local&&!blocked?15:0,
    cost:verified.free&&verified.current?20:freeText&&!blocked?15:(category==='Job'?7:0),
    credibility:verified.verified?10:canonicalOpportunityURL(item?.link)?5:3,
    practical:strong?10:medium?6:2,
    urgency:verified.current?(urgency===null?5:urgency>=0&&urgency<=14?10:6):/deadline|closes?|apply now|applications? open|التقديم|التسجيل|يغلق/i.test(raw)?5:2
  };
  const score=Object.values(points).reduce((a,b)=>a+b,0);
  const caution=['caution','reported-past','ambiguous'].includes(verificationState(item?.verification,today));
  const auto=verified.verified&&score>=90&&!fitBlocked&&!blocked&&!caution;
  return {score,points,auto,verified:verified.verified,tier:auto?'top':score>=70&&!fitBlocked&&!blocked&&!caution?'priority':score>=40&&!blocked?'regular':'low',
    reasons:[strong?'Strong profile match':medium?'Related opportunity':'Limited profile match',verified.eligible&&verified.current?'Eligibility checked':local?'Egypt/worldwide mentioned; review required':'Eligibility unconfirmed',verified.free&&verified.current?'Free access checked':freeText?'Free access mentioned; review required':'Cost unconfirmed']};
}
function sameOpportunity(offer,lead){
  if(!offer||!lead)return false;
  if((offer.leadId&&offer.leadId===lead.id)||(Array.isArray(offer.leadIds)&&offer.leadIds.includes(lead.id)))return true;
  const a=canonicalOpportunityURL(offer.link),b=canonicalOpportunityURL(lead.link);
  return !!(a&&b&&a===b);
}
function scoutBlocked(offer,state,leads){
  const name=opportunityName(offer.name);
  if((state.deleted?.items||[]).includes(name))return true;
  if((state.items||[]).some(x=>opportunityName(x.name)===name&&x.status==='Skip'))return true;
  const dismissed=new Set(state.dismissed||[]);
  if(dismissed.has('scout-review:'+encodeURIComponent(name)))return true;
  if((offer.leadId&&dismissed.has(offer.leadId))||(Array.isArray(offer.leadIds)&&offer.leadIds.some(id=>dismissed.has(id))))return true;
  return leads.some(l=>dismissed.has(l.id)&&sameOpportunity(offer,l));
}

export { scoreOpportunity, canonicalOpportunityURL, opportunityDate, opportunityAge, sameOpportunity, trustedEvidence };
