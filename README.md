# TVB Volleyball – Herren

Inoffizielle Übersicht der Herren 1 des TV Barntrup (Bezirksklasse 30 Männer).

- `index.html` – die App (Spieltag, Spielplan, Tabelle, Kader, Verein)
- `scripts/update.mjs` – holt Ergebnisse und Verlegungen über die offizielle SAMS-API des WVV und trägt sie ein
- `.github/workflows/update.yml` – läuft automatisch stündlich (unter „Actions“ auch manuell startbar)

Der SAMS-Schlüssel liegt als Repository-Secret `SAMS_API_KEY` (Settings → Secrets and variables → Actions) und steht nirgends im Code.

Neue Saison: Liga-ID in `scripts/update.mjs` und Ticker-Link in `index.html` anpassen.

## Highlight-Videos hinzufügen

Clip fürs Handy umwandeln (H.264, höchstens 720p; HDR-Aufnahmen vorher in normale Farben umrechnen, sonst wirken sie blass) und ein Vorschaubild erzeugen:

```
ffmpeg -i clip.mov -vf "scale='if(gt(iw,ih),-2,min(720,iw))':'if(gt(iw,ih),min(720,ih),-2)',format=yuv420p" -c:v libx264 -crf 26 -preset slow -c:a aac -b:a 96k -movflags +faststart img/highlights/v01.mp4
ffmpeg -ss 1 -i img/highlights/v01.mp4 -frames:v 1 -q:v 4 img/highlights/v01.jpg
```

Danach in `index.html` bei `HIGHLIGHTS` eintragen: `{f:'v05', t:'2026-12-31', nr:[4], a:'Beschreibung', d:'0:14'}`

- `t` = Spieltag, nicht der Tag des Hochladens. Videos stehen immer oben, das neueste zuerst. Darunter kommen die Fotos in der Reihenfolge der Liste, ein neues Foto also dort einfügen, wo es erscheinen soll.
- `nr` = Trikotnummern unserer Spieler im Bild, für den Spieler-Filter und die Spielerprofile. Nr. 3 und Nr. 10 sind doppelt vergeben, dort zusätzlich `who:['Vorname Nachname']` angeben. Welche Nummern der Filter anbietet, steht in `HL_NRS`.
- `d` = Länge des Videos, `wide:true` für Querformat.

## Spielseite

Jedes gespielte Spiel von uns hat automatisch eine eigene Seite (`#spiel-JJJJ-MM-TT`). In `index.html` lässt sich ergänzen:

- `MVPS`: `{day:'2026-12-19', n:'Vorname Nachname', post:'https://…'}`. `post` (Instagram-Link) ist freiwillig.
- `REPORTS`: eigener Kurzbericht, z. B. `{'2026-12-19':'Text …'}`. Ohne Eintrag entsteht der Text aus den Satzergebnissen.
- Fotos und Videos erscheinen, wenn ihr Datum `t` in `HIGHLIGHTS` der Spieltag ist. Auch später hinzugefügte Fotos bekommen als `t` den Spieltag.

## Google-Suche

Titel, Beschreibung und strukturierte Daten stehen oben in `index.html`, dazu gibt es `robots.txt` und `sitemap.xml`. Ein Bestätigungs-Tag der Google Search Console (`google-site-verification`) gehört ebenfalls in den Kopf von `index.html` und muss dort bleiben.
