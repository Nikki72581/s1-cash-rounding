// -----------------------------------------------------------------------
// EDIT THESE per store before deploying.
// -----------------------------------------------------------------------

// Create this product once in Shopify Admin, with this EXACT title and two
// variants priced at $0.01 and $0.02. The tile finds it by title at runtime
// via api.productSearch — no variant IDs to configure or redeploy for.
// Both variants should be marked non-taxable and excluded from your normal
// sales/inventory reporting if possible.
//
// Map both variants' SKUs to the SAME non-stock item in Acumatica
// (IN202000) so both post to your penny write-off account identically.
export const ROUNDING_PRODUCT_TITLE = 'Cash Rounding Adjustment';

// The increment cash rounding rounds to. 0.05 = nearest nickel (US/CA style).
export const ROUNDING_INCREMENT = 0.05;

// Cart property used to mark that rounding has already been applied to this
// cart, so the tile is idempotent even across re-renders or re-taps.
export const ROUNDING_APPLIED_PROPERTY = '_cash_rounding_applied';

// Discount / line item description shown on the cart, receipt, and the
// order that syncs to Acumatica.
export const ROUNDING_LABEL = 'Cash Rounding';
