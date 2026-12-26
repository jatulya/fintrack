import React, { useEffect, useState } from 'react';
import { useApp } from '../../../data/api/AppContext';
import { dashboardApi } from '../../../data/api/dashboardApi';
import { unwrapApiResult } from '../../auth/types/authTypes';
import type { AssetAllocationItem, MonthlyInvestmentItem } from '../../../data/models/dashboard/types/dashboardTypes';
import { GlassCard } from '../../../common/components/GlassCard';
import { AssetAllocationCard } from './AssetAllocationCard';
import { MonthlyInvestmentsCard } from './MonthlyInvestmentsCard';
import { SavingsGoalsPanel } from './SavingsGoalsPanel';
import { SavingsKpiBar } from './SavingsKpiBar';

export const SavingsView: React.FC = () => {
  const { goals, goalMetrics, isLoading, transactionsRevision } = useApp();
  const [allocation, setAllocation] = useState<AssetAllocationItem[]>([]);
  const [monthlyInvestments, setMonthlyInvestments] = useState<MonthlyInvestmentItem[]>([]);
  const [investmentMonths, setInvestmentMonths] = useState<6 | 12>(6);
  const [allocationLoading, setAllocationLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setAllocationLoading(true);

    dashboardApi
      .getSummary(investmentMonths)
      .then((result) => {
        if (!cancelled) {
          const summary = unwrapApiResult(result).summary;
          setAllocation(summary.assetAllocation ?? []);
          setMonthlyInvestments(summary.monthlyInvestments ?? []);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAllocation([]);
          setMonthlyInvestments([]);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setAllocationLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [transactionsRevision, investmentMonths]);

  if (isLoading && goals.length === 0) {
    return (
      <div className="animate-fade-in">
        <GlassCard className="p-12 text-center text-body-muted">Loading piggy bank...</GlassCard>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <SavingsKpiBar metrics={goalMetrics} />

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-6 md:gap-8 items-start">
        <SavingsGoalsPanel goals={goals} />
        <div>
          <AssetAllocationCard items={allocation} isLoading={allocationLoading} />
          <MonthlyInvestmentsCard
            items={monthlyInvestments}
            months={investmentMonths}
            onMonthsChange={setInvestmentMonths}
            isLoading={allocationLoading}
          />
        </div>
      </div>
    </div>
  );
};
