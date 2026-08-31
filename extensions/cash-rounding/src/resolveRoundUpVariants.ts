import type { StandardApi } from '@shopify/ui-extensions/point-of-sale';

import { ROUNDING_PRODUCT_TITLE } from './config';

export type RoundUpVariantIds = Record<'0.01' | '0.02', number | null>;

// Cached per extension session so we don't re-search the catalog on every
// tile render — only the first lookup pays the network cost.
let cached: RoundUpVariantIds | null = null;

function centsOf(price: string): number {
  return Math.round(parseFloat(price) * 100);
}

export async function resolveRoundUpVariantIds(
  api: StandardApi<'pos.home.tile.render'>,
): Promise<RoundUpVariantIds> {
  if (cached) return cached;

  const result = await api.productSearch.searchProducts({
    queryString: ROUNDING_PRODUCT_TITLE,
    first: 10,
  });

  const match = result.items.find(
    (product) =>
      product.title.trim().toLowerCase() ===
      ROUNDING_PRODUCT_TITLE.trim().toLowerCase(),
  );

  const resolved: RoundUpVariantIds = { '0.01': null, '0.02': null };
  for (const variant of match?.variants ?? []) {
    const cents = centsOf(variant.price);
    if (cents === 1) resolved['0.01'] = variant.id;
    if (cents === 2) resolved['0.02'] = variant.id;
  }

  cached = resolved;
  return resolved;
}
