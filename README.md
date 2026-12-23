# Gamenight

En Shopify-butik som säljer pussel med 1000 bitar, sorterade efter motiv: berg och dalar, skog och vatten, hav och kust och blommor. När det regnar i Stockholm blir alla pussel 15 % billigare, och när det slutar regna går priserna tillbaka.

Projektet är en inlämningsuppgift i kursen Utveckling mot e-handelsplattformar.

- Butik: https://gamenight.denken.se
- Lösenord: `shaggy`

## Temat

Temat bygger på Shopifys Skeleton-tema och ligger i `theme/`. Allt innehåll, alltså produkter, kollektioner, menyer och bilder, kommer från admin.

- `sections/hero.liquid` och `sections/featured-collection.liquid` bygger startsidan.
- `sections/rain-banner.liquid` visar banderollen medan rean pågår. Den läser metafältet `custom.regnrea_aktiv` på butiken.
- `snippets/product-card.liquid` är produktkortet som används på startsidan, kollektionssidorna och i sök.
- 404, sök och temats lösenordssida är omskrivna på svenska. Butiken är en dev-butik, så utloggade besökare ser Shopifys egen lösenordssida. Temats version syns på `/password` när man redan är inne i butiken.
Eftersom jag inte kan ändra i en dev-butik till min egna lösenordssida så kan du se den här när du är inloggad: https://gamenight.denken.se/password
- Google Tag Manager ligger i `layout/theme.liquid`. GA4-taggen ligger i GTM, inte i koden.

Starta temat lokalt med Shopify CLI:

```
cd theme
shopify theme dev --store gamenight-denken.myshopify.com
```

Öppna sedan http://127.0.0.1:9292.

## Regnvädersrean

Skriptet ligger i `app/`. `index.js` pratar med Open-Meteo och Shopify, och `prices.js` räknar ut priserna.

Kör det lokalt (Node 20 eller senare):

```
cd app
cp .env.example .env
npm test
npm run dev
```

Fyll i `.env` med Client ID och Client secret från appen i Shopifys Dev Dashboard. Appen behöver `read_products` och `write_products`. Med `FORCE_RAIN=true` eller `FORCE_RAIN=false` går rean att testa oavsett väder.

I vanliga fall kör GitHub Actions skriptet en gång i timmen (`.github/workflows/regnrea.yml`). Testerna körs först, och sedan en kontroll med `node index.js --once`. Workflowet behöver de här secrets: `SHOPIFY_STORE`, `SHOPIFY_API_VERSION`, `SHOPIFY_CLIENT_ID` och `SHOPIFY_CLIENT_SECRET`.

## Varför den är byggd så här

Skriptet körs en gång i timmen, och regnar det en hel eftermiddag körs det kanske fem gånger i rad. Om varje körning sänkte priset med 15 % skulle ett pussel för 249 kr kosta 111 kr efter fem körningar. Därför sparar skriptet i ett metafält på butiken att rean redan är igång, och gör ingenting förrän vädret ändras. Samma metafält styr banderollen i temat, så de två kan inte hamna i otakt.

Det gamla priset sparas som jämförpris i Shopify. Då visar temat det överstruket av sig självt, och skriptet vet vad det ska sätta tillbaka när det slutar regna. Nackdelen är att pusslen i rean inte kan ha ett eget jämförpris samtidigt.

Prisberäkningen ligger i `prices.js`, som inte pratar med något API, så att den går att testa. Testerna körs i GitHub Actions före varje kontroll, så om jag har räknat fel når felet aldrig butiken. Jag provade att byta `Math.round` mot `Math.floor`, och då blev testet för 249 kr rött.

Det gick inte längre att skapa en anpassad app direkt i admin, bara i Dev Dashboard, och de apparnas token gäller i ett dygn. I stället för att byta token för hand hämtar skriptet en ny med appens Client ID och Client secret inför varje kontroll. Open-Meteo kräver ingen nyckel, så de enda hemligheterna är de två från Shopify.

Repot är privat, och då räknas Actions-minuterna. Var 30:e minut hade blivit runt 1 500 av 2 000 gratisminuter i månaden, så jag körde en gång i timmen i stället. Rean kan alltså starta upp till en timme efter att det har börjat regna.

## Bilder

Rean i admin:

![Rean i admin](docs/rea-admin.png)

Banderollen i butiken:

![Banderollen i butiken](docs/banderoll.jpg)

GA4:s realtidsvy:

![GA4 realtid](docs/ga4-realtid.png)
