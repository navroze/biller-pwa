import React from 'react';
import type { CurrencyConverter } from '../domain/CurrencyConverter';
import type { RollupSummary } from '../domain/types';

interface CostSummaryCardProps {
  rollup: RollupSummary;
  converter: CurrencyConverter;
  onOpenFx: () => void;
}

export const CostSummaryCard: React.FC<CostSummaryCardProps> = ({
  rollup,
  converter,
  onOpenFx,
}) => {
  return (
    <section
      aria-label="Cost Summary"
      className="ios-surface rounded-3xl p-4 sm:p-5 shadow-ios-card dark:shadow-ios-card-dark"
    >
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
          Normalized Spend (CAD)
        </span>
        <button
          type="button"
          onClick={onOpenFx}
          className="text-xs font-medium text-iosBlue hover:underline flex items-center gap-1"
        >
          <span>Edit FX Rates</span>
          <svg
            className="w-3.5 h-3.5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m9 18 6-6-6-6" />
          </svg>
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
        <div className="rounded-2xl ios-pill-surface p-3 sm:p-3.5">
          <p className="text-[11px] font-medium text-[var(--text-secondary)] mb-1">
            Monthly
          </p>
          <p className="text-base sm:text-xl font-bold tracking-tight tabular-nums">
            {converter.formatCAD(rollup.monthlyTotal)}
          </p>
          <p className="text-[10px] text-[var(--text-secondary)] mt-0.5">Est. / mo</p>
        </div>

        <div className="rounded-2xl ios-pill-surface p-3 sm:p-3.5">
          <p className="text-[11px] font-medium text-[var(--text-secondary)] mb-1">
            Yearly
          </p>
          <p className="text-base sm:text-xl font-bold tracking-tight tabular-nums">
            {converter.formatCAD(rollup.yearlyTotal)}
          </p>
          <p className="text-[10px] text-[var(--text-secondary)] mt-0.5">Est. / yr</p>
        </div>

        <div className="rounded-2xl bg-iosBlue/10 dark:bg-iosBlue/15 border border-iosBlue/25 p-3 sm:p-3.5">
          <p className="text-[11px] font-semibold text-iosBlue mb-1">
            Rest of Month
          </p>
          <p className="text-base sm:text-xl font-bold tracking-tight text-iosBlue tabular-nums">
            {converter.formatCAD(rollup.remainingThisMonth)}
          </p>
          <p className="text-[10px] text-iosBlue/80 mt-0.5">
            {rollup.remainingCount}{' '}
            {rollup.remainingCount === 1 ? 'renewal' : 'renewals'} due
          </p>
        </div>
      </div>

      <div className="mt-3.5 pt-3 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
        <div className="flex items-center gap-1.5">
          <span>
            Currencies: <strong>{rollup.usedCurrencies.join(', ')}</strong>
          </span>
        </div>
        <div className="font-medium">
          {rollup.trialCount > 0 ? (
            <span className="px-2 py-0.5 rounded-full bg-iosAmber/15 text-iosAmber font-semibold">
              {rollup.trialCount} Active{' '}
              {rollup.trialCount === 1 ? 'Trial' : 'Trials'}
            </span>
          ) : (
            'No active trials'
          )}
        </div>
      </div>
    </section>
  );
};
