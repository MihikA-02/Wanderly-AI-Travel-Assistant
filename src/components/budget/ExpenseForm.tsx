import React, { useEffect, useState } from 'react';
import { CurrencyCode, Expense, ExpenseCategory } from '../../types';
import { convertCurrency, formatMoney, getExchangeRate } from '../../utils/formatters';

interface ExpenseFormProps {
  tripId: string;
  baseCurrency: CurrencyCode;
  defaultDate: string;
  editingExpense: Expense | null;
  onCancelEdit: () => void;
  onSubmitExpense: (payload: Omit<Expense, 'id'>, editId?: string) => Promise<void>;
}

export const ExpenseForm: React.FC<ExpenseFormProps> = ({
  tripId,
  baseCurrency,
  defaultDate,
  editingExpense,
  onCancelEdit,
  onSubmitExpense,
}) => {
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState<string>('20');
  const [originalCurrency, setOriginalCurrency] = useState<CurrencyCode>('USD');
  const [category, setCategory] = useState<ExpenseCategory>('Food');
  const [date, setDate] = useState(defaultDate);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (editingExpense) {
      setDescription(editingExpense.description);
      setAmount(String(editingExpense.originalAmount));
      setOriginalCurrency(editingExpense.originalCurrency);
      setCategory(editingExpense.category);
      setDate(editingExpense.date);
      setNotes(editingExpense.notes || '');
    } else {
      setDescription('');
      setAmount('');
      setOriginalCurrency(baseCurrency);
      setCategory('Food');
      setDate(defaultDate);
      setNotes('');
    }
  }, [editingExpense, baseCurrency, defaultDate]);

  const numericAmount = Math.max(0, Number(amount) || 0);
  const rate = getExchangeRate(originalCurrency, baseCurrency);
  const converted = convertCurrency(numericAmount, originalCurrency, baseCurrency);
  const todayIso = new Date().toISOString().slice(0, 10);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim() || numericAmount <= 0) return;

    setSubmitting(true);
    try {
      await onSubmitExpense(
        {
          tripId,
          description: description.trim(),
          originalAmount: numericAmount,
          originalCurrency,
          convertedAmount: converted,
          baseCurrency,
          exchangeRate: rate,
          conversionDate: editingExpense ? editingExpense.conversionDate : todayIso,
          category,
          date,
          notes: notes.trim() || undefined,
        },
        editingExpense?.id
      );
      if (!editingExpense) {
        setDescription('');
        setAmount('');
        setNotes('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-[18px] border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#111927] p-5 space-y-4"
    >
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            {editingExpense ? 'Edit expense' : 'Log expense'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Foreign currencies convert and lock at the conversion date rate.
          </p>
        </div>
        {editingExpense && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-white"
          >
            Cancel edit
          </button>
        )}
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <label className="lg:col-span-2 block">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
            Description
          </span>
          <input
            required
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Dinner, museum ticket, taxi..."
            className="mt-1 w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0C1320] px-3 py-2 text-sm text-slate-900 dark:text-white"
          />
        </label>

        <label className="block">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Amount</span>
          <input
            required
            type="number"
            min="0.01"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
            className="mt-1 w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0C1320] px-3 py-2 text-sm font-mono text-slate-900 dark:text-white tabular-nums"
          />
        </label>

        <label className="block">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Currency</span>
          <select
            value={originalCurrency}
            onChange={(e) => setOriginalCurrency(e.target.value as CurrencyCode)}
            className="mt-1 w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0C1320] px-3 py-2 text-sm font-semibold text-slate-900 dark:text-white"
          >
            <option value="INR">INR (₹)</option>
            <option value="USD">USD ($)</option>
            <option value="EUR">EUR (€)</option>
            <option value="GBP">GBP (£)</option>
            <option value="JPY">JPY (¥)</option>
          </select>
        </label>

        <label className="block">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Category</span>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
            className="mt-1 w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0C1320] px-3 py-2 text-sm text-slate-900 dark:text-white"
          >
            <option value="Food">Food</option>
            <option value="Transport">Transport</option>
            <option value="Activities">Activities</option>
            <option value="Shopping">Shopping</option>
            <option value="Accommodation">Accommodation</option>
            <option value="Miscellaneous">Miscellaneous</option>
          </select>
        </label>

        <label className="block">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Date</span>
          <input
            required
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0C1320] px-3 py-2 text-sm font-mono text-slate-900 dark:text-white"
          />
        </label>
      </div>

      <div className="grid sm:grid-cols-12 gap-3 items-center pt-1">
        <label className="sm:col-span-6 block">
          <span className="sr-only">Notes</span>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional notes (card used, split receipt, etc.)"
            className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0C1320] px-3 py-2 text-xs text-slate-900 dark:text-white"
          />
        </label>

        <div className="sm:col-span-4 flex items-center justify-between sm:justify-end gap-4 text-xs">
          {originalCurrency !== baseCurrency && numericAmount > 0 ? (
            <div className="text-right">
              <span className="text-slate-500 dark:text-slate-400">Converted: </span>
              <span className="font-mono font-semibold text-teal-500 tabular-nums">
                {formatMoney(converted, baseCurrency)}
              </span>
              <span className="text-slate-400 ml-1.5 font-mono">
                (1 {originalCurrency} = {rate} {baseCurrency})
              </span>
            </div>
          ) : (
            <span className="text-slate-400">Base currency: {baseCurrency}</span>
          )}
        </div>

        <div className="sm:col-span-2 flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold text-xs py-2.5 px-4 transition-colors disabled:opacity-50 whitespace-nowrap"
          >
            {submitting ? 'Saving...' : editingExpense ? 'Update' : 'Add Expense'}
          </button>
        </div>
      </div>
    </form>
  );
};
