import { ROUNDING_INCREMENT } from './config';

export type RoundingPlan =
  | { direction: 'none' }
  | { direction: 'down'; amount: number } // apply as a cart discount
  | { direction: 'up'; amount: 0.01 | 0.02 }; // add the matching variant

/**
 * Given a cart total in dollars, compute the cash-rounding adjustment.
 * Amounts are handled in integer cents throughout to avoid float error.
 */
export function computeRoundingPlan(totalDollars: number): RoundingPlan {
  const totalCents = Math.round(totalDollars * 100);
  const incrementCents = Math.round(ROUNDING_INCREMENT * 100);

  const remainder = totalCents % incrementCents;
  if (remainder === 0) return { direction: 'none' };

  const roundDownCents = totalCents - remainder;
  const roundUpCents = roundDownCents + incrementCents;

  const downDelta = totalCents - roundDownCents; // positive cents to remove
  const upDelta = roundUpCents - totalCents; // positive cents to add

  if (downDelta <= upDelta) {
    return { direction: 'down', amount: downDelta / 100 };
  }

  // upDelta will only ever be 0.01 or 0.02 for a nickel increment.
  return { direction: 'up', amount: (upDelta / 100) as 0.01 | 0.02 };
}
