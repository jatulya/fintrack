import React from 'react';
import { Tag, Wallet } from 'lucide-react';
import { formatCurrency } from '../../../common/utils/currency';
import type { TransactionDirection } from '../../../data/models/transactions/types/transactionTypes';

const HEADER_CLASS = 'p-4 text-xs font-bold uppercase tracking-wider text-slate-500';

export const HeaderCell: React.FC<{ children?: React.ReactNode; align?: 'left' | 'right' }> = ({
  children,
  align = 'left',
}) => <th className={`${HEADER_CLASS} ${align === 'right' ? 'text-right' : 'text-left'}`}>{children}</th>;

export const ActionsHeaderCell: React.FC = () => <th className="p-4 w-12" aria-label="Actions" />;

export const NotesCell: React.FC<{ notes: string }> = ({ notes }) => (
  <td className="p-4">
    <p className="text-sm font-semibold text-slate-800 m-0">{notes || 'No notes'}</p>
  </td>
);

export const CategoryCell: React.FC<{ label: string }> = ({ label }) => (
  <td className="p-4">
    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-accent-soft text-xs font-medium">
      <Tag size={12} /> {label}
    </span>
  </td>
);

export const AccountCell: React.FC<{ name: string }> = ({ name }) => (
  <td className="p-4">
    <span className="inline-flex items-center gap-1 text-sm text-slate-600">
      <Wallet size={14} /> {name}
    </span>
  </td>
);

export const AmountCell: React.FC<{ amount: number; direction: TransactionDirection }> = ({
  amount,
  direction,
}) => (
  <td className={`p-4 text-right font-bold ${direction === 'received' ? 'text-increase' : 'text-decrease'}`}>
    {direction === 'received' ? '+' : '-'}
    {formatCurrency(amount)}
  </td>
);

/** A single full-width table row used for loading, empty and error states. */
export const MessageRow: React.FC<{
  colSpan: number;
  className?: string;
  children: React.ReactNode;
}> = ({ colSpan, className = 'p-12 text-center text-slate-400', children }) => (
  <tr>
    <td colSpan={colSpan} className={className}>
      {children}
    </td>
  </tr>
);
