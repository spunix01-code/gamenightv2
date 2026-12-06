# Spelkvällen

En Shopify-butik som säljer pussel med 1000 bitar, sorterade efter motiv: berg och dalar, skog och vatten, hav och kust och blommor. Butiken ska ligga på gamenight.denken.se.

Projektet är en inlämningsuppgift i kursen Utveckling mot e-handelsplattformar. Temat bygger på Shopifys Skeleton-tema och följer designen från Denken & Co.

Planen är att lägga till en regnvädersrea: ett Node-skript hämtar vädret i Stockholm från Open-Meteo, och när det regnar sänks priset på pusslen via Shopifys Admin API. När det slutar regna återställs priserna.

## Starta temat lokalt

Du behöver Shopify CLI och tillgång till butiken gamenight-denken.

```
cd theme
shopify theme dev --store gamenight-denken.myshopify.com
```

Öppna sedan http://127.0.0.1:9292.

## Nycklar

Temat behöver inga nycklar. Regnvädersrean kommer att behöva en åtkomsttoken till Shopifys Admin API. Den ska ligga i en `.env`-fil som aldrig checkas in.
