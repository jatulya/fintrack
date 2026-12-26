/** Indian-rupee amount, e.g. ₹12,345.5. Pass `maxDecimals = 0` to round to whole rupees. */
export function formatCurrency(amount: number, maxDecimals = 2): string {
  return `₹${amount.toLocaleString('en-IN', { maximumFractionDigits: maxDecimals })}`;
}

/** Whole-rupee amount, e.g. ₹12,346. */
export function formatInr(amount: number): string {
  return formatCurrency(amount, 0);
}
