# Klarvy 3

En klar överblick över det praktiska i livet: skog, mark, maskiner, fordon, byggnader, avtal och hyrda saker.

- **Telefonen är kärnan.** Allt sparas i telefonen, krypterat om man vill. Skanning sker bara där.
- **Datorn speglar telefonen.** Datorn visar en QR-kod som telefonen skannar. Telefonen skickar sedan en krypterad kopia via Klarvy-servern, som bara ser krypterad data. Datorn kan visa men inte ändra.
- Personnummer, kortnummer, kontonummer, IBAN och koder sparas aldrig.
- Påminnelser läggs i telefonens kalender som en .ics-fil.
- Avdelningar kan klistras in från skogsbruksplanen.
- Textläsning sker i telefonen (`ocr/`). QR-koder skapas och läses med självhostade bibliotek (`lib/`).
- **Klarvy Plus** (AI) är frivilligt och går via Klarvy-servern i `ai-server/`. Bara maskerad text skickas, aldrig bilder, och användaren kan välja bort AI för varje papper.

Servern sätts upp enligt kommentarerna i `ai-server/worker.js` och `ai-server/wrangler.toml`. När den är uppe skrivs adressen in i `DEFAULT_SERVER` i index.html.
