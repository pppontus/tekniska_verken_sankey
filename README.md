# Tekniska verkens trafikflöde

Ett lokalt analysverktyg för att förstå vilket innehåll på Tekniska verkens webbplatser som är populärt. Verktyget bygger en förenklad innehållshierarki från sidornas URL-struktur. Banden i flödeskartan visar summerade sidvisningar inom en innehållsgren – de är inte observerade klick eller sessioner mellan sidor.

## Integritet

- CSV-filen läses enbart i webbläsarens arbetsminne och skickas aldrig någonstans.
- Query-parametrar och fragment tas bort innan en URL bearbetas vidare.
- Ingen data sparas i localStorage, IndexedDB, cookies, cache-API eller loggar.
- Appens Content Security Policy förbjuder alla nätverksanrop (`connect-src 'none'`).
- CSV/TSV-filer blockeras av både `.gitignore` och en kontroll före produktionsbygget.

När sidan laddas om försvinner den inlästa datan. GitHub Pages-versionen innehåller alltid bara det säkra tomläget.

## Accepterade filer

Verktyget accepterar UTF-8/UTF-8-BOM med komma eller semikolon som avgränsare.

Rå Piwik PRO-export:

- `Page URL`
- `Page views`
- `Unique page views`
- `Entries`
- `Page bounce rate`
- `Average time on page`
- `Exit rate`

Den äldre rensade tvåkolumnsvarianten stöds också, till exempel `Normalized URL` och `Page views (sum)`.

## Källor och normalisering

- **Huvudwebb** slår ihop `tekniskaverken.se` och `www.tekniskaverken.se`.
- **Gamla webbplatsen** och **Mina sidor** väljs separat.
- Beta-, översättnings-, infrastruktur-, lokala fil- och tekniska CMS-adresser filtreras bort.
- Sidor med samma normaliserade sökväg slås ihop. Frekvens- och tidsmått viktas med sidvisningar.

## Lokal utveckling

```bash
npm install
npm run dev
```

Kontroller före leverans:

```bash
npm run check
npm run build
```

Endast syntetiska testvärden får finnas i repot. Test med verklig export görs lokalt och får inte skapa beständiga filer eller skärmbilder i projektmappen.
