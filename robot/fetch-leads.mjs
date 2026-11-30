// Freebies Scout — daily leads robot.
// Runs on GitHub Actions once a day (see .github/workflows/leads.yml), reads public
// opportunity feeds and Google News searches, keeps the ones that look relevant,
// and writes leads.json next to index.html. No API keys, no accounts, no AI.
// To change what it looks for, edit SOURCES, WANT and SKIP below.
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const OUT = new URL('../leads.json', import.meta.url);
const KEEP_DAYS = 45;      // how long a lead stays in the list
const MAX_LEADS = 300;     // cap on leads.json size
const PER_SOURCE = 25;     // newest items read from each feed

const gnews = (q, lang = 'en') => lang === 'ar'
  ? `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=ar&gl=EG&ceid=EG:ar`
  : `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=en-EG&gl=EG&ceid=EG:en`;

const SOURCES = [
  { name: 'Opportunity Desk', url: 'https://opportunitydesk.org/feed/' },
  { name: 'Opportunities for Africans', url: 'https://www.opportunitiesforafricans.com/feed/' },
  { name: 'Opportunities for Youth', url: 'https://opportunitiesforyouth.org/feed/' },
  { name: 'Scholars4Dev', url: 'https://www.scholars4dev.com/feed/' },
  { name: 'Class Central', url: 'https://www.classcentral.com/report/feed/' },
  { name: 'Google News', url: gnews('Egypt free training registration when:7d'), news: true },
  { name: 'Google News', url: gnews('scholarship Egyptians fully funded when:7d'), news: true },
  { name: 'Google News', url: gnews('"free exam voucher" OR "free certification exam" OR "free online course" certificate when:14d'), news: true },
  { name: 'Google News', url: gnews('"free to enter" OR "free entry" photography competition deadline when:14d'), news: true },
  { name: 'Google News', url: gnews('Egypt startup OR "small business" grant applications open when:14d'), news: true },
  { name: 'Google News (Arabic)', url: gnews('تدريب مجاني التسجيل when:7d', 'ar'), news: true },
  { name: 'Google News (Arabic)', url: gnews('منحة مجانية للمصريين when:7d', 'ar'), news: true },
  { name: 'Google News (Arabic)', url: gnews('مبادرة وزارة الاتصالات فتح باب التسجيل when:7d', 'ar'), news: true },
  { name: 'Google News (Arabic)', url: gnews('دخول مجاني متحف OR مهرجان القاهرة when:7d', 'ar'), news: true },
];

// A lead must hit at least one WANT word (title or summary). Each extra hit ranks it higher.
const WANT = [
  /(?<![-\w])free\b(?!-)/i, /fully[- ]funded/i, /scholarship/i, /fellowship/i, /\bgrant/i, /voucher/i, /certific/i,
  /\bcourse/i, /bootcamp/i, /training/i, /competition|contest|award|prize/i, /giveaway/i,
  /data (analy|scien)|analytics|power bi|tableau|\bsql\b|python/i, /supply chain|logistics|procurement/i,
  /engineering|materials/i, /photograph|film|video|documentar/i, /e-?commerce|online (store|shop)|entrepreneur|startup|small business|sme/i,
  /\bremote\b|work from home|freelanc/i, /egypt|egyptian|cairo|alexandria|africa|mena|arab/i,
  /مجان/, /(?:^|[\s«"(])(?:منحة|منح|المنحة|المنح)(?=[\s»"),.:،]|$)/, /تدريب|دورة|شهادة/, /مسابقة|جائزة/, /مبادرة/, /التسجيل|التقديم/, /مصر|المصري|القاهرة|الإسكندرية/,
];
// Leads that are clearly for somewhere else or for someone else are dropped.
const SKIP = [
  /\b(nigeria|nigerian|kenya|kenyan|ghana|ghanaian|india|indian|pakistan|pakistani|philippines|bangladesh|uganda|tanzania|zambia|zimbabwe|rwanda|ethiopia|south africa)n?s? (only|citizens|residents|nationals|students)\b/i,
  /\b(us|u\.s\.|uk|eu|canadian|australian) (citizens|residents|nationals) only\b/i,
  /\bhigh school students?\b|\bundergraduate students? only\b|\bchildren\b|\bkids\b/i,
  /casino|betting|crypto airdrop|forex|loan offer|lottery/i,
  /\bfor (your )?schools?\b/i,
  /\b(measles|landfill|fear|carbon|plastic|waste|smoke|drug|cruelty|gluten|tax|duty|visa)[- ]free\b/i,
  /مباراة|الدوري|كرة القدم|المنتخب|\b(match|league|football|soccer)\b/i,
  /حساب .*توفير|قرض|قروض|حريق|تبرعات/,
];
// Extra filters for news headlines: results and funding news aren't open calls.
const SKIP_NEWS = /\b(award-winning|inspires|wins|won|winners? (announced|revealed)|shortlist|reveals|crowned|raises|secures|pre-seed|seed funding|series [ab])\b|يفوز|فاز|تتويج/i;
const SKIP_SOURCES = /vietnam\.vn|voi\.id/i;
// A title that names another country, and nothing broader, is probably not open to you.
const ELSEWHERE = /\b(nigeria|kenya|ghana|india|pakistan|philippines|bangladesh|uganda|tanzania|zambia|zimbabwe|rwanda|ethiopia|south africa|\bsa\b|malaysia|indonesia|sri lanka|nepal|cameroon|liberia|sierra leone|malawi|botswana|namibia|lesotho|mozambique|vietnam|southeast asia|latin america|caribbean|pacific|europe)|سوريا|السعودية|الإمارات|الكويت|قطر|العراق|الأردن|لبنان|المغرب|تونس|الجزائر|ليبيا|السودان|اليمن|البحرين|فيتنام|موزمبيق/i;
const OPEN = /egypt|(?<!south )africa|international|global|worldwide|all countries|developing countries|mena|arab|online|مصر/i;
const TAGS = [
  ['Scholarship', /scholarship|fellowship|master'?s|\bphd\b|منح/i],
  ['Course', /course|training|certific|bootcamp|academy|learn|تدريب|دورة|شهادة/i],
  ['Contest', /competition|contest|award|prize|challenge|hackathon|مسابقة|جائزة/i],
  ['Grant', /grant|funding|accelerator|incubat|startup|entrepreneur|small business|sme|تمويل|رواد/i],
  ['Event', /festival|exhibition|\bfair\b|conference|summit|museum|مهرجان|معرض|متحف/i],
  ['Job', /\bremote\b|\bjob\b|internship|hiring|freelanc|وظ/i],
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

async function get(url) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 20000);
  try {
    const r = await fetch(url, { signal: ctl.signal, headers: { 'user-agent': 'Mozilla/5.0 (compatible; FreebiesScoutLeads/1.0; personal use)', accept: 'application/rss+xml, application/xml, text/xml, */*' } });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.text();
  } finally { clearTimeout(t); }
}

// Returns a relevance score (0 = drop). News items are judged on the headline alone,
// because Google News descriptions only repeat the headline and the publisher's name.
function passes(title, desc, news, source) {
  const blob = title + ' ' + desc;
  if (SKIP.some(r => r.test(blob))) return 0;
  if (news && SKIP_NEWS.test(title)) return 0;
  if (SKIP_SOURCES.test(source || '')) return 0;
  if (ELSEWHERE.test(title) && !OPEN.test(title)) return 0;
  const score = WANT.reduce((a, r) => a + (r.test(blob) ? 1 : 0), 0);
  return score >= 2 ? score : 0;
}

const isoDay = d => { const x = new Date(d); return isNaN(x) ? '' : x.toISOString().slice(0, 10); };
const today = new Date().toISOString().slice(0, 10);
const cutoff = new Date(Date.now() - KEEP_DAYS * 864e5).toISOString().slice(0, 10);
const key = s => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

let old = { leads: [] };
try { old = JSON.parse(await readFile(OUT, 'utf8')); } catch { /* first run */ }
const byId = new Map((old.leads || []).filter(l => passes(l.title, l.summary || '', !l.summary, l.source)).map(l => [l.id, l]));
const seenTitles = new Set((old.leads || []).map(l => key(l.title)));
const report = [];

for (const s of SOURCES) {
  let n = 0;
  try {
    const items = parseFeed(await get(s.url));
    for (const it of items) {
      let title = it.title;
      let source = s.name;
      if (s.news) { // Google News titles end with " - Publisher"
        const m = title.match(/^(.*)\s[-–]\s([^-–]{2,60})$/);
        if (m) { title = m[1].trim(); source = m[2].trim(); }
        else if (it.src) source = it.src;
      }
      const score = passes(title, s.news ? '' : it.desc, s.news, source);
      if (!score) continue;
      const blob = title + ' ' + (s.news ? '' : it.desc);
      const day = isoDay(it.date) || today;
      if (day < cutoff) continue;
      const id = createHash('sha1').update(it.link).digest('hex').slice(0, 12);
      const tk = key(title);
      if (byId.has(id) || seenTitles.has(tk)) continue;
      const tag = (TAGS.find(([, r]) => r.test(blob)) || ['Other'])[0];
      const summary = s.news ? '' : it.desc.slice(0, 240) + (it.desc.length > 240 ? '…' : '');
      byId.set(id, { id, title, link: it.link, source, date: day, firstSeen: today, tag, score, summary });
      seenTitles.add(tk);
      n++;
    }
    report.push({ name: s.name, ok: true, added: n });
  } catch (e) {
    report.push({ name: s.name, ok: false, error: String(e.message || e).slice(0, 120) });
  }
}

const leads = [...byId.values()]
  .filter(l => (l.firstSeen || l.date) >= cutoff)
  .sort((a, b) => (b.firstSeen || '').localeCompare(a.firstSeen || '') || (b.score || 0) - (a.score || 0))
  .slice(0, MAX_LEADS);

await writeFile(OUT, JSON.stringify({ updated: new Date().toISOString(), sources: report, leads }, null, 1) + '\n');
const added = report.reduce((a, r) => a + (r.added || 0), 0);
console.log(`leads.json: ${leads.length} leads (${added} new today)`);
for (const r of report) console.log(`${r.ok ? 'ok ' : 'ERR'} ${r.name}${r.ok ? ` +${r.added}` : ' ' + r.error}`);
