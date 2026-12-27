// Freebies Scout — daily leads robot.
// Runs on GitHub Actions once a day (see .github/workflows/leads.yml). It reads the feeds
// and Google News searches listed in robot/sources.json, keeps the items that look relevant,
// and writes leads.json next to index.html. No API keys, no accounts, no AI.
// To change WHERE it looks, edit robot/sources.json. To change WHAT counts as relevant,
// edit the WANT / SKIP lists below.
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { summarizeSources, appendSourceHistory } from './source-health.mjs';
import { eligibleLocation, parseGreenhouse, isNearDuplicate } from './lead-rules.mjs';
import { assessLead, leadAvailability, cairoDay, checkOfficialLink } from './verification.mjs';
import { topicOf, balancedLeads, orderedFetch, parseAshby } from './lead-topics.mjs';

const OUT = new URL('../leads.json', import.meta.url);
const CONFIG = new URL('./sources.json', import.meta.url);
const dryRun=process.argv.includes('--dry-run');
const expandedOnly=process.argv.includes('--expanded-only');
if(expandedOnly&&!dryRun)throw new Error('--expanded-only requires --dry-run');
const KEEP_DAYS = 45;      // how long a lead stays in the list
const MAX_LEADS = 300;     // cap on leads.json size
const PER_SOURCE = 25;     // newest items read from each feed

const gnews = (q, lang = 'en', days = 7) => {
  const query = `${q} when:${days}d`;
  return lang === 'ar'
    ? `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=ar&gl=EG&ceid=EG:ar`
    : `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=en-EG&gl=EG&ceid=EG:en`;
};

// Built-in list, used only if robot/sources.json is missing or broken.
const FALLBACK = {
  feeds: [{ name: 'Opportunity Desk', url: 'https://opportunitydesk.org/feed/' }, { name: 'Scholars4Dev', url: 'https://www.scholars4dev.com/feed/' }],
  searches: [{ q: 'Egypt free training registration', days: 7 }, { q: 'تدريب مجاني التسجيل', lang: 'ar', days: 7 }],
  block: [],
};

// An item must hit at least `min` WANT patterns (title or summary); each extra hit ranks it higher.
const WANT = [
  /\b(artificial intelligence|AI agents?|cloud credits|free credits|hackathon|webinar|solidworks|ansys|simulation|CAD|agricultur\w*|potato\w*|farmers?|farming|irrigation|presets?|templates?|HDRI|CC0|skill builder|applied skills)\b/i, /ذكاء اصطناعي|محاكاة|زراعة|بطاطس|مزارع|ندوة|مبادرة/,
  /(?<![-\w])free\b(?!-)/i, /fully[- ]funded/i, /scholarship/i, /fellowship/i, /\bgrant/i, /voucher/i, /certific/i,
  /\bcourse/i, /bootcamp/i, /training/i, /competition|contest|award|prize/i, /giveaway|100% (off|discount)|full version|\blicen[cs]e\b/i,
  /data (analy|scien)|analytics|power bi|tableau|\bsql\b|python/i, /supply chain|logistics|procurement|\bsap\b/i,
  /engineering|materials/i, /photograph|film|video|documentar/i, /e-?commerce|online (store|shop)|entrepreneur|startup|small business|sme/i,
  /kostenlos|gratis|gratuit|deutschkurs|corso|sprachkurs|kairo/i,
  /\bremote\b|work from home|freelanc|hiring|analyst/i, /egypt|egyptian|cairo|alexandria|africa|mena|arab/i,
  /مجان/, /(?:^|[\s«"(])(?:منحة|منح|المنحة|المنح)(?=[\s»"),.:،]|$)/, /تدريب|دورة|شهادة|ورشة/, /مسابقة|جائزة/, /مبادرة/, /التسجيل|التقديم/, /مصر|المصري|القاهرة|الإسكندرية/,
];
// Items that are clearly for somewhere else, for someone else, or not an offer are dropped.
const SKIP = [
  /\b(nigeria|nigerian|kenya|kenyan|ghana|ghanaian|india|indian|pakistan|pakistani|philippines|bangladesh|uganda|tanzania|zambia|zimbabwe|rwanda|ethiopia|south africa)n?s? (only|citizens|residents|nationals|students)\b/i,
  /\b(us|u\.s\.|uk|eu|canadian|australian) (citizens|residents|nationals) only\b/i,
  /\bhigh school students?\b|\bundergraduate students? only\b|\bchildren\b|\bkids\b/i,
  /\bfor (your )?schools?\b/i,
  /\b(measles|landfill|fear|carbon|plastic|waste|smoke|drug|cruelty|gluten|tax|duty|visa)[- ]free\b/i,
  /مباراة|الدوري|كرة القدم|المنتخب|\b(match|league|football|soccer)\b/i,
  /حساب .*توفير|قرض|قروض|حريق|تبرعات/,
  /\b(us|usa|u\.s\.|united states|canada|uk|eu) (only|based only)\b|must (be|reside|live) in the (us|united states|uk)|\bus citizens?\b|security clearance/i,
];
// News headlines about results or funding rounds aren't open offers.
const SKIP_NEWS = /job cuts|layoffs?|scheduling software|compare top|\b(award-winning|inspires|wins|won|winners? (announced|revealed)|shortlist|reveals|crowned|raises|secures|pre-seed|seed funding|series [ab])\b|^\d+\s.{0,50}\b(?:certifications?|courses?)\s+for\b|^why\s.{0,100}\bcertification\b|يفوز|فاز|تتويج|يحصد (?:جائزة|جوائز)/i;
const SKIP_SOURCES = /vietnam\.vn|voi\.id/i;
// A title that names another country, and nothing broader, is probably not open to you.
const ELSEWHERE = /\b(nigeria|kenya|ghana|india|pakistan|philippines|bangladesh|uganda|tanzania|zambia|zimbabwe|rwanda|ethiopia|south africa|\bsa\b|malaysia|indonesia|sri lanka|nepal|cameroon|liberia|sierra leone|malawi|botswana|namibia|lesotho|mozambique|vietnam|southern africa|west africa|east africa|sub-saharan|southeast asia|latin america|caribbean|pacific|europe)|سوريا|السعودية|الإمارات|الكويت|قطر|العراق|الأردن|لبنان|المغرب|تونس|الجزائر|ليبيا|السودان|اليمن|البحرين|فيتنام|موزمبيق/i;
const OPEN = /egypt|(?<!(south|southern|west|east|central|sub-saharan) )africa|worldwide|all countries|developing countries|mena|arab|مصر/i;
const TAGS = [
  ['Language', /\b(german|italian) (course|language|class|lessons)|goethe|deutsch|italiano|sprachkurs|ألماني|إيطالي|الألمانية|الإيطالية/i],
  ['Software', /giveaway of the day|sharewareonsale|100% (off|discount)|full version|\blicen[cs]e\b/i],
  ['Scholarship', /scholarship|fellowship|master'?s|\bphd\b|منح/i],
  ['Course', /course|training|certific|bootcamp|academy|learn|voucher|تدريب|دورة|شهادة|ورشة/i],
  ['Contest', /competition|contest|award|prize|challenge|hackathon|مسابقة|جائزة/i],
  ['Grant', /grant|funding|accelerator|incubat|startup|entrepreneur|small business|sme|تمويل|رواد/i],
  ['Event', /festival|exhibition|\bfair\b|conference|summit|museum|concert|مهرجان|معرض|متحف/i],
  ['Job', /\bremote (job|role|position)|hiring|internship|vacanc|freelanc|وظائف|وظيفة/i],
  ['Giveaway', /giveaway|free game/i],
];

const decode = s => String(s || '')
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
  .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&(quot|apos|lt|gt|nbsp|amp|hellip|ndash|mdash|rsquo|lsquo|rdquo|ldquo);/g, (_, e) => ({ quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ', amp: '&', hellip: '…', ndash: '–', mdash: '—', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“' })[e]);
const text = s => decode(decode(s)).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
const tagOf = (re, block) => { const m = block.match(re); return m ? m[1] : ''; };

function parseFeed(xml) {
  if(!/<(?:rss|feed|(?:rdf:)?RDF)\b/i.test(xml))throw new Error('response is not RSS or Atom');
  const out = [];
  const items = xml.match(/<item\b[\s\S]*?<\/item>/gi) || xml.match(/<entry\b[\s\S]*?<\/entry>/gi) || [];
  for (const b of items.slice(0, PER_SOURCE)) {
    let link = text(tagOf(/<link\b[^>]*>([\s\S]*?)<\/link>/i, b));
    if (!link) link = (b.match(/<link\b[^>]*href="([^"]+)"/i) || [])[1] || '';
    const title = text(tagOf(/<title\b[^>]*>([\s\S]*?)<\/title>/i, b));
    const desc = text(tagOf(/<description\b[^>]*>([\s\S]*?)<\/description>/i, b) || tagOf(/<summary\b[^>]*>([\s\S]*?)<\/summary>/i, b));
    const date = text(tagOf(/<pubDate>([\s\S]*?)<\/pubDate>/i, b) || tagOf(/<updated>([\s\S]*?)<\/updated>/i, b) || tagOf(/<published>([\s\S]*?)<\/published>/i, b));
    const src = text(tagOf(/<source\b[^>]*>([\s\S]*?)<\/source>/i, b));
    if (title && /^https?:\/\//.test(link)) out.push({ title, link, desc, date, src });
  }
  return out;
}

function parseRemotive(json, locations) {
  let d; try { d = JSON.parse(json); } catch { throw new Error('not JSON'); }
  return (d.jobs || []).filter(j => j && j.url && j.title && eligibleLocation(j.candidate_required_location)).slice(0, 60).map(j => ({
    title: `${j.title} — ${j.company_name || 'remote'}`, link: j.url, date: j.publication_date || '',
    desc: `${j.candidate_required_location ? 'Open to: ' + j.candidate_required_location + '. ' : ''}${j.job_type ? j.job_type.replace(/_/g, ' ') + '. ' : ''}${text(j.description || '').slice(0, 200)}`, src: '' }));
}

async function get(url) {
  try { return await get1(url); }
  catch (e) { const m = String(e.message || e); if (/HTTP (403|406|415|429|5\d\d)|abort|fetch failed/i.test(m)) { await new Promise(r => setTimeout(r, 2500)); return await get1(url, /HTTP 41[5]|HTTP 406/.test(m) ? '*/*' : undefined); } throw e; }
}
async function get1(url, accept) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 12000);
  try {
    const r = await fetch(url, { signal: ctl.signal, headers: { 'user-agent': 'Mozilla/5.0 (compatible; FreebiesScoutLeads/1.0; personal use)', accept: accept || 'application/rss+xml, application/xml, text/xml, */*' } });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.text();
  } finally { clearTimeout(t); }
}

let cfg = FALLBACK;
try { const c = JSON.parse(await readFile(CONFIG, 'utf8')); if (Array.isArray(c.feeds) || Array.isArray(c.searches)) cfg = c; }
catch (e) { console.log('robot/sources.json missing or invalid, using the built-in list:', e.message); }
const BLOCK = (cfg.block || []).filter(w => typeof w === 'string' && w.trim()).map(w => w.trim().toLowerCase());

function mustRe(m) { if (typeof m !== 'string' || !m.trim()) return null; try { return new RegExp(m.split('|').map(w => w.trim().replace(/[.*+?^${}()[\]\\]/g, '\\$&')).filter(Boolean).join('|'), 'i'); } catch { return null; } }

const SOURCES = [
  ...(cfg.feeds || []).filter(f => f && /^https?:\/\//.test(f.url || '')).map(f => ({ name: f.name || f.url, url: f.url, min: f.min ?? 2, tag: f.tag, must: mustRe(f.must), kind: f.kind, locations: f.locations, topic: f.topic, expanded: f.expanded, company:f.company })),
  ...(cfg.searches || []).filter(s => s && s.q).map(s => ({ name: s.lang === 'ar' ? 'Google News (Arabic)' : 'Google News', label: s.q, url: gnews(s.q, s.lang, s.days || 7), news: true, min: s.min ?? 2, tag: s.tag, must: mustRe(s.must), topic:s.topic, expanded:s.expanded })),
];

// Returns a relevance score (0 = drop). News items are judged on the headline alone,
// because Google News descriptions only repeat the headline and the publisher's name.
function passes(title, desc, news, source, min = 2, must = null) {
  if (must && !must.test(title)) return 0;
  const blob = title + ' ' + desc;
  const low = blob.toLowerCase();
  if (BLOCK.some(w => low.includes(w))) return 0;
  if (SKIP.some(r => r.test(blob))) return 0;
  if (news && SKIP_NEWS.test(title)) return 0;
  if (SKIP_SOURCES.test(source || '')) return 0;
  if (ELSEWHERE.test(title) && !OPEN.test(title)) return 0;
  const score = WANT.reduce((a, r) => a + (r.test(blob) ? 1 : 0), 0);
  return score >= min ? score : 0;
}

const isoDay = d => { const x = new Date(d); return isNaN(x) ? '' : x.toISOString().slice(0, 10); };
const now = new Date().toISOString();
const today = cairoDay(new Date(now));
const cutoff = new Date(Date.now() - KEEP_DAYS * 864e5).toISOString().slice(0, 10);
const key = s => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
// Near-duplicates: the same story from several publishers. Two titles sharing most words count as one.
const kept = [];
function isDup(title) {
  if (kept.some(previous => isNearDuplicate(title, previous))) return true;
  kept.push(title);
  return false;
}

let old = { leads: [] };
try { old = JSON.parse(await readFile(OUT, 'utf8')); } catch { /* first run */ }
// Old leads are re-checked against today's rules, so tightening a filter also cleans the list.
const sourceKey=s=>s.label?`${s.name}: ${s.label}`:s.name;
const bySource = new Map(SOURCES.map(s => [sourceKey(s), s]));
const byId = new Map((old.leads || []).filter(l => (l.firstSeen || l.date) >= cutoff).filter(l => { const s = bySource.get(l.sourceId||l.source); if (s?.kind === 'remotive' && !eligibleLocation((l.summary || '').match(/^Open to: (.*?)\. /)?.[1])) return false; return passes(l.title, l.summary || '', !l.summary, l.source, s ? s.min : 2, s ? s.must : null); }).filter(l => !isDup(l.title)).map(l => { const s = bySource.get(l.sourceId||l.source); l.tag = (s && s.tag) || (TAGS.find(([, r]) => r.test(l.title + ' ' + (l.summary || '') + ' ' + l.source)) || ['Other'])[0]; l.topic=topicOf({...l,topic:s?.topic||l.topic}); l.verification ||= assessLead(l,today); return [l.id, l]; }));
const seenTitles = new Set([...byId.values()].map(l => key(l.title)));
const report = [];

const activeSources=expandedOnly?SOURCES.filter(s=>s.expanded):SOURCES;
const fetched=await orderedFetch(activeSources,4,s=>get(s.url));
for (let index=0;index<activeSources.length;index++) {
  const s=activeSources[index],result=fetched[index];
  let n = 0;
  try {
    if(!result.ok)throw result.error;
    const raw=result.value;
    const items = s.kind === 'remotive' ? parseRemotive(raw, s.locations) : s.kind === 'greenhouse' ? parseGreenhouse(raw) : s.kind === 'ashby' ? parseAshby(raw).map(j=>({...j,title:j.title+' — '+(s.company||s.name.split(' (')[0])})) : parseFeed(raw);
    const sourceId = s.label ? `${s.name}: ${s.label}` : s.name;
    for (const it of items) {
      let title = it.title;
      let source = s.name;
      if (s.news) { // Google News titles end with " - Publisher"
        const m = title.match(/^(.*)\s[-–]\s([^-–]{2,60})$/);
        if (m) { title = m[1].trim(); source = m[2].trim(); }
        else if (it.src) source = it.src;
      }
      const desc = s.news ? '' : text(it.desc);
      const score = passes(title, desc, s.news, source, s.min, s.must);
      if (!score) continue;
      const day = isoDay(it.date) || today;
      if (day < cutoff) continue;
      const id = createHash('sha1').update(it.link).digest('hex').slice(0, 12);
      const tk = key(title);
      if(byId.has(id)){const existing=byId.get(id);if(existing.sourceId===sourceId||s.kind==='ashby'||s.kind==='greenhouse')existing.verification=assessLead({title,summary:desc,link:it.link,kind:s.kind,checkedOn:today,previous:existing.verification},today);continue;}
      if (seenTitles.has(tk) || isDup(title)) continue;
      const tag = s.tag || (TAGS.find(([, r]) => r.test(title + ' ' + desc + ' ' + s.name)) || ['Other'])[0];
      const summary = desc ? desc.slice(0, 240) + (desc.length > 240 ? '…' : '') : '';
      byId.set(id, { id, title, link: it.link, source, sourceId, date: day, firstSeen: today, foundAt: now, tag, topic:topicOf({topic:s.topic,title,tag,summary}), score, summary, verification:assessLead({title,summary:desc,link:it.link,kind:s.kind,checkedOn:today},today) });
      seenTitles.add(tk);
      n++;
    }
    report.push({ id: sourceId, name: sourceId, ok: true, topic:s.topic, added: n });
  } catch (e) {
    report.push({ id: s.label ? `${s.name}: ${s.label}` : s.name, name: s.label ? `${s.name}: ${s.label}` : s.name, ok: false, topic:s.topic, error: String(e.message || e).slice(0, 120) });
  }
}

const ranked = [...byId.values()]
  .filter(l => (l.firstSeen || l.date) >= cutoff)
  .sort((a, b) => (b.foundAt || b.firstSeen || '').localeCompare(a.foundAt || a.firstSeen || '') || (b.score || 0) - (a.score || 0))
;
const leads=balancedLeads(ranked,MAX_LEADS,12);

const sourceLeadCounts = new Map(summarizeSources(report, leads).map(s => [s.name, s.leads]));
const sources = report.map(source => ({ ...source, leads: sourceLeadCounts.get(source.name) || 0 }));

let checkedItems=[];try{checkedItems=JSON.parse(await readFile(new URL('../scout.json',import.meta.url),'utf8')).items||[]}catch{}
const linkResults=await orderedFetch(checkedItems.slice(0,30),4,x=>checkOfficialLink(x.link,today));
const officialChecks=linkResults.filter(r=>r.ok&&r.value).map(r=>r.value);
console.log('Official links: '+JSON.stringify(officialChecks.reduce((a,r)=>{a[r.state]=(a[r.state]||0)+1;return a},{})));
for(const c of officialChecks.filter(c=>c.state==='missing'))console.log('Official link requires recheck: '+c.link+' (HTTP '+c.httpStatus+')');
const nextHistory = appendSourceHistory(old.sourceHistory, now, sources);
const chronicFailing = sources.filter(s => !s.ok).map(s => {
  let streak = 0;
  for (let i = nextHistory.length - 1; i >= 0; i--) {
    const entry = (nextHistory[i].sources || []).find(x => x.name === s.name);
    if (entry && !entry.ok) streak++; else break;
  }
  return { name: s.name, streak, error: s.error };
}).filter(x => x.streak >= 5);
if (chronicFailing.length) for (const f of chronicFailing) console.log(`CHRONIC FAILURE (${f.streak} runs): ${f.name} — ${f.error}`);
if(!dryRun)await writeFile(OUT, JSON.stringify({ updated: now, officialChecks, lastMessage: old.lastMessage || '', notificationLedger:old.notificationLedger||{}, sources, sourceHistory: nextHistory, chronicFailing, leads }, null, 1) + '\n');
console.log('Verification: '+JSON.stringify(leads.reduce((a,l)=>{const k=leadAvailability(l.verification,today);a[k]=(a[k]||0)+1;return a},{})));
const added = report.reduce((a, r) => a + (r.added || 0), 0);
console.log(`leads.json: ${leads.length} leads (${added} new today)`);
for (const r of report) console.log(`${r.ok ? 'ok ' : 'ERR'} ${r.name}${r.ok ? ` +${r.added}` : ' ' + r.error}`);

if(dryRun)console.log(`Dry run: ${report.filter(s=>s.ok).length}/${report.length} sources responded; no files written.`);
