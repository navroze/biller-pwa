import React, { useEffect, useState } from 'react';
import { DEFAULT_RATES } from '../domain/constants';
import type { ExchangeRates } from '../domain/types';
import { ModalShell } from './ModalShell';

interface FxRatesModalProps {
  isOpen: boolean;
  rates: ExchangeRates;
  onClose: () => void;
  onSave: (rates: ExchangeRates) => void;
}

export const FxRatesModal: React.FC<FxRatesModalProps> = ({
  isOpen,
  rates,
  onClose,
  onSave,
}) => {
  const [usd, setUsd] = useState(String(rates.USD));
  const [eur, setEur] = useState(String(rates.EUR));
  const [inr, setInr] = useState(String(rates.INR));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setUsd(String(rates.USD));
    setEur(String(rates.EUR));
    setInr(String(rates.INR));
    setError(null);
  }, [isOpen, rates]);

  const handleReset = () => {
    setUsd(String(DEFAULT_RATES.USD));
    setEur(String(DEFAULT_RATES.EUR));
    setInr(String(DEFAULT_RATES.INR));
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const usdNum = parseFloat(usd);
    const eurNum = parseFloat(eur);
    const inrNum = parseFloat(inr);

    if (
      [usdNum, eurNum, inrNum].some(
        (v) => !Number.isFinite(v) || v <= 0 || v > 1e6,
      )
    ) {
      setError('Exchange rates must be positive numbers');
      return;
    }

    onSave({ CAD: 1, USD: usdNum, EUR: eurNum, INR: inrNum });
  };

  return (
    <ModalShell isOpen={isOpen} onClose={onClose} maxWidthClass="sm:max-w-md">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-lg font-bold tracking-tight">
          Exchange Rates (to CAD)
        </h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="p-2 rounded-full ios-pill-surface text-[var(--text-secondary)]"
        >
          <svg
            className="w-4 h-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M18 6 6 18" />
            <path d="m6 6 12 12" />
          </svg>
        </button>
      </div>

      <p className="text-xs text-[var(--text-secondary)] mb-4">
        All totals and card equivalents convert into <strong>CAD ($)</strong>{' '}
        using these rates.
      </p>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="flex items-center justify-between p-3 rounded-2xl ios-pill-surface">
          <div>
            <p className="text-sm font-bold">1 CAD</p>
            <p className="text-[11px] text-[var(--text-secondary)]">
              Canadian Dollar (Base)
            </p>
          </div>
          <input
            type="number"
            step="0.000001"
            value="1"
            disabled
            className="w-28 text-right px-3 py-1.5 rounded-xl bg-black/5 dark:bg-white/5 text-sm font-semibold opacity-70 tabular-nums"
          />
        </div>

        <div className="flex items-center justify-between p-3 rounded-2xl ios-pill-surface">
          <div>
            <label htmlFor="fx-usd" className="text-sm font-bold">
              1 USD → CAD
            </label>
            <p className="text-[11px] text-[var(--text-secondary)]">
              US Dollar
            </p>
          </div>
          <input
            id="fx-usd"
            type="number"
            step="0.000001"
            min="0.000001"
            max="1000000"
            required
            value={usd}
            onChange={(e) => setUsd(e.target.value)}
            className="w-32 text-right px-3 py-1.5 rounded-xl ios-surface text-sm font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-iosBlue"
          />
        </div>

        <div className="flex items-center justify-between p-3 rounded-2xl ios-pill-surface">
          <div>
            <label htmlFor="fx-eur" className="text-sm font-bold">
              1 EUR → CAD
            </label>
            <p className="text-[11px] text-[var(--text-secondary)]">Euro</p>
          </div>
          <input
            id="fx-eur"
            type="number"
            step="0.000001"
            min="0.000001"
            max="1000000"
            required
            value={eur}
            onChange={(e) => setEur(e.target.value)}
            className="w-32 text-right px-3 py-1.5 rounded-xl ios-surface text-sm font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-iosBlue"
          />
        </div>

        <div className="flex items-center justify-between p-3 rounded-2xl ios-pill-surface">
          <div>
            <label htmlFor="fx-inr" className="text-sm font-bold">
              1 INR → CAD
            </label>
            <p className="text-[11px] text-[var(--text-secondary)]">
              Indian Rupee
            </p>
          </div>
          <input
            id="fx-inr"
            type="number"
            step="0.000001"
            min="0.000001"
            max="1000000"
            required
            value={inr}
            onChange={(e) => setInr(e.target.value)}
            className="w-32 text-right px-3 py-1.5 rounded-xl ios-surface text-sm font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-iosBlue"
          />
        </div>

        {error && (
          <p className="text-xs font-semibold text-iosRed px-1">{error}</p>
        )}

        <div className="pt-2 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="px-3.5 py-2.5 rounded-2xl ios-pill-surface text-xs font-semibold text-[var(--text-secondary)] hover:opacity-80"
          >
            Reset Defaults
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-2xl ios-pill-surface text-sm font-semibold hover:opacity-85 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2.5 rounded-2xl bg-iosBlue text-white text-sm font-semibold shadow-sm hover:brightness-105 active:scale-[0.99] transition"
            >
              Save Rates
            </button>
          </div>
        </div>
      </form>
    </ModalShell>
  );
};
