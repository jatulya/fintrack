import { useState } from 'react';
import { useApp } from '../../../data/api/AppContext';
import type { TransactionDirection } from '../../../data/models/transactions/types/transactionTypes';
import { evaluateAmountExpression } from './amountExpression';

interface MoneyEntryInitialValues {
  direction: TransactionDirection;
  amount: number;
  accountId: string;
  categoryId: string;
  affectsBalance: boolean;
}

/** State and submit handling shared by the transaction and recurring-payment forms. */
export function useMoneyEntryForm(initial?: MoneyEntryInitialValues) {
  const { accounts, categories } = useApp();
  const [direction, setDirection] = useState<TransactionDirection>(initial?.direction ?? 'spent');
  const [amount, setAmount] = useState(initial ? String(initial.amount) : '');
  const [pickedAccountId, setAccountId] = useState(initial?.accountId ?? '');
  const [pickedCategoryId, setCategoryId] = useState(initial?.categoryId ?? '');
  const [affectsBalance, setAffectsBalance] = useState(initial?.affectsBalance ?? true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fall back to the first stash/theme until the user picks one (they may load after mount).
  const accountId = pickedAccountId || accounts[0]?.id || '';
  const categoryId = pickedCategoryId || categories[0]?.id || '';

  const parsedAmount = evaluateAmountExpression(amount);
  const noAccounts = accounts.length === 0;
  const noCategories = categories.length === 0;
  const canSubmit =
    parsedAmount !== null && parsedAmount > 0 && Boolean(accountId) && Boolean(categoryId);

  /** Runs `action`, closing on success and showing the error message on failure. */
  const submit = async (action: () => Promise<unknown>, onDone: () => void, failureMessage: string) => {
    if (!canSubmit) return;

    setIsSubmitting(true);
    setError(null);
    try {
      await action();
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : failureMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    accounts,
    categories,
    direction,
    setDirection,
    amount,
    setAmount,
    parsedAmount,
    accountId,
    setAccountId,
    categoryId,
    setCategoryId,
    affectsBalance,
    setAffectsBalance,
    isSubmitting,
    error,
    noAccounts,
    noCategories,
    canSubmit: canSubmit && !isSubmitting && !noAccounts && !noCategories,
    submit,
  };
}

export type MoneyEntryForm = ReturnType<typeof useMoneyEntryForm>;
