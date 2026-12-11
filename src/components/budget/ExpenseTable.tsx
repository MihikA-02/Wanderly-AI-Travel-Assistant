import React from 'react';
import { Edit3, Trash2 } from 'lucide-react';
import { Expense } from '../../types';
import { formatFullDate, formatMoney } from '../../utils/formatters';

interface ExpenseTableProps {
  expenses: Expense[];
  onEdit: (expense: Expense) => void;
  onDelete: (id: string) => void;
}

export const ExpenseTable: React.FC<ExpenseTableProps> = ({ expenses, onEdit, onDelete }) => {
  return (
    <section className="rounded-[18px] border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#111927] overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200 dark:border-white/[0.08] flex items-center justify-between">
        <div>
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Expense history
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Original currency, conversion rate, and converted base amounts preserved.
          </p>
        </div>
        <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          {expenses.length} entries
        </span>
      </div>

      {expenses.length === 0 ? (
        <div className="p-10 text-center text-xs text-slate-400">
          No expenses logged for this trip yet. Use the form above to record your first spend.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-white/[0.08] text-xs text-slate-500 dark:text-slate-400">
                <th className="py-3 px-5 font-medium">Expense</th>
                <th className="py-3 px-4 font-medium">Date</th>
                <th className="py-3 px-4 font-medium">Category</th>
                <th className="py-3 px-4 font-medium text-right">Original Amount</th>
                <th className="py-3 px-4 font-medium text-right">Converted Amount</th>
                <th className="py-3 px-5 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06] text-sm">
              {expenses.map((exp) => (
                <tr key={exp.id} className="hover:bg-slate-50 dark:hover:bg-white/[0.02]">
                  <td className="py-3.5 px-5">
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {exp.description}
                    </p>
                    {exp.notes && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {exp.notes}
                      </p>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-xs font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap">
                    {formatFullDate(exp.date)}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-700 dark:text-slate-300">
                    {exp.category}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                    {formatMoney(exp.originalAmount, exp.originalCurrency)}{' '}
                    <span className="text-[11px] text-slate-400">{exp.originalCurrency}</span>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <p className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                      {formatMoney(exp.convertedAmount, exp.baseCurrency)}
                    </p>
                    {exp.originalCurrency !== exp.baseCurrency && (
                      <p className="text-[11px] font-mono text-slate-400 tabular-nums">
                        @{exp.exchangeRate} · {exp.conversionDate}
                      </p>
                    )}
                  </td>
                  <td className="py-3.5 px-5 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onEdit(exp)}
                      aria-label={`Edit ${exp.description}`}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-teal-500 transition-colors"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(exp.id)}
                      aria-label={`Delete ${exp.description}`}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-[#F97066] transition-colors ml-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};
