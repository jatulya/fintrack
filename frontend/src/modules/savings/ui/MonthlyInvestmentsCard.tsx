import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useApp } from '../../../data/api/AppContext';
import { fetchAllTransactions } from '../../../data/api/fetchAllTransactions';
import { monthDateRange } from '../../../common/utils/dates';
import type { MonthlyInvestmentItem } from '../../../data/models/dashboard/types/dashboardTypes';
import type { Transaction } from '../../../data/models/transactions/types/transactionTypes';
import { strings } from '../../../common/texts/strings';
import { formatInr } from '../../../common/utils/currency';

interface MonthlyInvestmentsCardProps {
  items: MonthlyInvestmentItem[];
  months: 6 | 12;
  onMonthsChange: (months: 6 | 12) => void;
  isLoading?: boolean;
}

function monthLabel(month: string): string {
  const [year, monthIndex] = month.split('-').map(Number);
  return new Date(year, monthIndex - 1, 1).toLocaleDateString('en-IN', {
    month: 'short',
    year: '2-digit',
  });
}

/** Same rule the backend uses to treat a theme as an investment. */
const INVESTMENT_LABEL = /\binvestments?\b/i;

export const MonthlyInvestmentsCard: React.FC<MonthlyInvestmentsCardProps> = ({
  items,
  months,
  onMonthsChange,
  isLoading = false,
}) => {
  const { categories, transactionsRevision } = useApp();
  const [selectedMonth, setSelectedMonth] = useState<string | null>(null);
  const [details, setDetails] = useState<Transaction[]>([]);
  const [loadedMonth, setLoadedMonth] = useState<string | null>(null);
  const [detailsError, setDetailsError] = useState(false);

  const investmentCategoryIds = useMemo(
    () => categories.filter((c) => INVESTMENT_LABEL.test(c.label)).map((c) => c.id),
    [categories],
  );

  useEffect(() => {
    if (!selectedMonth || investmentCategoryIds.length === 0) return;

    let cancelled = false;
    const month = selectedMonth;

    fetchAllTransactions({
      categoryIds: investmentCategoryIds,
      ...monthDateRange(month),
      sortBy: 'spentAt',
      sortOrder: 'desc',
    })
      .then((rows) => {
        if (cancelled) return;
        setDetails(rows);
        setDetailsError(false);
        setLoadedMonth(month);
      })
      .catch(() => {
        if (cancelled) return;
        setDetails([]);
        setDetailsError(true);
        setLoadedMonth(month);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedMonth, investmentCategoryIds, transactionsRevision]);

  const detailsLoading = selectedMonth !== null && loadedMonth !== selectedMonth && investmentCategoryIds.length > 0;
  const visibleDetails = selectedMonth !== null && loadedMonth === selectedMonth ? details : [];

  const total = items.reduce((sum, item) => sum + item.amount, 0);
  const max = Math.max(...items.map((item) => item.amount), 0);
  const average = items.length > 0 ? total / items.length : 0;

  return (
    <div className="savings-panel mb-6">
      <div className="flex items-start justify-between gap-3 mb-5">
        <div>
          <h3 className="font-semibold text-lg m-0">{strings.savingsMonthlyInvestmentTitle}</h3>
          <div className="flex gap-1 mt-2" role="group" aria-label="Time range">
            {([6, 12] as const).map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={months === value}
                onClick={() => {
                  setSelectedMonth(null);
                  onMonthsChange(value);
                }}
                className={`px-3 py-1 rounded-xl text-xs font-semibold border-none cursor-pointer transition-colors ${
                  months === value ? 'bg-accent text-white' : 'bg-white/60 text-body-muted'
                }`}
              >
                {value}M
              </button>
            ))}
          </div>
        </div>
        {!isLoading && total > 0 && (
          <p className="text-xs text-body-muted m-0 text-right">
            {strings.savingsMonthlyInvestmentAverage}
            <span className="block font-bold text-sm text-accent">{formatInr(average)}</span>
          </p>
        )}
      </div>

      {isLoading ? (
        <p className="text-body-muted m-0">Counting your monthly investments...</p>
      ) : total === 0 ? (
        <p className="text-body-muted m-0">
          {strings.savingsMonthlyInvestmentEmpty.replace('{months}', String(months))}
        </p>
      ) : (
        <div className="space-y-2">
          {[...items].reverse().map((item) => {
            const isOpen = selectedMonth === item.month;
            return (
              <div key={item.month}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  disabled={item.amount === 0}
                  onClick={() => setSelectedMonth(isOpen ? null : item.month)}
                  className="w-full flex items-center gap-3 p-1 rounded-xl border-none bg-transparent cursor-pointer disabled:cursor-default text-left"
                >
                  <span className="text-xs font-medium text-body-muted w-14 shrink-0">
                    {monthLabel(item.month)}
                  </span>
                  <div className="flex-1 h-2 bg-secondary/50 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-accent/80 rounded-full transition-all"
                      style={{ width: `${max > 0 ? (item.amount / max) * 100 : 0}%` }}
                    />
                  </div>
                  <span className="text-sm font-bold w-24 text-right shrink-0">
                    {formatInr(item.amount)}
                  </span>
                  <ChevronDown
                    size={14}
                    className={`shrink-0 text-body-muted transition-transform ${isOpen ? 'rotate-180' : ''} ${item.amount === 0 ? 'invisible' : ''}`}
                  />
                </button>

                {isOpen && (
                  <div className="ml-[4.25rem] mr-6 mb-2 mt-1 space-y-1.5">
                    {detailsLoading ? (
                      <p className="text-xs text-body-muted m-0">Loading entries...</p>
                    ) : detailsError ? (
                      <p className="text-xs text-body-muted m-0">Could not load these entries.</p>
                    ) : visibleDetails.length === 0 ? (
                      <p className="text-xs text-body-muted m-0">No entries found.</p>
                    ) : (
                      visibleDetails.map((tx) => (
                        <div key={tx.id} className="flex items-center justify-between gap-3 text-xs">
                          <span className="min-w-0 truncate">
                            <span className="font-medium">{tx.notes.trim() || tx.categoryLabel}</span>
                            <span className="text-body-muted">
                              {' · '}
                              {new Date(tx.spentAt).toLocaleDateString()}
                            </span>
                          </span>
                          <span className="font-bold shrink-0">{formatInr(tx.amount)}</span>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
