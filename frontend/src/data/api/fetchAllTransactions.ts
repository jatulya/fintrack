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
