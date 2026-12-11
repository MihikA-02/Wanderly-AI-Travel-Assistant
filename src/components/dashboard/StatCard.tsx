import React from 'react';

interface StatCardProps {
  value: string;
  label: string;
  subtitle: string;
  accent?: 'teal' | 'coral' | 'neutral';
  onClick?: () => void;
}

export const StatCard: React.FC<StatCardProps> = ({
  value,
  label,
  subtitle,
  accent = 'neutral',
  onClick,
}) => {
  const valueColor =
    accent === 'teal'
      ? 'text-teal-500 dark:text-teal-400'
      : accent === 'coral'
        ? 'text-[#F97066]'
        : 'text-slate-900 dark:text-white';

  const content = (
    <div className="text-left w-full">
      <p className={`font-mono text-3xl font-semibold tracking-tight tabular-nums ${valueColor}`}>
        {value}
      </p>
      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-2">{label}</p>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="w-full rounded-[18px] border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#111927] hover:border-teal-500/40 dark:hover:border-teal-400/40 p-5 transition-all duration-150 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
      >
        {content}
      </button>
    );
  }

  return (
    <div className="rounded-[18px] border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#111927] p-5">
      {content}
    </div>
  );
};
