import { unwrapApiResult } from '../../modules/auth/types/authTypes';
import {
  TRANSACTIONS_PAGE_SIZE,
  type ListTransactionsParams,
  type Transaction,
} from '../models/transactions/types/transactionTypes';
import { transactionsApi } from './transactionsApi';

/** Pages through the transactions list until every match has been loaded. */
export async function fetchAllTransactions(
  params: Omit<ListTransactionsParams, 'limit' | 'offset'> = {},
): Promise<Transaction[]> {
  const all: Transaction[] = [];
  let offset = 0;

  for (;;) {
    const page = unwrapApiResult(
      await transactionsApi.list({ ...params, limit: TRANSACTIONS_PAGE_SIZE, offset }),
    );
    all.push(...page.transactions);
    if (!page.hasMore || page.transactions.length === 0) break;
    offset += TRANSACTIONS_PAGE_SIZE;
  }

  return all;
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
