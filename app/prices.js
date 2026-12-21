export function salePrice(price, percent) {
  return Math.round(Number(price) * (1 - percent / 100));
}

export function discountedVariants(variants, percent) {
  const updates = [];
  for (const variant of variants) {
    // Har varianten redan ett jämförpris är den redan sänkt
    if (variant.compareAtPrice) {
      continue;
    }
    updates.push({
      id: variant.id,
      price: String(salePrice(variant.price, percent)),
      compareAtPrice: variant.price,
    });
  }
  return updates;
}

export function restoredVariants(variants) {
  const updates = [];
  for (const variant of variants) {
    if (variant.compareAtPrice) {
      updates.push({ id: variant.id, price: variant.compareAtPrice, compareAtPrice: null });
    }
  }
  return updates;
}

export function nextAction(raining, saleActive) {
  if (raining && !saleActive) {
    return 'start';
  }
  if (!raining && saleActive) {
    return 'stop';
  }
  return 'nothing';
}
