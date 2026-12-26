import type { Transaction } from '../../../data/models/transactions/types/transactionTypes';
import { parseSpentAt, toDateInputValue, toMonthInputValue } from '../../../common/utils/dates';
import { startOfDay, type PeriodPreset, type DateRange } from './periodSelection';

export type BucketGranularity = 'day' | 'month';

export interface ExpenseBucket {
  key: string;
  label: string;
  date: Date;
  expense: number;
}

export function getBucketGranularity(range: DateRange): BucketGranularity {
  const msPerDay = 24 * 60 * 60 * 1000;
  const spanDays = Math.ceil((range.end.getTime() - range.start.getTime()) / msPerDay) + 1;
  return spanDays <= 62 ? 'day' : 'month';
}

export function filterTransactionsByRange(
  transactions: Transaction[],
  range: DateRange,
): Transaction[] {
  return transactions.filter((t) => {
    const d = parseSpentAt(t.spentAt);
    return d >= range.start && d <= range.end;
  });
}

function formatDayLabel(date: Date): string {
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function formatMonthLabel(date: Date): string {
  return date.toLocaleDateString(undefined, { month: 'short', year: '2-digit' });
}

function iterateDays(range: DateRange, now = new Date()): Date[] {
  const days: Date[] = [];
  const cursor = startOfDay(range.start);
  const last = startOfDay(range.end);
  const today = startOfDay(now);
  const cappedLast = last > today ? today : last;
  while (cursor <= cappedLast) {
    days.push(new Date(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }
  return days;
}

function iterateMonths(range: DateRange, now = new Date()): Date[] {
  const months: Date[] = [];
  const cursor = new Date(range.start.getFullYear(), range.start.getMonth(), 1);
  const last = new Date(range.end.getFullYear(), range.end.getMonth(), 1);
  const currentMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const cappedLast = last > currentMonth ? currentMonth : last;
  while (cursor <= cappedLast) {
    months.push(new Date(cursor));
    cursor.setMonth(cursor.getMonth() + 1);
  }
  return months;
}

export function buildExpenseSeries(
  transactions: Transaction[],
  range: DateRange,
  granularity: BucketGranularity = getBucketGranularity(range),
  now = new Date(),
): ExpenseBucket[] {
  const expenses = filterTransactionsByRange(transactions, range).filter(
    (t) => t.direction === 'spent',
  );

  if (granularity === 'month') {
    const map = new Map<string, number>();
    for (const t of expenses) {
      const d = parseSpentAt(t.spentAt);
      const key = toMonthInputValue(d);
      map.set(key, (map.get(key) || 0) + t.amount);
    }
    return iterateMonths(range, now).map((date) => {
      const key = toMonthInputValue(date);
      return {
        key,
        label: formatMonthLabel(date),
        date,
        expense: map.get(key) || 0,
      };
    });
  }

  const map = new Map<string, number>();
  for (const t of expenses) {
    const d = parseSpentAt(t.spentAt);
    const key = toDateInputValue(d);
    map.set(key, (map.get(key) || 0) + t.amount);
  }
  return iterateDays(range, now).map((date) => {
    const key = toDateInputValue(date);
    return {
      key,
      label: formatDayLabel(date),
      date,
      expense: map.get(key) || 0,
    };
  });
}

export function buildCategoryTotals(
  transactions: Transaction[],
  range: DateRange,
): { name: string; value: number }[] {
  const map = filterTransactionsByRange(transactions, range)
    .filter((t) => t.direction === 'spent')
    .reduce(
      (acc, t) => {
        acc[t.categoryLabel] = (acc[t.categoryLabel] || 0) + t.amount;
        return acc;
      },
      {} as Record<string, number>,
    );

  return Object.entries(map)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);
}

export function getExpenseTitle(preset: PeriodPreset): string {
  switch (preset) {
    case 'weekly':
      return 'Weekly Expenses';
    case 'yearly':
      return 'Yearly Expenses';
    case 'custom':
      return 'Expenses';
    default:
      return 'Monthly Expenses';
  }
}

export function formatPeakLabel(date: Date, granularity: BucketGranularity): string {
  if (granularity === 'month') {
    return date.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  }
  return date.toLocaleDateString(undefined, { month: 'long', day: 'numeric' });
}

export function filterTransactionsByCategoryLabels(
  transactions: Transaction[],
  selectedLabels: Set<string> | null,
): Transaction[] {
  if (selectedLabels === null) return transactions;
  if (selectedLabels.size === 0) return [];
  return transactions.filter((t) => selectedLabels.has(t.categoryLabel));
}
