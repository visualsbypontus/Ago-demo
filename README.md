# Ägo – demo

Demoversion med påhittad data för Anders. Öppnas direkt med allt ifyllt. "Återställ demon" längst upp på startsidan tar tillbaka utgångsläget efter en visning.

## Om appen

En app i webbläsaren för att samla skog, mark, maskiner, fordon, byggnader, avtal och det du hyr. Den fungerar på mobil och dator och kan läggas på hemskärmen som en vanlig app.

## Vad den gör

- **Översikt** sorterad efter område, med filter för varje kategori, avtal och hyrt.
- **Smart koll** för varje kategori:
  - Skog: avdelningar med ålder och trädslag ger förslag på röjning, gallring och när en avdelning närmar sig slutavverkning.
  - Maskiner: räknar ut när nästa service är dags.
  - Fordon: påminner om besiktningen.
  - Avtal: säger till innan uppsägningstiden går ut och tipsar om hur du kan spara pengar.
  - Hyrt: märker när en maskin står still och visar vad du sparar på att lämna tillbaka den.
- **Fota ett papper**: välj vad det är (servicekvitto, avverkning, skogsbruksplan, avtal, kvitto). Fyll i det viktigaste, så uppdaterar appen rätt fält, bockar av att göra-punkter och sparar bilden.
- **Flikar på varje sak**: Översikt, Skog/Service/Logg, Privat (kan låsas med Face ID), Att göra, Anteckningar, Kontakter.
- **Tidigare hyrt**: det du lämnat tillbaka flyttas hit och syns inte längre i översikten.
- **Exempeldata** för att visa appen utan att fylla i något.

## Var datan ligger

Allt sparas bara i webbläsaren på enheten (localStorage). Det finns ingen server och inget skickas någonstans. Under **Inställningar → Din data** gör du en säkerhetskopia eller flyttar datan till en annan enhet.

Låset för fliken Privat använder enhetens Face ID, Touch ID eller kod. Det hindrar att någon som lånar telefonen ser priser, men det krypterar inte datan.

## Lägga upp på GitHub Pages

1. Skapa ett nytt repo på GitHub, till exempel `ago-demo`.
2. Ladda upp alla filer i den här mappen till repots rot. Ta med `.nojekyll`.
3. Gå till **Settings → Pages** i repot.
4. Under **Build and deployment**: välj **Deploy from a branch**, branch `main` och mapp `/ (root)`. Spara.
5. Efter någon minut ligger appen på `https://DITT-NAMN.github.io/ago-demo/`.

Eller från terminalen:

```bash
cd ago-demo
git init
git add .
git commit -m "Första versionen av Ägo"
git branch -M main
git remote add origin https://github.com/DITT-NAMN/ago-demo.git
git push -u origin main
```

Slå sedan på Pages enligt steg 3–4.

## Uppdatera appen

Ändra filerna och ladda upp igen. Höj versionen i `sw.js` (`ago-v1` till `ago-v2`), annars kan telefoner som installerat appen visa den gamla versionen en stund.

## Filer

| Fil | Vad |
|---|---|
| `index.html` | Hela appen: utseende och logik |
| `manifest.webmanifest` | Gör att appen kan installeras på hemskärmen |
| `sw.js` | Gör att appen fungerar utan nät |
| `icon*.png`, `icon.svg` | Appikoner |
| `.nojekyll` | Talar om för GitHub Pages att filerna ska visas som de är |

## Nästa steg

- **Riktig AI-läsning av papper.** Kräver en liten server som skickar bilden till en AI-tjänst, till exempel Claude API. Då fylls formuläret i automatiskt.
- **Synk mellan enheter.** Kräver en tjänst för krypterad synk.
- **Fastighetsuppgifter från Lantmäteriet.** Kräver avtal med Lantmäteriet.
