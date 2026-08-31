import React, { useEffect, useState, useCallback } from 'react';
import { reactExtension, useApi, Tile } from '@shopify/ui-extensions-react/point-of-sale';
import type { Cart } from '@shopify/ui-extensions/point-of-sale';

import { computeRoundingPlan } from './rounding';
import { resolveRoundUpVariantIds } from './resolveRoundUpVariants';
import {
  ROUNDING_APPLIED_PROPERTY,
  ROUNDING_LABEL,
  ROUNDING_PRODUCT_TITLE,
} from './config';

function CashRoundingTile() {
  const api = useApi<'pos.home.tile.render'>();
  const [cart, setCart] = useState<Cart | null>(api.cart.subscribable.initial ?? null);
  const [busy, setBusy] = useState(false);

  // Keep local cart state in sync with the live POS cart so the tile
  // enables/disables correctly as items are added, removed, or a return
  // is started. subscribe() may resolve synchronously or asynchronously
  // depending on the host, so we guard against unmounting mid-await.
  useEffect(() => {
    let cancelled = false;
    let unsubscribe: (() => void) | undefined;

    Promise.resolve(
      api.cart.subscribable.subscribe((updated) => setCart(updated))
    ).then(([unsub, current]) => {
      if (cancelled) {
        unsub();
        return;
      }
      unsubscribe = unsub;
      setCart(current);
    });

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [api]);

  const alreadyApplied = Boolean(cart?.properties?.[ROUNDING_APPLIED_PROPERTY]);
  const hasCompetingCartDiscount = Boolean(
    cart?.cartDiscount || (cart?.cartDiscounts && cart.cartDiscounts.length > 0)
  );

  const plan = cart ? computeRoundingPlan(parseFloat(cart.grandTotal)) : { direction: 'none' as const };

  const disabledReason = !cart
    ? 'Loading cart…'
    : alreadyApplied
    ? 'Rounding already applied'
    : plan.direction === 'none'
    ? 'No rounding needed'
    : hasCompetingCartDiscount && plan.direction === 'down'
    ? 'Remove existing discount first'
    : null;

  const handlePress = useCallback(async () => {
    if (!cart || disabledReason || busy) return;
    setBusy(true);
    try {
      if (plan.direction === 'down') {
        await api.cart.applyCartDiscount('FixedAmount', ROUNDING_LABEL, plan.amount.toFixed(2));
      } else if (plan.direction === 'up') {
        const variantIds = await resolveRoundUpVariantIds(api);
        const variantId = variantIds[plan.amount.toFixed(2) as '0.01' | '0.02'];
        if (!variantId) {
          await api.toast.show(
            `Create a "${ROUNDING_PRODUCT_TITLE}" product with $0.01/$0.02 variants to enable rounding up.`
          );
          return;
        }
        await api.cart.addLineItem(variantId, 1);
      }
      // Mark the cart so a second tap (or a re-render) doesn't double-apply.
      await api.cart.addCartProperties({ [ROUNDING_APPLIED_PROPERTY]: 'true' });
      await api.toast.show(`${ROUNDING_LABEL} applied`);
    } catch (err) {
      await api.toast.show('Could not apply cash rounding — try again.');
    } finally {
      setBusy(false);
    }
  }, [cart, plan, disabledReason, busy, api]);

  return (
    <Tile
      title="Round Cash"
      subtitle={disabledReason ?? `Adjust ${plan.direction === 'up' ? '+' : '-'}$${'amount' in plan ? plan.amount.toFixed(2) : '0.00'}`}
      enabled={!disabledReason && !busy}
      onPress={handlePress}
    />
  );
}

export default reactExtension('pos.home.tile.render', () => <CashRoundingTile />);
