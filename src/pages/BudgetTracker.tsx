import React, { useState } from 'react';
import { Wallet } from 'lucide-react';
import { api } from '../services/api';
import { AppPage, Expense, Trip } from '../types';
import { formatMoney } from '../utils/formatters';
import { BudgetCharts } from '../components/budget/BudgetCharts';
import { ExpenseForm } from '../components/budget/ExpenseForm';
import { ExpenseTable } from '../components/budget/ExpenseTable';

interface BudgetTrackerProps {
  trip: Trip | undefined;
  expenses: Expense[];
  onExpenseCreated: (expense: Expense) => void;
  onExpenseUpdated: (expense: Expense) => void;
  onExpenseDeleted: (id: string) => void;
  onNavigate: (page: AppPage) => void;
  onToast: (type: 'success' | 'warning' | 'error', title: string, description?: string) => void;
}

export const BudgetTracker: React.FC<BudgetTrackerProps> = ({
  trip,
  expenses,
  onExpenseCreated,
  onExpenseUpdated,
  onExpenseDeleted,
  onNavigate,
  onToast,
}) => {
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);

  if (!trip) {
    return (
      <div className="rounded-[20px] border border-dashed border-slate-300 dark:border-white/15 p-12 text-center">
        <Wallet className="w-8 h-8 text-slate-400 mx-auto mb-3" />
        <p className="text-sm font-semibold text-slate-900 dark:text-white">
          Select or create a trip to track expenses
        </p>
        <button
          type="button"
          onClick={() => onNavigate('create-trip')}
          className="mt-4 rounded-xl bg-teal-500 text-slate-950 font-semibold text-xs px-4 py-2"
        >
          Create Trip
        </button>
      </div>
    );
  }

  const tripExpenses = expenses.filter((e) => e.tripId === trip.id);
  const plannedTotal = trip.days.reduce(
    (sum, d) => sum + d.activities.reduce((s, a) => s + a.estimatedCost, 0),
    0
  );
  const actualTotal = tripExpenses.reduce((sum, e) => sum + e.convertedAmount, 0);
  const remaining = trip.totalBudget - actualTotal;
  const pct =
    trip.totalBudget > 0 ? Math.min(100, Math.round((actualTotal / trip.totalBudget) * 100)) : 0;

  // Progress ring SVG math
  const radius = 28;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (pct / 100) * circumference;

  const handleSubmitExpense = async (payload: Omit<Expense, 'id'>, editId?: string) => {
    try {
      if (editId) {
        const updated = await api.updateExpense(editId, payload);
        onExpenseUpdated(updated);
        setEditingExpense(null);
        onToast('success', 'Expense updated', `${updated.description} saved.`);
      } else {
        const created = await api.createExpense(payload);
        onExpenseCreated(created);
        onToast(
          'success',
          'Expense logged',
          `${formatMoney(created.convertedAmount, created.baseCurrency)} added to ${trip.destination}.`
        );
      }
    } catch {
      onToast('error', 'Save failed', 'Could not save expense.');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.deleteExpense(id);
      onExpenseDeleted(id);
      onToast('success', 'Expense deleted', 'Budget totals recalculated.');
    } catch {
      onToast('error', 'Delete failed', 'Could not remove expense.');
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Budget &amp; Expense Tracker · {trip.destination}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Compare planned itinerary estimates with actual multi-currency expenditure.
        </p>
      </div>

      {/* A. Budget Overview + Animated Ring */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-[18px] border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#111927] p-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Total trip budget</p>
            <p className="font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums mt-1">
              {formatMoney(trip.totalBudget, trip.currency)}
            </p>
            <p className="text-xs text-slate-400 mt-0.5">{pct}% spent</p>
          </div>
          <svg className="w-16 h-16 -rotate-90 shrink-0" viewBox="0 0 68 68">
            <circle
              cx="34"
              cy="34"
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeWidth="6"
              className="text-slate-100 dark:text-white/[0.08]"
            />
            <circle
              cx="34"
              cy="34"
              r={radius}
              fill="none"
              stroke={pct >= 85 ? '#F97066' : '#14B8A6'}
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              style={{ transition: 'stroke-dashoffset 450ms cubic-bezier(0.16, 1, 0.3, 1)' }}
            />
          </svg>
        </div>

        <div className="rounded-[18px] border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#111927] p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Planned expenditure</p>
          <p className="font-mono text-2xl font-semibold text-teal-500 tabular-nums mt-1">
            {formatMoney(plannedTotal, trip.currency)}
          </p>
          <p className="text-xs text-slate-400 mt-0.5">From {trip.days.length}-day schedule</p>
        </div>

        <div className="rounded-[18px] border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#111927] p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Actual expenditure</p>
          <p className="font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums mt-1">
            {formatMoney(actualTotal, trip.currency)}
          </p>
          <p className="text-xs text-slate-400 mt-0.5">{tripExpenses.length} logged receipts</p>
        </div>

        <div className="rounded-[18px] border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#111927] p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Remaining budget</p>
          <p
            className={`font-mono text-2xl font-semibold tabular-nums mt-1 ${
              remaining < 0 ? 'text-[#F97066]' : 'text-teal-500'
            }`}
          >
            {formatMoney(remaining, trip.currency)}
          </p>
          <p className="text-xs text-slate-400 mt-0.5">
            {remaining < 0 ? 'Over budget cap' : 'Available runway'}
          </p>
        </div>
      </section>

      {/* B & C. Charts */}
      <BudgetCharts trip={trip} expenses={expenses} />

      {/* D & E. Expense Form with Currency Conversion */}
      <ExpenseForm
        tripId={trip.id}
        baseCurrency={trip.currency}
        defaultDate={trip.startDate}
        editingExpense={editingExpense}
        onCancelEdit={() => setEditingExpense(null)}
        onSubmitExpense={handleSubmitExpense}
      />

      {/* F. Expense History */}
      <ExpenseTable
        expenses={tripExpenses}
        onEdit={(exp) => setEditingExpense(exp)}
        onDelete={handleDelete}
      />
    </div>
  );
};
