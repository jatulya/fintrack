import { useEffect, useState } from 'react';
import { monthDateRange } from '../../../common/utils/dates';
import { useApp } from '../../../data/api/AppContext';
import { fetchAllTransactions } from '../../../data/api/fetchAllTransactions';

/**
 * Total spent per category id for a YYYY-MM month.
 * Loads the month from the server so totals stay correct beyond the first page of transactions.
 */
export function useMonthlySpendByCategory(month: string): Record<string, number> {
  const { transactionsRevision } = useApp();
  const [spentByCategory, setSpentByCategory] = useState<Record<string, number>>({});

  useEffect(() => {
    let cancelled = false;

    fetchAllTransactions({ direction: 'spent', ...monthDateRange(month) })
      .then((rows) => {
        if (cancelled) return;
        const totals: Record<string, number> = {};
        for (const t of rows) totals[t.categoryId] = (totals[t.categoryId] ?? 0) + t.amount;
        setSpentByCategory(totals);
      })
      .catch(() => {
        if (!cancelled) setSpentByCategory({});
      });

    return () => {
      cancelled = true;
    };
  }, [month, transactionsRevision]);

  return spentByCategory;
}
