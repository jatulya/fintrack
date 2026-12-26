import React, { useState } from 'react';
import { CustomModal } from '../../../common/components/CustomModal';
import { InputField } from '../../../common/components/InputField';
import { useApp } from '../../../data/api/AppContext';
import type { Transaction } from '../../../data/models/transactions/types/transactionTypes';
import { strings } from '../../../common/texts/strings';
import { MoneyEntryFields } from './MoneyEntryFields';
import { useMoneyEntryForm } from './useMoneyEntryForm';

interface TransactionFormModalProps {
  /** When set, the modal edits this transaction; otherwise it creates a new one. */
  transaction?: Transaction;
  onClose: () => void;
  onUpdated?: (transaction: Transaction) => void;
}

const today = () => new Date().toISOString().split('T')[0];

export const TransactionFormModal: React.FC<TransactionFormModalProps> = ({
  transaction,
  onClose,
  onUpdated,
}) => {
  const { createTransaction, updateTransaction } = useApp();
  const form = useMoneyEntryForm(transaction);
  const [spentAt, setSpentAt] = useState(transaction ? transaction.spentAt.slice(0, 10) : today());
  const [notes, setNotes] = useState(transaction?.notes ?? '');

  const handleSubmit = () => {
    const input = {
      accountId: form.accountId,
      categoryId: form.categoryId,
      amount: form.parsedAmount ?? 0,
      spentAt,
      notes,
      direction: form.direction,
      affectsBalance: form.affectsBalance,
    };

    return transaction
      ? form.submit(
          async () => onUpdated?.(await updateTransaction(transaction.id, input)),
          onClose,
          'Failed to update transaction',
        )
      : form.submit(() => createTransaction(input), onClose, 'Failed to create transaction');
  };

  return (
    <CustomModal
      title={transaction ? strings.editTransaction : strings.addTransaction}
      onClose={onClose}
      onSubmit={handleSubmit}
      primaryText={form.isSubmitting ? 'Saving...' : strings.save}
      secondaryText={strings.cancel}
      primaryDisabled={!form.canSubmit}
    >
      <MoneyEntryFields form={form} balanceLabel="Update stash balance for this entry">
        <InputField
          label={strings.date}
          type="date"
          value={spentAt}
          onChange={(e) => setSpentAt(e.target.value)}
          className="bg-white/5 text-white border-white/10"
          required
        />

        <InputField
          label={strings.description}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="What was this for?"
          className="bg-white/5 text-white border-white/10"
        />
      </MoneyEntryFields>
    </CustomModal>
  );
};
