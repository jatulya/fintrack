import React, { useMemo, useState } from 'react';
import { PiggyBank } from 'lucide-react';
import { CustomModal } from '../../../common/components/CustomModal';
import { InputField } from '../../../common/components/InputField';
import { useApp } from '../../../data/api/AppContext';
import { strings } from '../../../common/texts/strings';
import { formatInr } from '../../../common/utils/currency';
import { RECURRING_FREQUENCY_LABELS } from '../../../data/models/recurring/types/recurringTypes';
import { RecurringPaymentFormModal } from '../../transactions/ui/RecurringPaymentFormModal';
import type { SavingsGoal } from '../../../data/models/goals/types/goalTypes';
import { LinkedItemsField, type LinkOption } from './LinkedItemsField';

interface GoalFormModalProps {
  onClose: () => void;
  goal?: SavingsGoal;
}

/** Ids already linked to another goal, so they can't be linked twice. */
function idsLinkedElsewhere(goals: SavingsGoal[], currentGoalId: string | undefined, key: 'recurringPayments' | 'transactions') {
  const ids = new Set<string>();
  for (const other of goals) {
    if (other.id === currentGoalId) continue;
    for (const item of other[key] ?? []) ids.add(item.id);
  }
  return ids;
}

const defaultTargetDate = () => {
  const date = new Date();
  date.setFullYear(date.getFullYear() + 1);
  return date.toISOString().slice(0, 10);
};

export const GoalFormModal: React.FC<GoalFormModalProps> = ({ onClose, goal }) => {
  const { recurringPayments, transactions, goals, createGoal, updateGoal } = useApp();

  const [name, setName] = useState(goal?.name ?? '');
  const [description, setDescription] = useState(goal?.description ?? '');
  const [targetDate, setTargetDate] = useState(
    goal?.targetDate ? goal.targetDate.slice(0, 10) : defaultTargetDate,
  );
  const [targetAmount, setTargetAmount] = useState(goal ? String(goal.targetAmount) : '');
  const [recurringIds, setRecurringIds] = useState(() => goal?.recurringPayments.map((p) => p.id) ?? []);
  const [transactionIds, setTransactionIds] = useState(() => goal?.transactions.map((t) => t.id) ?? []);
  const [showRecurringModal, setShowRecurringModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Every spend recurring payment / transaction that could be linked, as display options.
  // Items already on this goal are included even if the app list no longer has them.
  const recurringOptions = useMemo<LinkOption[]>(() => {
    const taken = idsLinkedElsewhere(goals, goal?.id, 'recurringPayments');
    const fromApp = recurringPayments
      .filter((p) => p.direction === 'spent' && !taken.has(p.id))
      .map((p) => {
        const label = p.notes.trim() || p.categoryLabel;
        return {
          id: p.id,
          label,
          optionLabel: `${label} · ${formatInr(p.amount)}`,
          detail: [formatInr(p.amount), RECURRING_FREQUENCY_LABELS[p.frequency], p.accountName, p.isActive ? '' : 'paused']
            .filter(Boolean)
            .join(' · '),
        };
      });
    const known = new Set(fromApp.map((o) => o.id));
    const fromGoal = (goal?.recurringPayments ?? [])
      .filter((p) => !known.has(p.id))
      .map((p) => ({
        id: p.id,
        label: p.notes,
        optionLabel: `${p.notes} · ${formatInr(p.amount)}`,
        detail: [formatInr(p.amount), RECURRING_FREQUENCY_LABELS[p.frequency], p.isActive ? '' : 'paused']
          .filter(Boolean)
          .join(' · '),
      }));
    return [...fromApp, ...fromGoal];
  }, [recurringPayments, goals, goal]);

  const transactionOptions = useMemo<LinkOption[]>(() => {
    const taken = idsLinkedElsewhere(goals, goal?.id, 'transactions');
    const toOption = (t: { id: string; notes: string; categoryLabel: string; amount: number; spentAt: string }) => {
      const label = t.notes.trim() || t.categoryLabel;
      return {
        id: t.id,
        label,
        optionLabel: `${label} · ${formatInr(t.amount)}`,
        detail: `${formatInr(t.amount)} · ${new Date(t.spentAt).toLocaleDateString()}`,
      };
    };
    const fromApp = transactions.filter((t) => t.direction === 'spent' && !taken.has(t.id)).map(toOption);
    const known = new Set(fromApp.map((o) => o.id));
    const fromGoal = (goal?.transactions ?? []).filter((t) => !known.has(t.id)).map(toOption);
    return [...fromApp, ...fromGoal];
  }, [transactions, goals, goal]);

  const split = (options: LinkOption[], selectedIds: string[]) => ({
    selected: selectedIds
      .map((id) => options.find((o) => o.id === id))
      .filter((o): o is LinkOption => Boolean(o)),
    available: options.filter((o) => !selectedIds.includes(o.id)),
  });
  const recurring = split(recurringOptions, recurringIds);
  const linkedTransactions = split(transactionOptions, transactionIds);

  const hasFundingSource = recurringIds.length > 0 || transactionIds.length > 0;
  const canSubmit =
    name.trim().length > 0 && Number(targetAmount) > 0 && Boolean(targetDate) && hasFundingSource;

  const handleSubmit = async () => {
    if (!canSubmit) return;

    setIsSubmitting(true);
    setError(null);
    try {
      const payload = {
        name: name.trim(),
        description: description.trim() || undefined,
        targetDate,
        targetAmount: Number(targetAmount),
        recurringPaymentIds: recurringIds,
        transactionIds,
      };
      if (goal) {
        await updateGoal(goal.id, payload);
      } else {
        await createGoal(payload);
      }
      onClose();
    } catch {
      setError(strings.savingsGoalError);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <CustomModal
        title={goal ? strings.savingsEditGoalModalTitle : strings.savingsAddGoalModalTitle}
        titleAddon={<PiggyBank size={22} className="text-accent shrink-0" />}
        onClose={onClose}
        primaryText={isSubmitting ? strings.savingsGoalSubmitting : strings.save}
        secondaryText={strings.cancel}
        onSubmit={handleSubmit}
        primaryDisabled={!canSubmit || isSubmitting || showRecurringModal}
      >
        {goal?.status === 'closed' && (
          <p className="text-sm text-white/80 m-0 -mt-1 mb-1">{strings.savingsGoalClosedHint}</p>
        )}

        <InputField
          id="goal-name"
          label={strings.savingsGoalNameLabel}
          placeholder={strings.savingsGoalNamePlaceholder}
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <InputField
          id="goal-description"
          label={strings.savingsGoalDescriptionLabel}
          placeholder={strings.savingsGoalDescriptionPlaceholder}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <InputField
          id="goal-date"
          label={strings.savingsGoalDateLabel}
          type="date"
          value={targetDate}
          onChange={(e) => setTargetDate(e.target.value)}
          required
        />
        <InputField
          id="goal-target"
          label={strings.savingsGoalTargetLabel}
          type="number"
          min={1}
          placeholder="100000"
          value={targetAmount}
          onChange={(e) => setTargetAmount(e.target.value)}
          required
        />

        <LinkedItemsField
          label={strings.savingsGoalRecurringLabel}
          selected={recurring.selected}
          available={recurring.available}
          selectPlaceholder={strings.savingsGoalRecurringSelect}
          emptyText={strings.savingsGoalRecurringEmpty}
          rowClassName="bg-accent/30"
          onAdd={(id) => setRecurringIds((prev) => [...prev, id])}
          onRemove={(id) => setRecurringIds((prev) => prev.filter((x) => x !== id))}
        >
          <button
            type="button"
            className="text-sm text-accent font-semibold bg-transparent border-none cursor-pointer p-0 self-start"
            onClick={() => setShowRecurringModal(true)}
          >
            + {strings.savingsGoalRecurringCta}
          </button>
        </LinkedItemsField>

        <LinkedItemsField
          label={strings.savingsGoalTransactionsLabel}
          selected={linkedTransactions.selected}
          available={linkedTransactions.available}
          selectPlaceholder={strings.savingsGoalTransactionSelect}
          emptyText={strings.savingsGoalTransactionsEmpty}
          onAdd={(id) => setTransactionIds((prev) => [...prev, id])}
          onRemove={(id) => setTransactionIds((prev) => prev.filter((x) => x !== id))}
        />

        {!hasFundingSource && (
          <p className="text-sm text-white/70 m-0">{strings.savingsGoalFundingHint}</p>
        )}

        {error && <p className="text-sm text-red-300 m-0">{error}</p>}
      </CustomModal>

      {showRecurringModal && (
        <RecurringPaymentFormModal onClose={() => setShowRecurringModal(false)} />
      )}
    </>
  );
};
