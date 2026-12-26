/** Parses an API `spentAt` value, treating date-only strings as local midnight. */
export function parseSpentAt(spentAt: string): Date {
  return new Date(spentAt.includes('T') ? spentAt : `${spentAt}T00:00:00`);
}

/** Local date as YYYY-MM-DD, the format `<input type="date">` expects. */
export function toDateInputValue(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Local month as YYYY-MM, the format `<input type="month">` expects. */
export function toMonthInputValue(date: Date): string {
  return toDateInputValue(date).slice(0, 7);
}

/** First and last day (YYYY-MM-DD) of a YYYY-MM month. */
export function monthDateRange(monthKey: string): { spentFrom: string; spentTo: string } {
  const [year, month] = monthKey.split('-').map(Number);
  const lastDay = new Date(year, month, 0).getDate();
  return {
    spentFrom: `${monthKey}-01`,
    spentTo: `${monthKey}-${String(lastDay).padStart(2, '0')}`,
  };
}
