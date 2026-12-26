import React, { useState } from 'react';
import { Repeat } from 'lucide-react';
import { strings } from '../../../common/texts/strings';
import { NormalPaymentsPanel } from './NormalPaymentsPanel';
import { RecurringPaymentsPanel } from './RecurringPaymentsPanel';
import { useTransactionList } from './useTransactionList';

type PaymentsTab = 'normal' | 'recurring';

export const TransactionsView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<PaymentsTab>('normal');
  // Kept here so filters and scroll state survive switching tabs.
  const { loadMoreRef, ...list } = useTransactionList(activeTab === 'normal');

  const tabs = (
    <div className="transactions-tabs" role="tablist" aria-label="Payment type">
      <button
        type="button"
        role="tab"
        aria-selected={activeTab === 'normal'}
        className={`transactions-tab ${activeTab === 'normal' ? 'transactions-tab-active' : ''}`}
        onClick={() => setActiveTab('normal')}
      >
        {strings.normalPaymentsTab}
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={activeTab === 'recurring'}
        className={`transactions-tab ${activeTab === 'recurring' ? 'transactions-tab-active' : ''}`}
        onClick={() => setActiveTab('recurring')}
      >
        <Repeat size={14} />
        {strings.recurringPaymentsTab}
      </button>
    </div>
  );

  return (
    <div className="animate-fade-in">
      {activeTab === 'normal' ? (
        <NormalPaymentsPanel tabs={tabs} list={list} loadMoreRef={loadMoreRef} />
      ) : (
        <RecurringPaymentsPanel tabs={tabs} />
      )}
    </div>
  );
};
