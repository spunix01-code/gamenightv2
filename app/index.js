import { discountedVariants, restoredVariants, nextAction } from './prices.js';

const store = process.env.SHOPIFY_STORE;
const apiVersion = process.env.SHOPIFY_API_VERSION;
const clientId = process.env.SHOPIFY_CLIENT_ID;
const clientSecret = process.env.SHOPIFY_CLIENT_SECRET;

let accessToken;

// Appar från Dev Dashboard får en token som bara gäller ett dygn, så en ny hämtas inför varje kontroll
async function fetchAccessToken() {
  const response = await fetch(`https://${store}/admin/oauth/access_token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: clientId,
      client_secret: clientSecret,
    }),
  });

  if (!response.ok) {
    throw new Error(`Kunde inte hämta access token från Shopify (${response.status})`);
  }
  const data = await response.json();
  return data.access_token;
}

async function shopifyGraphQL(query, variables = {}) {
  const response = await fetch(`https://${store}/admin/api/${apiVersion}/graphql.json`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Access-Token': accessToken,
    },
    body: JSON.stringify({ query, variables }),
  });

  const result = await response.json();
  if (result.errors) {
    throw new Error(JSON.stringify(result.errors));
  }
  return result.data;
}

async function getSaleProducts() {
  const data = await shopifyGraphQL(`
    {
      products(first: 50, query: "tag:regnrea") {
        nodes {
          id
          title
          variants(first: 10) {
            nodes {
              id
              price
              compareAtPrice
            }
          }
        }
      }
    }
  `);
  return data.products.nodes;
}

async function isRaining() {
  // FORCE_RAIN gör att rean går att testa oavsett väder
  if (process.env.FORCE_RAIN === 'true') {
    return true;
  }
  if (process.env.FORCE_RAIN === 'false') {
    return false;
  }

  const response = await fetch('https://api.open-meteo.com/v1/forecast?latitude=59.33&longitude=18.07&current=precipitation');
  const data = await response.json();
  return data.current.precipitation > 0;
}

async function updateVariants(productId, variants) {
  const data = await shopifyGraphQL(`
    mutation ($productId: ID!, $variants: [ProductVariantsBulkInput!]!) {
      productVariantsBulkUpdate(productId: $productId, variants: $variants) {
        userErrors {
          field
          message
        }
      }
    }
  `, { productId, variants });

  const errors = data.productVariantsBulkUpdate.userErrors;
  if (errors.length > 0) {
    throw new Error(JSON.stringify(errors));
  }
}

async function applyDiscount(products) {
  for (const product of products) {
    const variants = discountedVariants(product.variants.nodes, 15);
    if (variants.length > 0) {
      await updateVariants(product.id, variants);
    }
  }
}

async function restorePrices(products) {
  for (const product of products) {
    const variants = restoredVariants(product.variants.nodes);
    if (variants.length > 0) {
      await updateVariants(product.id, variants);
    }
  }
}

async function getShop() {
  const data = await shopifyGraphQL(`
    {
      shop {
        id
        metafield(namespace: "custom", key: "regnrea_aktiv") {
          value
        }
      }
    }
  `);
  return data.shop;
}

async function setSaleActive(shopId, active) {
  const data = await shopifyGraphQL(`
    mutation ($metafields: [MetafieldsSetInput!]!) {
      metafieldsSet(metafields: $metafields) {
        userErrors {
          field
          message
        }
      }
    }
  `, {
    metafields: [{ ownerId: shopId, namespace: 'custom', key: 'regnrea_aktiv', type: 'boolean', value: String(active) }],
  });

  const errors = data.metafieldsSet.userErrors;
  if (errors.length > 0) {
    throw new Error(JSON.stringify(errors));
  }
}

async function checkWeather() {
  accessToken = await fetchAccessToken();

  const raining = await isRaining();
  const shop = await getShop();
  const saleActive = shop.metafield?.value === 'true';
  const products = await getSaleProducts();
  const action = nextAction(raining, saleActive);

  if (action === 'start') {
    await applyDiscount(products);
    await setSaleActive(shop.id, true);
    console.log(`Regn: ja, ${products.length} produkter sänkta`);
  } else if (action === 'stop') {
    await restorePrices(products);
    await setSaleActive(shop.id, false);
    console.log(`Regn: nej, ${products.length} produkter återställda`);
  } else {
    console.log(`Regn: ${raining ? 'ja' : 'nej'}, inget att ändra`);
  }
}

// Ett misslyckat anrop ska inte stoppa skriptet, nästa kontroll försöker igen
function runCheck() {
  checkWeather().catch((error) => console.error('Kontrollen misslyckades:', error.message));
}

// GitHub Actions startar skriptet själv, så där behövs bara en kontroll
if (process.argv.includes('--once')) {
  await checkWeather();
} else {
  runCheck();
  setInterval(runCheck, 30 * 60 * 1000);
}
