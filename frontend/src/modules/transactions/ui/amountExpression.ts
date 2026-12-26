/**
 * Evaluates a simple amount such as "250 + 120 - 30.5".
 * Only numbers, "+" and "-" are allowed. Returns null when the input is invalid.
 */
export function evaluateAmountExpression(input: string): number | null {
  const cleaned = input.replace(/[\s,]/g, '');
  if (!cleaned || !/^[+-]?(\d+\.?\d*|\.\d+)([+-](\d+\.?\d*|\.\d+))*$/.test(cleaned)) {
    return null;
  }

  const terms = cleaned.match(/[+-]?(\d+\.?\d*|\.\d+)/g);
  if (!terms) return null;

  const total = terms.reduce((sum, term) => sum + parseFloat(term), 0);
  return Math.round(total * 100) / 100;
}

export function hasAmountOperator(input: string): boolean {
  return /\d\s*[+-]/.test(input);
}
