import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CurrencyCode, Expense, Trip } from '../../types';
import { formatMoney } from '../../utils/formatters';

interface BudgetChartsProps {
  trip: Trip;
  expenses: Expense[];
}

const CATEGORY_COLORS: Record<string, string> = {
  Food: '#14B8A6',
  Transport: '#38BDF8',
  Activities: '#F59E0B',
  Shopping: '#F97066',
  Accommodation: '#818CF8',
  Miscellaneous: '#94A3B8',
};

export const BudgetCharts: React.FC<BudgetChartsProps> = ({ trip, expenses }) => {
  const tripExpenses = expenses.filter((e) => e.tripId === trip.id);

  // Daily Planned vs Actual
  const dailyData = trip.days.map((day) => {
    const planned = day.activities.reduce((sum, a) => sum + a.estimatedCost, 0);
    const actual = tripExpenses
      .filter((e) => e.date === day.date)
      .reduce((sum, e) => sum + e.convertedAmount, 0);
    return {
      name: `Day ${day.dayNumber}`,
      Planned: planned,
      Actual: actual,
    };
  });

  // Unmatched-date actual expenses check: fold into summary note if any
  const categories = ['Food', 'Transport', 'Activities', 'Shopping', 'Accommodation', 'Miscellaneous'];
  const categoryData = categories
    .map((cat) => ({
      name: cat,
      value: tripExpenses
        .filter((e) => e.category === cat)
        .reduce((sum, e) => sum + e.convertedAmount, 0),
    }))
    .filter((d) => d.value > 0);

  return (
    <div className="grid lg:grid-cols-12 gap-6">
      {/* Planned vs Actual Bar Chart */}
      <section className="lg:col-span-7 rounded-[18px] border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#111927] p-5">
        <div className="mb-4">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Planned vs actual daily spend
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Calculated directly from itinerary estimates and logged expenses ({trip.currency}).
          </p>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={dailyData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fill: '#94A3B8', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: '#94A3B8', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                width={52}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0C1320',
                  border: '1px solid rgba(255,255,255,0.12)',
                  borderRadius: '12px',
                  fontSize: '12px',
                  color: '#F1F5F9',
                }}
                formatter={(val: unknown) => formatMoney(Number(val) || 0, trip.currency as CurrencyCode)}
              />
              <Bar dataKey="Planned" fill="#14B8A6" radius={[6, 6, 0, 0]} />
              <Bar dataKey="Actual" fill="#F97066" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Category Breakdown Pie Chart */}
      <section className="lg:col-span-5 rounded-[18px] border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#111927] p-5 flex flex-col">
        <div className="mb-3">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Category breakdown
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Actual expenditure distribution
          </p>
        </div>

        {categoryData.length === 0 ? (
          <div className="flex-1 flex items-center justify-center text-xs text-slate-400 py-12">
            Log an expense to populate category analytics.
          </div>
        ) : (
          <div className="flex-1 flex flex-col sm:flex-row items-center gap-4">
            <div className="h-52 w-full sm:w-52 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={48}
                    outerRadius={78}
                    paddingAngle={3}
                  >
                    {categoryData.map((entry) => (
                      <Cell
                        key={entry.name}
                        fill={CATEGORY_COLORS[entry.name] || '#64748B'}
                        stroke="none"
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0C1320',
                      border: '1px solid rgba(255,255,255,0.12)',
                      borderRadius: '12px',
                      fontSize: '12px',
                      color: '#F1F5F9',
                    }}
                    formatter={(val: unknown) => formatMoney(Number(val) || 0, trip.currency)}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="flex-1 w-full space-y-2">
              {categoryData.map((cat) => (
                <div key={cat.name} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: CATEGORY_COLORS[cat.name] || '#64748B' }}
                    />
                    <span className="text-slate-700 dark:text-slate-300 truncate">{cat.name}</span>
                  </div>
                  <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                    {formatMoney(cat.value, trip.currency)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
