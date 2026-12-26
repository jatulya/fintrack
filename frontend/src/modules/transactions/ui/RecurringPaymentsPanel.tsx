import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, Pause, Pencil, Play, Plus, Repeat, Target, Trash2 } from 'lucide-react';
import { ActionMenu } from '../../../common/components/ActionMenu';
import { GlassCard } from '../../../common/components/GlassCard';
import { useConfirmDialog } from '../../../common/hooks/useConfirmDialog';
import { paths } from '../../../common/routes/paths';
import { strings } from '../../../common/texts/strings';
import { useApp } from '../../../data/api/AppContext';
import { recurringPaymentsApi } from '../../../data/api/recurringPaymentsApi';
import {
  RECURRING_FREQUENCY_LABELS,
  type ProcessRecurringPaymentsResult,
  type RecurringPayment,
} from '../../../data/models/recurring/types/recurringTypes';
import { unwrapApiResult } from '../../auth/types/authTypes';
import {
  AccountCell,
  ActionsHeaderCell,
  AmountCell,
  CategoryCell,
  HeaderCell,
  MessageRow,
  NotesCell,
} from './PaymentTableParts';
import { ProcessDueResultModal } from './ProcessDueResultModal';
import { RecurringPaymentFormModal } from './RecurringPaymentFormModal';

type ProcessResult = Pick<ProcessRecurringPaymentsResult, 'processedCount' | 'createdCount' | 'items'>;

interface RecurringPaymentsPanelProps {
  tabs: React.ReactNode;
}

const COLUMN_COUNT = 8;

function failedRunResult(err: unknown): ProcessResult {
  return {
    processedCount: 0,
    createdCount: 0,
    items: [
      {
        recurringPaymentId: 'error',
        notes: '',
        amount: 0,
        direction: 'spent',
        accountName: '',
        categoryLabel: 'Run failed',
        createdCount: 0,
        skippedCount: 0,
        status: 'failed',
        reason: err instanceof Error ? err.message : 'Failed to process due payments',
      },
    ],
  };
}

export const RecurringPaymentsPanel: React.FC<RecurringPaymentsPanelProps> = ({ tabs }) => {
  const navigate = useNavigate();
  const {
    recurringPayments,
    goals,
    processDueRecurringPayments,
    updateRecurringPayment,
    deleteRecurringPayment,
  } = useApp();
  const { confirm, dialog } = useConfirmDialog();

  const [showAddModal, setShowAddModal] = useState(false);
  const [editing, setEditing] = useState<RecurringPayment | null>(null);
  const [isProcessingDue, setIsProcessingDue] = useState(false);
  const [dueCount, setDueCount] = useState(0);
  const [processResult, setProcessResult] = useState<ProcessResult | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const goalByRecurringId = useMemo(() => {
    const map = new Map<string, { id: string; name: string }>();
    for (const goal of goals) {
      for (const linked of goal.recurringPayments) map.set(linked.id, goal);
    }
    return map;
  }, [goals]);

  const fetchDueCount = useCallback(async () => {
    try {
      setDueCount(unwrapApiResult(await recurringPaymentsApi.dueCount()).dueCount);
    } catch {
      setDueCount(0);
    }
  }, []);

  useEffect(() => {
    void fetchDueCount();
  }, [recurringPayments, fetchDueCount]);

  const handleToggle = (payment: RecurringPayment) => {
    const nextActive = !payment.isActive;
    const verb = nextActive ? 'Resume' : 'Pause';
    confirm({
      title: `${verb} recurring payment`,
      message: `Are you sure you want to ${verb.toLowerCase()} this recurring payment?`,
      confirmText: verb,
      onConfirm: async () => {
        setTogglingId(payment.id);
        try {
          await updateRecurringPayment(payment.id, { isActive: nextActive });
        } finally {
          setTogglingId(null);
        }
      },
    });
  };

  const handleDelete = (payment: RecurringPayment) => {
    const goal = goalByRecurringId.get(payment.id);
    confirm({
      title: 'Delete recurring payment',
      message: `Past transactions will stay; nothing new will be added going forward.${
        goal ? ` The goal "${goal.name}" will stop counting it.` : ''
      }`,
      confirmText: 'Delete',
      onConfirm: () => deleteRecurringPayment(payment.id),
    });
  };

  const handleProcessDue = async () => {
    setIsProcessingDue(true);
    try {
      setProcessResult(await processDueRecurringPayments());
      await fetchDueCount();
    } catch (err) {
      setProcessResult(failedRunResult(err));
    } finally {
      setIsProcessingDue(false);
    }
  };

  return (
    <>
      <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
        {tabs}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="glass-btn glass-btn-sm relative flex items-center gap-2"
            onClick={() => void handleProcessDue()}
            disabled={isProcessingDue}
          >
            {isProcessingDue ? (
              <Loader2 size={18} className="animate-spin text-accent" />
            ) : (
              <Play size={18} className="text-accent" />
            )}
            <span>{strings.processDueRecurring}</span>
            {dueCount > 0 && (
              <span
                className="absolute -top-1.5 -right-1.5 min-w-[1.25rem] h-5 px-1.5 rounded-full bg-accent text-white text-[10px] font-bold leading-5 text-center"
                aria-label={`${dueCount} due`}
              >
                {dueCount}
              </span>
            )}
          </button>
          <button
            type="button"
            className="clay-btn flex items-center gap-2"
            onClick={() => setShowAddModal(true)}
          >
            <Plus size={20} />
            <span>{strings.addRecurringPayment}</span>
          </button>
        </div>
      </div>

      <GlassCard className="p-0 overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center gap-2">
          <Repeat size={18} className="text-accent" />
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-600 m-0">
            {strings.recurringTransactions}
          </h3>
        </div>
        <div className="overflow-x-auto overflow-y-visible">
          <table className="w-full border-collapse">
            <thead className="bg-slate-50/50">
              <tr>
                <HeaderCell>{strings.nextRun}</HeaderCell>
                <HeaderCell>Notes</HeaderCell>
                <HeaderCell>Category</HeaderCell>
                <HeaderCell>Account</HeaderCell>
                <HeaderCell>{strings.frequency}</HeaderCell>
                <HeaderCell>Status</HeaderCell>
                <HeaderCell align="right">Amount</HeaderCell>
                <ActionsHeaderCell />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recurringPayments.length === 0 ? (
                <MessageRow colSpan={COLUMN_COUNT}>
                  No recurring payments yet. Add one to schedule automatic entries.
                </MessageRow>
              ) : (
                recurringPayments.map((payment) => {
                  const goal = goalByRecurringId.get(payment.id);
                  return (
                    <tr
                      key={payment.id}
                      className={`transaction-row ${payment.isActive ? '' : 'opacity-60'}`}
                    >
                      <td className="p-4 text-sm text-slate-600">
                        {new Date(payment.nextRunAt).toLocaleDateString()}
                      </td>
                      <NotesCell notes={payment.notes} />
                      <CategoryCell label={payment.categoryLabel} />
                      <AccountCell name={payment.accountName} />
                      <td className="p-4 text-sm text-slate-600">
                        {RECURRING_FREQUENCY_LABELS[payment.frequency]}
                      </td>
                      <td className="p-4">
                        <span
                          className={`inline-flex px-2 py-1 rounded-lg text-xs font-medium ${payment.isActive ? 'bg-accent-soft' : 'bg-slate-100 text-slate-500'}`}
                        >
                          {payment.isActive ? strings.active : strings.paused}
                        </span>
                      </td>
                      <AmountCell amount={payment.amount} direction={payment.direction} />
                      <td className="p-4 text-center">
                        <ActionMenu
                          ariaLabel={`Options for ${payment.notes || 'recurring payment'}`}
                          items={[
                            {
                              id: 'edit',
                              label: strings.editRecurringPayment,
                              icon: Pencil,
                              onClick: () => setEditing(payment),
                            },
                            {
                              id: 'show-goal',
                              label: strings.recurringShowGoal,
                              icon: Target,
                              disabled: !goal,
                              onClick: () => navigate(`${paths.savings}?goal=${goal?.id}`),
                            },
                            {
                              id: 'toggle',
                              label: payment.isActive
                                ? strings.pauseRecurringPayment
                                : strings.resumeRecurringPayment,
                              icon: payment.isActive ? Pause : Play,
                              disabled: togglingId === payment.id,
                              onClick: () => handleToggle(payment),
                            },
                            {
                              id: 'delete',
                              label: strings.deleteRecurringPayment,
                              icon: Trash2,
                              danger: true,
                              onClick: () => handleDelete(payment),
                            },
                          ]}
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </GlassCard>

      {dialog}

      {showAddModal && <RecurringPaymentFormModal onClose={() => setShowAddModal(false)} />}

      {editing && (
        <RecurringPaymentFormModal payment={editing} onClose={() => setEditing(null)} />
      )}

      {processResult && (
        <ProcessDueResultModal result={processResult} onClose={() => setProcessResult(null)} />
      )}
    </>
  );
};
