import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus } from 'lucide-react';
import type { SavingsGoal } from '../../../data/models/goals/types/goalTypes';
import { strings } from '../../../common/texts/strings';
import { ConfirmModal } from '../../../common/components/ConfirmModal';
import { useApp } from '../../../data/api/AppContext';
import { AddGoalModal } from './AddGoalModal';
import { GoalFormModal } from './GoalFormModal';
import { GoalProgressCard } from './GoalProgressCard';

interface SavingsGoalsPanelProps {
  goals: SavingsGoal[];
}

export const SavingsGoalsPanel: React.FC<SavingsGoalsPanelProps> = ({ goals }) => {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const { updateGoal } = useApp();
  const [searchParams] = useSearchParams();
  const highlightedGoalId = searchParams.get('goal');

  useEffect(() => {
    if (!highlightedGoalId) return;
    document.getElementById(`goal-${highlightedGoalId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [highlightedGoalId, goals]);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);

  const [pendingToggle, setPendingToggle] = useState<SavingsGoal | null>(null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'active' | 'closed'>('all');

  const visibleGoals = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return goals.filter((goal) => {
      const status = goal.status ?? 'active';
      if (filter !== 'all' && status !== filter) return false;
      if (!needle) return true;
      return (
        goal.name.toLowerCase().includes(needle) ||
        goal.description.toLowerCase().includes(needle)
      );
    });
  }, [goals, query, filter]);

  const filterOptions = [
    { id: 'all', label: strings.savingsGoalFilterAll },
    { id: 'active', label: strings.savingsGoalFilterActive },
    { id: 'closed', label: strings.savingsGoalFilterClosed },
  ] as const;

  return (
    <>
      <div className="savings-panel">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <h3 className="font-semibold text-lg m-0">{strings.savingsGoalsTitle}</h3>
          <button
            type="button"
            className="clay-btn flex items-center gap-2"
            onClick={() => setIsCreateOpen(true)}
          >
            <Plus size={20} />
            {strings.savingsAddGoal}
          </button>
        </div>

        {goals.length > 0 && (
          <div className="flex flex-wrap items-center gap-3 mb-5">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={strings.savingsGoalSearchPlaceholder}
              aria-label={strings.savingsGoalSearchPlaceholder}
              className="clay p-2 px-4 border-none outline-none text-sm flex-1 min-w-[10rem]"
            />
            <div className="flex gap-1" role="group" aria-label={strings.savingsGoalStatus}>
              {filterOptions.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={filter === option.id}
                  onClick={() => setFilter(option.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border-none cursor-pointer transition-colors ${
                    filter === option.id ? 'bg-accent text-white' : 'bg-white/60 text-body-muted'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {goals.length === 0 ? (
          <p className="text-body-muted m-0">{strings.savingsGoalsEmpty}</p>
        ) : visibleGoals.length === 0 ? (
          <p className="text-body-muted m-0">{strings.savingsGoalsEmptyFilter}</p>
        ) : (
          <div className="savings-goals-list space-y-4">
            {visibleGoals.map((goal) => (
              <GoalProgressCard
                key={goal.id}
                goal={goal}
                highlighted={goal.id === highlightedGoalId}
                onEdit={() => setEditingGoal(goal)}
                onToggleClosed={() => setPendingToggle(goal)}
              />
            ))}
          </div>
        )}
      </div>

      {pendingToggle && (
        <ConfirmModal
          title={
            (pendingToggle.status ?? 'active') === 'closed'
              ? strings.savingsReopenGoal
              : strings.savingsCloseGoal
          }
          message={
            (pendingToggle.status ?? 'active') === 'closed'
              ? strings.savingsReopenGoalConfirm
              : strings.savingsCloseGoalConfirm
          }
          confirmText={
            (pendingToggle.status ?? 'active') === 'closed'
              ? strings.savingsReopenGoal
              : strings.savingsCloseGoal
          }
          onConfirm={async () => {
            const closing = (pendingToggle.status ?? 'active') !== 'closed';
            try {
              await updateGoal(pendingToggle.id, { status: closing ? 'closed' : 'active' });
            } catch {
              throw new Error(strings.savingsGoalError);
            }
          }}
          onClose={() => setPendingToggle(null)}
        />
      )}
      {isCreateOpen && <AddGoalModal onClose={() => setIsCreateOpen(false)} />}
      {editingGoal && (
        <GoalFormModal
          goal={editingGoal}
          onClose={() => setEditingGoal(null)}
        />
      )}
    </>
  );
};
