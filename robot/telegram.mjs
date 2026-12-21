// Freebies Scout — morning message on Telegram.
// Runs right after the leads robot (see .github/workflows/leads.yml) and sends one short message:
// deadlines this week, the best new leads, and free PC games. It needs two repository secrets:
//   TELEGRAM_BOT_TOKEN  from @BotFather
//   TELEGRAM_CHAT_ID    the private destination chat ID, stored as a repository secret
// Without a token it does nothing. Your own deadlines and progress live on your devices, so the
// message covers the built-in and scout deadlines only.
import { readFile } from 'node:fs/promises';
import { leadAvailability } from './verification.mjs';

const TOKEN = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
const CHAT = (process.env.TELEGRAM_CHAT_ID || '').trim();
const APP = (process.env.APP_URL || 'https://hishamohsen47.github.io/freebies-scout/').trim();
if (!TOKEN) { console.log('No TELEGRAM_BOT_TOKEN secret set, so no morning message. See README → Morning message.'); process.exit(0); }

const api = async (method, body) => {
  const r = await fetch(`https://api.telegram.org/bot${TOKEN}/${method}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body || {}) });
  const j = await r.json().catch(() => ({}));
  if (!j.ok) throw new Error(`${method}: ${j.description || r.status}`);
  return j.result;
};

if (!CHAT) {
  console.log('TELEGRAM_CHAT_ID must be configured privately before sending a digest.');
  process.exit(0);
}

// ---- dates in Cairo
const cairo = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' });
const TODAY = cairo.format(new Date());
// One message a day: a backup schedule may run the workflow twice; a manual run always sends.
import { writeFile } from 'node:fs/promises';
const LEADS = new URL('../leads.json', import.meta.url);
let leadsDoc = {}; try { leadsDoc = JSON.parse(await readFile(LEADS, 'utf8')); } catch { /* none */ }
if (process.env.GITHUB_EVENT_NAME === 'schedule' && leadsDoc.lastMessage === TODAY) { console.log('Already sent today\'s message.'); process.exit(0); }
const utc = s => { const p = s.split('-').map(Number); return Date.UTC(p[0], p[1] - 1, p[2]); };
const days = (a, b) => Math.round((utc(b) - utc(a)) / 864e5);
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const fmt = s => `${+s.slice(8, 10)} ${MON[+s.slice(5, 7) - 1]}`;
const isDate = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// ---- deadlines: built into index.html + scout.json (same rules as the app)
const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const m = html.match(/<script type="application\/json" id="seed">([\s\S]*?)<\/script>/);
const seed = m ? JSON.parse(m[1].replace(/<\\\//g, '</')) : { deadlines: [] };
let scout = { deadlines: [] };
try { scout = JSON.parse(await readFile(new URL('../scout.json', import.meta.url), 'utf8')); } catch { /* none */ }
const byWhat = new Map();
for (const r of seed.deadlines) byWhat.set(r[4].toLowerCase(), { date: r[0], start: r[1], end: r[2], when: r[3], what: r[4], todo: r[5], conf: r[6] });
for (const d of scout.deadlines || []) if (d && d.what) byWhat.set(d.what.toLowerCase(), { ...(byWhat.get(d.what.toLowerCase()) || {}), ...d, conf: d.confidence || 'Expected' });
const stateOf = x => (x.end && TODAY > x.end) ? 'Passed' : (x.start && TODAY >= x.start) ? 'Open now' : (!x.start && !x.end && x.date && TODAY > x.date) ? 'Passed' : 'Upcoming';
const shiftY = s => s ? String(+s.slice(0, 4) + 1) + (s.slice(4) === '-02-29' ? '-02-28' : s.slice(4)) : s;
const week = [];
for (let x of byWhat.values()) {
  x = { ...x };
  if (x.conf === 'Recurring') for (let i = 0; i < 8 && stateOf(x) === 'Passed'; i++) { x.date = shiftY(x.date); x.start = shiftY(x.start); x.end = shiftY(x.end); }
  const st = stateOf(x); if (st === 'Passed') continue;
  const key = st === 'Open now' ? (x.end || x.date) : (x.date || x.end); if (!isDate(key)) continue;
  const n = days(TODAY, key);
  if (n < 0 || n > (st === 'Open now' ? 14 : 7)) continue;
  const rel = st === 'Open now' ? (n <= 0 ? 'ends today' : n === 1 ? 'ends tomorrow' : `ends in ${n} days`) : (n === 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`);
  week.push({ n, line: `• <b>${esc(x.what)}</b> — ${rel} (${fmt(key)})${x.todo ? `\n   <i>${esc(x.todo)}</i>` : ''}` });
}
week.sort((a, b) => a.n - b.n);

// ---- new leads from today's robot run
let leads = [];
try { const L = JSON.parse(await readFile(new URL('../leads.json', import.meta.url), 'utf8')); leads = (L.leads || []).filter(l => l.firstSeen === TODAY&&!['caution','reported-past'].includes(leadAvailability(l.verification,TODAY))); } catch { /* none */ }
leads.sort((a, b) => (b.score || 0) - (a.score || 0));
const reported=(leadsDoc.leads||[]).filter(l=>leadAvailability(l.verification,TODAY)==='unchecked'&&l.verification?.deadline?.confidence==='reported'&&days(TODAY,l.verification.deadline.date)>=0&&days(TODAY,l.verification.deadline.date)<=7).sort((a,b)=>a.verification.deadline.date.localeCompare(b.verification.deadline.date)).slice(0,3);
const jobs = leads.filter(l => l.tag === 'Job'); leads = leads.filter(l => l.tag !== 'Job');

// ---- free PC games
let games = [];
try {
  const r = await fetch('https://www.gamerpower.com/api/giveaways?type=game&platform=pc&sort-by=date', { headers: { 'user-agent': 'FreebiesScout/1.0' } });
  const g = await r.json();
  if (Array.isArray(g)) games = g.filter(x => !isDate(String(x.end_date).slice(0, 10)) || String(x.end_date).slice(0, 10) >= TODAY);
} catch { /* offline feed */ }

// ---- message
const dow = WD[new Date(utc(TODAY)).getUTCDay()];
const parts = [`☀️ <b>Good morning, Hisham</b> — ${dow} ${fmt(TODAY)}`];
parts.push(week.length ? `\n📅 <b>This week</b>\n${week.slice(0, 6).map(w => w.line).join('\n')}` : `\n📅 Nothing due in the next 7 days.`);
if(reported.length)parts.push(`\n<b>Reported deadlines (confirm first)</b>\n${reported.map(l=>`<a href="${esc(l.link)}">${esc(l.title)}</a> - ${fmt(l.verification.deadline.date)}`).join('\n')}`);
if (leads.length) parts.push(`\n⭐ <b>${leads.length} new lead${leads.length > 1 ? 's' : ''}</b> (unchecked)\n${leads.slice(0, 3).map(l => `• <a href="${esc(l.link)}">${esc(l.title)}</a> <i>(${esc(l.tag || 'Other')})</i>`).join('\n')}`);
if (jobs.length) parts.push(`\n💼 <b>${jobs.length} remote job${jobs.length > 1 ? 's' : ''}</b>\n${jobs.slice(0, 3).map(l => `• <a href="${esc(l.link)}">${esc(l.title)}</a>`).join('\n')}`);
if (games.length) parts.push(`\n🎮 <b>Free PC games</b>\n${games.slice(0, 3).map(g => `• <a href="${esc(g.open_giveaway_url || g.gamerpower_url)}">${esc(g.title)}</a>${isDate(String(g.end_date).slice(0, 10)) ? ` — until ${fmt(String(g.end_date).slice(0, 10))}` : ''}`).join('\n')}`);
if (dow === 'Friday') parts.push(`\n🗓 <b>Weekly review:</b> open Today in the app and finish or move your focus items before Saturday night.`);
if (dow === 'Sunday') parts.push(`\n🎯 <b>New week:</b> pick up to 3 focus items in the app.`);
parts.push(`\n<a href="${esc(APP)}">Open Freebies Scout</a>`);
let text = parts.join('\n');
if (text.length > 4000) text = text.slice(0, 3990) + '…';

await api('sendMessage', { chat_id: CHAT, text, parse_mode: 'HTML', disable_web_page_preview: true });
if (leadsDoc && leadsDoc.leads) { leadsDoc.lastMessage = TODAY; await writeFile(LEADS, JSON.stringify(leadsDoc, null, 1) + '\n'); }
console.log(`Morning message sent: ${week.length} deadlines, ${leads.length} new leads, ${games.length} games.`);
