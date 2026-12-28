import React from 'react';
import { Minus, Plus } from 'lucide-react';
import { SelectField } from '../../../common/components/InputField';
import { strings } from '../../../common/texts/strings';
import { hasAmountOperator } from './amountExpression';
import type { MoneyEntryForm } from './useMoneyEntryForm';
import { formatCurrency } from '../../../common/utils/currency';

interface MoneyEntryFieldsProps {
  form: MoneyEntryForm;
  balanceLabel: string;
  /** Extra fields shown between the stash/theme selects and the balance checkbox. */
  children?: React.ReactNode;
}

const DIRECTION_BUTTON =
  'flex-1 flex-center gap-2 py-3 rounded-xl transition-all border-none cursor-pointer';

function setupMessage(noAccounts: boolean, noCategories: boolean): string {
  if (noAccounts && noCategories) return 'Create a stash and a theme first.';
  return noAccounts ? 'Create a stash first.' : 'Create a theme first.';
}

/** Direction toggle, amount, stash, theme and balance checkbox used by every money-entry form. */
export const MoneyEntryFields: React.FC<MoneyEntryFieldsProps> = ({
  form,
  balanceLabel,
  children,
}) => {
  const { direction, setDirection, amount, parsedAmount, noAccounts, noCategories } = form;
  const setupMissing = noAccounts || noCategories;

  return (
    <>
      {form.error && <p className="modal-error text-sm m-0">{form.error}</p>}

      {setupMissing && (
        <p className="modal-body text-sm m-0">{setupMessage(noAccounts, noCategories)}</p>
      )}

      <div className="flex gap-2 p-1 clay bg-white/10 rounded-2xl">
        <button
          type="button"
          onClick={() => setDirection('spent')}
          className={`${DIRECTION_BUTTON} ${direction === 'spent' ? 'bg-error text-white shadow-lg' : 'modal-label hover:bg-white/5'}`}
        >
          <Minus size={18} /> {strings.expense}
        </button>
        <button
          type="button"
          onClick={() => setDirection('received')}
          className={`${DIRECTION_BUTTON} ${direction === 'received' ? 'bg-accent text-white shadow-lg' : 'modal-label hover:bg-white/5'}`}
        >
          <Plus size={18} /> {strings.income}
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2">
          <label className="text-xs font-bold uppercase tracking-widest modal-label mb-2 block">
            {strings.amount}
          </label>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-2xl font-bold text-accent">
              ₹
            </span>
            <input
              type="text"
              inputMode="decimal"
              value={amount}
              onChange={(e) => form.setAmount(e.target.value)}
              placeholder="0.00"
              className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 pl-10 text-3xl font-bold text-white outline-none focus:border-accent transition-all"
              required
              disabled={setupMissing}
            />
          </div>
          <p className="text-xs modal-body m-0 mt-2">
            {hasAmountOperator(amount)
              ? parsedAmount !== null
                ? `= ${formatCurrency(parsedAmount)}`
                : 'Use numbers with + or - only'
              : 'Tip: add or subtract, e.g. 250+120-30'}
          </p>
        </div>

        <SelectField
          label={strings.navStashes}
          labelClassName="modal-label"
          value={form.accountId}
          onChange={(e) => form.setAccountId(e.target.value)}
          options={form.accounts.map((a) => ({ value: a.id, label: a.name }))}
          className="bg-white text-slate-800 border-white/10"
        />

        <SelectField
          label={strings.category}
          labelClassName="modal-label"
          value={form.categoryId}
          onChange={(e) => form.setCategoryId(e.target.value)}
          options={form.categories.map((c) => ({ value: c.id, label: c.label }))}
          className="bg-white text-slate-800 border-white/10"
        />

        {children}

        <label className="col-span-2 flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={form.affectsBalance}
            onChange={(e) => form.setAffectsBalance(e.target.checked)}
            className="w-5 h-5 rounded accent-accent"
          />
          <span className="text-sm modal-body">{balanceLabel}</span>
        </label>
      </div>
    </>
  );
};
