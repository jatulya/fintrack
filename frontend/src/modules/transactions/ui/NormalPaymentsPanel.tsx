import React, { useState } from 'react';
import {
  ArrowUpDown,
  Calendar,
  Download,
  Loader2,
  Pencil,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { ActionMenu } from '../../../common/components/ActionMenu';
import { GlassCard } from '../../../common/components/GlassCard';
import { SelectField } from '../../../common/components/InputField';
import { useConfirmDialog } from '../../../common/hooks/useConfirmDialog';
import { strings } from '../../../common/texts/strings';
import { useApp } from '../../../data/api/AppContext';
import type { Transaction } from '../../../data/models/transactions/types/transactionTypes';
import { ImportTransactionsModal } from './ImportTransactionsModal';
import {
  AccountCell,
  ActionsHeaderCell,
  AmountCell,
  CategoryCell,
  HeaderCell,
  MessageRow,
  NotesCell,
} from './PaymentTableParts';
import { TransactionFormModal } from './TransactionFormModal';
import type { TransactionList } from './useTransactionList';

interface NormalPaymentsPanelProps {
  tabs: React.ReactNode;
  list: TransactionList;
  loadMoreRef: React.RefObject<HTMLTableRowElement | null>;
}

const COLUMN_COUNT = 6;

export const NormalPaymentsPanel: React.FC<NormalPaymentsPanelProps> = ({ tabs, list, loadMoreRef }) => {
  const { accounts, categories, deleteTransaction } = useApp();
  const { confirm, dialog } = useConfirmDialog();
  const [showImportModal, setShowImportModal] = useState(false);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const { filters } = list;

  const handleDelete = (id: string) =>
    confirm({
      title: 'Delete transaction',
      message: 'Are you sure you want to delete this transaction? This cannot be undone.',
      confirmText: 'Delete',
      onConfirm: async () => {
        await deleteTransaction(id);
        list.removeFromList(id);
      },
    });

  const showEmptyState = !list.isLoading && list.transactions.length === 0 && !list.error;
  const showEndOfList = !list.isLoading && !list.hasMore && list.transactions.length > 0;

  return (
    <>
      <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
        {tabs}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="glass-btn glass-btn-sm flex items-center gap-2"
            onClick={() => setShowImportModal(true)}
          >
            <Upload size={20} className="text-accent" />
            <span>Import Excel</span>
          </button>
          <button type="button" className="glass-btn glass-btn-sm flex items-center gap-2">
            <Download size={20} className="text-accent" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      <GlassCard className="mb-8">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input
              type="text"
              placeholder={strings.search}
              value={filters.searchTerm}
              onChange={(e) => filters.setSearchTerm(e.target.value)}
              className="w-full clay p-3 pl-10 outline-none focus:ring-2 focus:ring-accent transition-all"
            />
          </div>

          <SelectField
            value={filters.directionFilter}
            onChange={(e) => filters.setDirectionFilter(e.target.value)}
            options={[
              { value: 'All', label: 'All Types' },
              { value: 'received', label: 'Received' },
              { value: 'spent', label: 'Spent' },
            ]}
          />

          <SelectField
            value={filters.accountFilter}
            onChange={(e) => filters.setAccountFilter(e.target.value)}
            options={[
              { value: 'All', label: `All ${strings.navStashes}` },
              ...accounts.map((a) => ({ value: a.id, label: a.name })),
            ]}
          />

          <SelectField
            value={filters.categoryFilter}
            onChange={(e) => filters.setCategoryFilter(e.target.value)}
            options={[
              { value: 'All', label: strings.allCategories },
              ...categories.map((c) => ({ value: c.id, label: c.label })),
            ]}
          />

          <div className="flex gap-2">
            <button
              type="button"
              className="glass-btn glass-btn-sm flex-1 flex items-center justify-center gap-2"
              onClick={() => filters.toggleSort('spentAt')}
            >
              <Calendar size={18} className="text-accent" />
              <span className="text-xs font-bold uppercase">Date</span>
              <ArrowUpDown size={14} className="text-slate-400" />
            </button>
            <button
              type="button"
              className="glass-btn glass-btn-sm flex-1 flex items-center justify-center gap-2"
              onClick={() => filters.toggleSort('amount')}
            >
              <span className="text-xs font-bold uppercase">Amount</span>
              <ArrowUpDown size={14} className="text-slate-400" />
            </button>
          </div>
        </div>
      </GlassCard>

      <GlassCard className="p-0 overflow-hidden">
        <div className="overflow-x-auto overflow-y-visible">
          <table className="w-full border-collapse">
            <thead className="bg-slate-50/50">
              <tr>
                <HeaderCell>Date</HeaderCell>
                <HeaderCell>Notes</HeaderCell>
                <HeaderCell>Category</HeaderCell>
                <HeaderCell>Account</HeaderCell>
                <HeaderCell align="right">Amount</HeaderCell>
                <ActionsHeaderCell />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {list.isLoading ? (
                <MessageRow colSpan={COLUMN_COUNT}>
                  <div className="flex flex-col items-center gap-3">
                    <Loader2 size={24} className="animate-spin text-accent" />
                    <span>Loading transactions...</span>
                  </div>
                </MessageRow>
              ) : (
                <>
                  {list.transactions.map((t) => (
                    <tr key={t.id} className="transaction-row">
                      <td className="p-4 text-sm text-slate-600">
                        {new Date(t.spentAt).toLocaleDateString()}
                      </td>
                      <NotesCell notes={t.notes} />
                      <CategoryCell label={t.categoryLabel} />
                      <AccountCell name={accounts.find((a) => a.id === t.accountId)?.name || 'Unknown'} />
                      <AmountCell amount={t.amount} direction={t.direction} />
                      <td className="p-4 text-center">
                        <ActionMenu
                          ariaLabel={`Options for ${t.notes || 'transaction'}`}
                          items={[
                            {
                              id: 'edit',
                              label: strings.editTransaction,
                              icon: Pencil,
                              onClick: () => setEditing(t),
                            },
                            {
                              id: 'delete',
                              label: strings.delete,
                              icon: Trash2,
                              danger: true,
                              onClick: () => handleDelete(t.id),
                            },
                          ]}
                        />
                      </td>
                    </tr>
                  ))}

                  {list.error && (
                    <MessageRow colSpan={COLUMN_COUNT} className="p-8 text-center">
                      <p className="text-decrease mb-3 m-0">{list.error}</p>
                      <button
                        type="button"
                        onClick={() => void list.retry()}
                        className="text-sm font-medium text-accent hover:opacity-80 bg-transparent border-none cursor-pointer"
                      >
                        Try again
                      </button>
                    </MessageRow>
                  )}

                  {showEmptyState && (
                    <MessageRow colSpan={COLUMN_COUNT}>
                      No transactions found matching your filters.
                    </MessageRow>
                  )}

                  {list.isLoadingMore && (
                    <MessageRow colSpan={COLUMN_COUNT} className="p-6 text-center text-slate-400">
                      <div className="flex items-center justify-center gap-2">
                        <Loader2 size={18} className="animate-spin text-accent" />
                        <span>Loading more transactions...</span>
                      </div>
                    </MessageRow>
                  )}

                  {showEndOfList && (
                    <MessageRow
                      colSpan={COLUMN_COUNT}
                      className="p-6 text-center text-slate-400 text-sm"
                    >
                      You&apos;ve reached the end of the list.
                    </MessageRow>
                  )}

                  {list.hasMore && !list.isLoading && !list.isLoadingMore && (
                    <tr ref={loadMoreRef} aria-hidden="true">
                      <td colSpan={COLUMN_COUNT} className="p-2" />
                    </tr>
                  )}
                </>
              )}
            </tbody>
          </table>
        </div>
      </GlassCard>

      {dialog}

      {showImportModal && (
        <ImportTransactionsModal
          onClose={() => setShowImportModal(false)}
          onImportComplete={() => void list.reload()}
        />
      )}

      {editing && (
        <TransactionFormModal
          transaction={editing}
          onClose={() => setEditing(null)}
          onUpdated={list.replaceInList}
        />
      )}
    </>
  );
};
