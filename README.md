# Arschloch – Street Edition 🃏

Das Kartenspiel „Arschloch“ als Web-App im Mobile-Game-Look: du gegen 3 KI-Jungs auf einer Holzbank im Hinterhof vor der Kellerwand (Street Edition).
Gebaut mit Vite, React und TypeScript.

## Starten

```bash
npm install      # einmalig
npm run dev      # startet http://localhost:5173 (öffnet den Browser automatisch)
```

Weitere Befehle:

| Befehl            | Zweck                                          |
|-------------------|------------------------------------------------|
| `npm run build`   | Typprüfung und Produktions-Build nach `dist/`  |
| `npm run preview` | Den gebauten Stand lokal ansehen               |
| `npm test`        | Tests der Spiellogik (inkl. 60 simulierter Runden mit blindem Tausch) |

## Anpassen: Namen & Avatare

Alles steht in **`src/config.ts`**:

- `PLAYERS`: Namen und Avatar pro Sitzplatz (`[0]` unten = du, `[1]` links, `[2]` oben, `[3]` rechts).
- `AVATARS`: Cartoon-Presets nach dem Foto (`fliege`, `locke`, `frosty`, `don` und als Ersatz `vollbart`, `lockenkopf`, `blondi`).
  Frisur, Bart, Hautton, Outfit, Gesichtsausdruck und Accessoires lassen sich dort ändern.
- `TIMING`: Tempo der KI und der Animationen.

Musik und Soundeffekte werden im Browser erzeugt (`src/music.ts`, `src/sound.ts`), es gibt keine Audiodateien.

## Projektstruktur

```
src/
  config.ts            Namen, Avatare, Timing
  game/cards.ts        Deck (7 bis Ass), Rangfolge, Hilfsfunktionen
  game/rules.ts        Gültige Kombinationen, Stichzwang
  game/engine.ts       Spielzustand: Züge, Stiche, Ränge, Kartentausch, Ansagen
  game/ai.ts           KI für Züge und Kartentausch
  game/engine.test.ts  Tests
  components/          Szene (Hof/Keller), Avatar, Karten, Sitzplätze, Hand, Dialoge
  styles/app.css       Styles und Animationen
```

## Regeln (Kurzfassung)

- Rangfolge: 7 < 8 < 9 < Bube < Dame < König < **10** < **Ass**.
- Runde 1 beginnt, wer die ♣7 hat (mit beliebigen Karten). Ab Runde 2 eröffnet das Arschloch.
- Gelegt werden Einzelkarten, Paare, Drillinge oder Vierlinge, und zwar gleich viele Karten mit höherem Wert.
- Wer passt, ist bis zum nächsten Stich raus. Ein Ass beendet den Stich sofort.
- Ränge: King, Vize-King, Vize-Arschloch, Arschloch.
- Tausch (blind): Der King sieht die Karten des Arschlochs nicht, sondern fragt nach Werten („Hast du ein Ass?“).
  Hat es den Wert, muss es eine Karte davon abgeben (lügen geht nicht), sonst fragt der King weiter.
  2 Karten, höchstens 1 Ass. Ein Ex-Arschloch als King fragt nach 4 Karten. Vize-King fragt das Vize-Arschloch nach 1 Karte.
  Danach gibt der Fragende gleich viele eigene Karten zurück.
- 3 Asse oder 4 Zehner werden automatisch angesagt, auch wenn sie erst durch den Tausch zusammenkommen.
