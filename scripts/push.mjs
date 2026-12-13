// Schickt Push-Mitteilungen über OneSignal:
//  1) Am Vorabend eines TVB-Spiels (ab 18 Uhr deutscher Zeit): Erinnerung mit Uhrzeit und Halle.
//  2) Sobald ein TVB-Ergebnis eingetragen ist: das Ergebnis.
// Bereits verschickte Mitteilungen stehen in scripts/push-state.json, damit nichts doppelt kommt.
//
// Schlüssel nur aus Umgebungsvariablen (GitHub-Secrets): ONESIGNAL_APP_ID, ONESIGNAL_API_KEY.
// Fehlen sie, passiert nichts. Testlauf ohne Senden: DRY_RUN=1 node scripts/push.mjs
import { readFile, writeFile } from 'node:fs/promises';

const TEAM = 'TV Barntrup';
const URL_APP = 'https://tvb-herren.github.io/';
const PAGE = new URL('../index.html', import.meta.url);
const STATE = new URL('./push-state.json', import.meta.url);
const { ONESIGNAL_API_KEY: KEY, DRY_RUN } = process.env;
const APP = process.env.ONESIGNAL_APP_ID || '2bc113a2-164c-40b3-8520-4efa993b34b8'; // App-ID ist öffentlich

if (!DRY_RUN && (!APP || !KEY)) { console.log('OneSignal-Secrets fehlen – keine Mitteilungen.'); process.exit(0); }

const html = await readFile(PAGE, 'utf8');
const data = JSON.parse(html.match(/<script id="data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
const matches = data.herren.matches.filter(g => g.home === TEAM || g.away === TEAM);

let state = { sent: [] };
try { state = JSON.parse(await readFile(STATE, 'utf8')); } catch {}
const sent = new Set(state.sent);

// aktuelle Zeit in Berlin als "YYYY-MM-DDTHH:MM"
const p = Object.fromEntries(new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false })
  .formatToParts(new Date()).map(x => [x.type, x.value]));
const today = `${p.year}-${p.month}-${p.day}`, hour = +p.hour;
const tomorrow = (() => { const d = new Date(`${today}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); })();

const opp = g => g.home === TEAM ? g.away : g.home;
const out = [];
// Testnachricht: Datei scripts/push-test.txt anlegen → einmalige Test-Mitteilung, Datei wird danach gelöscht
import { unlink } from 'node:fs/promises';
const TEST = new URL('./push-test.txt', import.meta.url);
try { await readFile(TEST); out.push({ key: 'test-' + Date.now(), title: '🏐 TVB-App Test', body: 'Wenn du das liest, funktionieren die Spieltag-Erinnerungen!' }); await unlink(TEST); } catch {}

for (const g of matches) {
  const id = g.no ?? `${g.home}-${g.away}`;
  // Erinnerung am Vorabend
  if (!g.sets && g.date?.slice(0, 10) === tomorrow && hour >= 18 && !sent.has(`vor-${id}`)) {
    const zeit = g.date.slice(11, 16), heim = g.home === TEAM;
    out.push({ key: `vor-${id}`, title: `🏐 Morgen Spieltag: ${heim ? 'Heimspiel' : 'Auswärts'}`,
      body: `${g.home} – ${g.away} · ${zeit} Uhr · ${g.hall || ''}${g.city ? ', ' + g.city : ''}` });
  }
  // Ergebnis
  if (g.sets && !sent.has(`erg-${id}`)) {
    // alte Ergebnisse beim allerersten Lauf nicht nachschicken
    if (!state.started) { sent.add(`erg-${id}`); continue; }
    const [a, b] = g.home === TEAM ? g.sets : [g.sets[1], g.sets[0]];
    out.push({ key: `erg-${id}`, title: a > b ? `✅ Sieg! ${a}:${b} gegen ${opp(g)}` : `Ergebnis: ${a}:${b} gegen ${opp(g)}`,
      body: `${g.home} – ${g.away} ${g.sets[0]}:${g.sets[1]}${g.detail?.length ? ' (' + g.detail.map(d => d.join(':')).join(', ') + ')' : ''}` });
  }
}

for (const n of out) {
  if (DRY_RUN) { console.log('[Test]', n.title, '|', n.body); continue; }
  const r = await fetch('https://api.onesignal.com/notifications?c=push', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Key ${KEY}` },
    body: JSON.stringify({ app_id: APP, included_segments: ['Total Subscriptions'],
      headings: { en: n.title, de: n.title }, contents: { en: n.body, de: n.body }, url: URL_APP })
  });
  const txt = await r.text();
  if (!r.ok) { console.error('OneSignal-Fehler', r.status, txt.slice(0, 300)); continue; }
  console.log('Gesendet:', n.title, txt.slice(0, 120));
  sent.add(n.key);
}

if (!DRY_RUN) {
  await writeFile(STATE, JSON.stringify({ started: true, sent: [...sent].sort() }, null, 1) + '\n');
}
