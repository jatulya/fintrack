import { transactionsRepository } from '../transactions/transactions.repository.js';
import {
  buildAssetAllocation,
  matchesCategoryBucket,
  type CategoryBucket,
} from './assetAllocation.js';
import type {
  AggregationTransaction,
  CategoryBucketSummary,
  DashboardSummary,
  MonthlyInvestmentItem,
} from './dashboard.types.js';

function monthKey(date: Date): string {
  return date.toISOString().substring(0, 7);
}

function previousMonthKey(from: Date = new Date()): string {
  const previous = new Date(
    Date.UTC(from.getUTCFullYear(), from.getUTCMonth() - 1, 1),
  );
  return monthKey(previous);
}

/** Sum of transaction amounts in the bucket category (direction-agnostic). */
function sumAmounts(
  transactions: AggregationTransaction[],
  bucket: CategoryBucket,
  month?: string,
): number {
  return transactions.reduce((total, tx) => {
    if (!matchesCategoryBucket(tx, bucket)) {
      return total;
    }
    if (month && !tx.spent_at.startsWith(month)) {
      return total;
    }
    return total + Number(tx.amount);
  }, 0);
}

function changePercent(current: number, previous: number): number {
  if (previous === 0) {
    if (current === 0) return 0;
    return current > 0 ? 100 : -100;
  }
  return Math.round(((current - previous) / Math.abs(previous)) * 100);
}

function bucketSummary(
  transactions: AggregationTransaction[],
  bucket: CategoryBucket,
  currentMonth: string,
  previousMonth: string,
): CategoryBucketSummary {
  const amount = sumAmounts(transactions, bucket);
  const currentMonthAmount = sumAmounts(transactions, bucket, currentMonth);
  const previousMonthAmount = sumAmounts(transactions, bucket, previousMonth);

  return {
    amount: Math.round(amount * 100) / 100,
    changePercent: changePercent(currentMonthAmount, previousMonthAmount),
  };
}

function calculateSavingsRate(
  transactions: AggregationTransaction[],
  currentMonth: string,
): number {
  let income = 0;
  let expense = 0;

  for (const tx of transactions) {
    if (!tx.spent_at.startsWith(currentMonth)) {
      continue;
    }

    const amount = Number(tx.amount);
    if (tx.direction === 'received') {
      income += amount;
    } else {
      expense += amount;
    }
  }

  if (income <= 0) {
    return 0;
  }

  return Math.round(((income - expense) / income) * 100);
}

/** Investment totals for the last N months (oldest first), including empty months. */
function buildMonthlyInvestments(
  transactions: AggregationTransaction[],
  months: number,
  from: Date = new Date(),
): MonthlyInvestmentItem[] {
  const items: MonthlyInvestmentItem[] = [];
  for (let offset = months - 1; offset >= 0; offset -= 1) {
    const month = monthKey(
      new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth() - offset, 1)),
    );
    items.push({
      month,
      amount: Math.round(sumAmounts(transactions, 'investments', month) * 100) / 100,
    });
  }
  return items;
}

export class DashboardService {
  constructor(private readonly transactions = transactionsRepository) {}

  async getSummary(userId: string, months = 6): Promise<DashboardSummary> {
    const rows = await this.transactions.findAllWithCategoryForUser(userId);
    const transactions: AggregationTransaction[] = rows.map((row) => ({
      amount: Number(row.amount),
      spent_at: row.spent_at,
      direction: row.direction,
      notes: row.notes ?? '',
      categories: row.categories,
    }));

    const now = new Date();
    const currentMonth = monthKey(now);
    const previousMonth = previousMonthKey(now);

    return {
      savings: bucketSummary(transactions, 'savings', currentMonth, previousMonth),
      investments: bucketSummary(
        transactions,
        'investments',
        currentMonth,
        previousMonth,
      ),
      savingsRate: calculateSavingsRate(transactions, currentMonth),
      assetAllocation: buildAssetAllocation(transactions),
      monthlyInvestments: buildMonthlyInvestments(transactions, months, now),
    };
  }
}

export const dashboardService = new DashboardService();
