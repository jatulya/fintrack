import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useApp } from '../../../data/api/AppContext';
import { transactionsApi } from '../../../data/api/transactionsApi';
import { unwrapApiResult } from '../../auth/types/authTypes';
import {
  TRANSACTIONS_PAGE_SIZE,
  type Transaction,
  type TransactionDirection,
  type TransactionSortField,
} from '../../../data/models/transactions/types/transactionTypes';
import { parseMoneyDiaryFiltersFromSearch } from '../../analytics/ui/analyticsUrlUtils';

const ALL = 'All';

/**
 * Filtered, sortable, infinitely-scrolling transaction list.
 * Filters start from the URL (e.g. links from Analytics); choosing a filter in the UI overrides it.
 */
export function useTransactionList(enabled: boolean) {
  const { categories, transactionsRevision } = useApp();
  const [searchParams] = useSearchParams();
  const urlFilters = useMemo(
    () => parseMoneyDiaryFiltersFromSearch(searchParams.toString()),
    [searchParams],
  );

  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [directionOverride, setDirectionOverride] = useState<string | null>(null);
  const [accountFilter, setAccountFilter] = useState(ALL);
  const [categoryOverride, setCategoryOverride] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<TransactionSortField>('spentAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [hasMore, setHasMore] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadMoreRef = useRef<HTMLTableRowElement>(null);
  const offsetRef = useRef(0);
  const hasMoreRef = useRef(true);
  const isFetchingRef = useRef(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(searchTerm.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [searchTerm]);

  // Category ids from the URL: explicit ids win, otherwise labels are resolved once themes load.
  const urlCategoryIds = useMemo(() => {
    if (urlFilters.categoryIds?.length) return urlFilters.categoryIds;
    if (urlFilters.categoryId) return [urlFilters.categoryId];
    const byLabel = (urlFilters.categories ?? [])
      .map((label) => categories.find((c) => c.label === label)?.id)
      .filter((id): id is string => Boolean(id));
    return byLabel.length > 0 ? byLabel : undefined;
  }, [urlFilters, categories]);

  const categoryIds = useMemo(() => {
    if (categoryOverride === null) return urlCategoryIds;
    return categoryOverride === ALL ? undefined : [categoryOverride];
  }, [categoryOverride, urlCategoryIds]);
  const categoryFilter = categoryIds?.length === 1 ? categoryIds[0] : ALL;

  const directionFilter = directionOverride ?? urlFilters.direction ?? ALL;
  const urlCategoryFiltersPending =
    Boolean(urlFilters.categories?.length) &&
    !urlFilters.categoryId &&
    !urlFilters.categoryIds?.length &&
    categories.length === 0;

  const listParams = useMemo(
    () => ({
      limit: TRANSACTIONS_PAGE_SIZE,
      direction: directionFilter === ALL ? undefined : (directionFilter as TransactionDirection),
      accountId: accountFilter === ALL ? undefined : accountFilter,
      categoryIds,
      spentFrom: urlFilters.spentFrom,
      spentTo: urlFilters.spentTo,
      search: debouncedSearch || undefined,
      sortBy,
      sortOrder,
    }),
    [directionFilter, accountFilter, categoryIds, urlFilters, debouncedSearch, sortBy, sortOrder],
  );

  const fetchPage = useCallback(
    async (reset: boolean) => {
      if (isFetchingRef.current) return;
      if (!reset && !hasMoreRef.current) return;

      isFetchingRef.current = true;
      setError(null);

      if (reset) {
        setIsLoading(true);
        offsetRef.current = 0;
        hasMoreRef.current = true;
      } else {
        setIsLoadingMore(true);
      }

      try {
        const result = await transactionsApi.list({
          ...listParams,
          offset: reset ? 0 : offsetRef.current,
        });
        const { transactions: page, hasMore: pageHasMore } = unwrapApiResult(result);

        setTransactions((prev) => (reset ? page : [...prev, ...page]));
        hasMoreRef.current = pageHasMore;
        setHasMore(pageHasMore);
        offsetRef.current = reset ? page.length : offsetRef.current + page.length;
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load transactions');
        if (reset) {
          setTransactions([]);
          hasMoreRef.current = false;
          setHasMore(false);
        }
      } finally {
        isFetchingRef.current = false;
        setIsLoading(false);
        setIsLoadingMore(false);
      }
    },
    [listParams],
  );

  useEffect(() => {
    if (!enabled || urlCategoryFiltersPending) return;
    void fetchPage(true);
  }, [fetchPage, transactionsRevision, enabled, urlCategoryFiltersPending]);

  useEffect(() => {
    const sentinel = loadMoreRef.current;
    if (!sentinel || !enabled) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !isLoading && !isLoadingMore && hasMore) {
          void fetchPage(false);
        }
      },
      { root: null, rootMargin: '200px', threshold: 0 },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [fetchPage, hasMore, isLoading, isLoadingMore, enabled]);

  const toggleSort = (field: TransactionSortField) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
  };

  return {
    transactions,
    hasMore,
    isLoading,
    isLoadingMore,
    error,
    loadMoreRef,
    reload: () => fetchPage(true),
    retry: () => fetchPage(transactions.length === 0),
    removeFromList: (id: string) => setTransactions((prev) => prev.filter((t) => t.id !== id)),
    replaceInList: (updated: Transaction) =>
      setTransactions((prev) => prev.map((item) => (item.id === updated.id ? updated : item))),
    filters: {
      searchTerm,
      setSearchTerm,
      directionFilter,
      setDirectionFilter: setDirectionOverride,
      accountFilter,
      setAccountFilter,
      categoryFilter,
      setCategoryFilter: setCategoryOverride,
      toggleSort,
    },
  };
}

export type TransactionList = Omit<ReturnType<typeof useTransactionList>, 'loadMoreRef'>;
