import React, { useState } from 'react';
import { CustomModal } from '../../../common/components/CustomModal';
import { InputField, SelectField } from '../../../common/components/InputField';
import { useApp } from '../../../data/api/AppContext';
import {
  RECURRING_FREQUENCY_LABELS,
  type RecurringPayment,
  type RecurringPaymentFrequency,
} from '../../../data/models/recurring/types/recurringTypes';
import { strings } from '../../../common/texts/strings';
import { MoneyEntryFields } from './MoneyEntryFields';
import { useMoneyEntryForm } from './useMoneyEntryForm';

interface RecurringPaymentFormModalProps {
  /** When set, the modal edits this payment; otherwise it creates a new one. */
  payment?: RecurringPayment;
  onClose: () => void;
}

const today = () => new Date().toISOString().split('T')[0];

export const RecurringPaymentFormModal: React.FC<RecurringPaymentFormModalProps> = ({
  payment,
  onClose,
}) => {
  const { createRecurringPayment, updateRecurringPayment } = useApp();
  const form = useMoneyEntryForm(payment);
  const [frequency, setFrequency] = useState<RecurringPaymentFrequency>(
    payment?.frequency ?? 'monthly',
  );
  const [startDate, setStartDate] = useState(today());
  const [notes, setNotes] = useState(payment?.notes ?? '');

  const handleSubmit = () => {
    const input = {
      accountId: form.accountId,
      categoryId: form.categoryId,
      amount: form.parsedAmount ?? 0,
      notes,
      direction: form.direction,
      frequency,
      affectsBalance: form.affectsBalance,
    };

    return payment
      ? form.submit(
          () => updateRecurringPayment(payment.id, input),
          onClose,
          'Failed to update recurring payment',
        )
      : form.submit(
          () => createRecurringPayment({ ...input, startDate }),
          onClose,
          'Failed to create recurring payment',
        );
  };

  return (
    <CustomModal
      title={payment ? strings.editRecurringPayment : strings.addRecurringPayment}
      onClose={onClose}
      onSubmit={handleSubmit}
      primaryText={form.isSubmitting ? 'Saving...' : strings.save}
      secondaryText={strings.cancel}
      primaryDisabled={!form.canSubmit}
    >
      {payment && (
        <p className="modal-body text-sm m-0">
          Changes apply only to future entries. Past transactions stay as they are.
        </p>
      )}

      <MoneyEntryFields form={form} balanceLabel="Update stash balance when entry is posted">
        <SelectField
          label={strings.frequency}
          labelClassName="modal-label"
          value={frequency}
          onChange={(e) => setFrequency(e.target.value as RecurringPaymentFrequency)}
          options={Object.entries(RECURRING_FREQUENCY_LABELS).map(([value, label]) => ({
            value,
            label,
          }))}
          className="bg-white text-slate-800 border-white/10"
        />

        {payment ? (
          <InputField
            label={strings.nextRun}
            type="date"
            value={payment.nextRunAt.slice(0, 10)}
            className="bg-white/5 text-white border-white/10 opacity-70"
            disabled
          />
        ) : (
          <InputField
            label={strings.startDate}
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="bg-white/5 text-white border-white/10"
            required
          />
        )}

        <div className="col-span-2">
          <InputField
            label={strings.description}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="What is this recurring payment for?"
            className="bg-white/5 text-white border-white/10"
          />
        </div>
      </MoneyEntryFields>
    </CustomModal>
  );
};
