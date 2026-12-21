export function eligibleLocation(value) {
  const location = String(value || '').trim().toLowerCase();
  if (!location || /\b(exclud\w*|except|not|ineligible|only outside)\b|غير متاح|باستثناء/i.test(location)) return false;
  const parts = location.split(/[,;|\/()]+|\s[–—-]\s/).map(x=>x.trim()).filter(Boolean);
  const allowed = /^(egypt|cairo|alexandria|worldwide|مصر|القاهرة|الإسكندرية|الاسكندرية)$/i;
  if (parts.some(x=>/^(usa|us|united states|uk|united kingdom|canada|europe only)$/i.test(x))) return false;
  return parts.some(x=>allowed.test(x.replace(/^remote\s*[:-]?\s*/i,'')));
}
export function parseGreenhouse(json) {
  const data = JSON.parse(json);
  if (!Array.isArray(data.jobs)) throw new Error('invalid Greenhouse response');
  return data.jobs.filter(j=>j?.title && j.absolute_url && eligibleLocation(j.location?.name)).slice(0,60).map(j=>({
    title:j.title, link:j.absolute_url, date:j.updated_at || '', desc:'Open to: '+j.location.name+'. '+String(j.content||''), src:''
  }));
}
const tokens = s => new Set(String(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim().split(' ').filter(w=>w.length>2));
export function isNearDuplicate(a,b) {
  a=tokens(a); b=tokens(b);
  if (Math.min(a.size,b.size)<3) return false;
  let common=0;
  for(const token of a) if(b.has(token)) common++;
  return common===Math.min(a.size,b.size) && common/Math.max(a.size,b.size)>=0.8;
}