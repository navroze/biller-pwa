import React, { useEffect, useRef, useState } from 'react';
import {
  COLOR_SWATCHES,
  CURRENCY_META,
  CYCLES,
  EMOJI_PRESETS,
  SUBSCRIPTION_CATEGORIES,
} from '../domain/constants';
import type { CurrencyConverter } from '../domain/CurrencyConverter';
import { DateUtils } from '../domain/DateUtils';
import { InputSanitizer } from '../domain/Sanitizer';
import type { Subscription } from '../domain/Subscription';
import type {
  BillingCycle,
  CurrencyCode,
  SubscriptionCategory,
  SubscriptionInput,
} from '../domain/types';
import { ModalShell } from './ModalShell';

interface SubscriptionModalProps {
  isOpen: boolean;
  editingSub: Subscription | null;
  converter: CurrencyConverter;
  onClose: () => void;
  onSave: (input: SubscriptionInput, existingId?: string) => boolean;
}

export const SubscriptionModal: React.FC<SubscriptionModalProps> = ({
  isOpen,
  editingSub,
  converter,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>('CAD');
  const [cycle, setCycle] = useState<BillingCycle>('Monthly');
  const [nextRenewal, setNextRenewal] = useState(() => DateUtils.daysFromNowISO(30));
  const [category, setCategory] = useState<SubscriptionCategory>('Streaming');
  const [icon, setIcon] = useState('🎬');
  const [color, setColor] = useState('#0A84FF');
  const [isTrial, setIsTrial] = useState(false);
  const [notes, setNotes] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  const nameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setValidationError(null);
    if (editingSub) {
      setName(editingSub.name);
      setAmountStr(String(editingSub.amount));
      setCurrency(editingSub.currency);
      setCycle(editingSub.cycle);
      setNextRenewal(editingSub.nextRenewal);
      setCategory(editingSub.category);
      setIcon(editingSub.icon || '💳');
      setColor(InputSanitizer.sanitizeColor(editingSub.color));
      setIsTrial(editingSub.isTrial);
      setNotes(editingSub.notes);
    } else {
      setName('');
      setAmountStr('');
      setCurrency('CAD');
      setCycle('Monthly');
      setNextRenewal(DateUtils.daysFromNowISO(30));
      setCategory('Streaming');
      setIcon('🎬');
      setColor('#0A84FF');
      setIsTrial(false);
      setNotes('');
    }
    const timer = window.setTimeout(() => nameInputRef.current?.focus(), 60);
    return () => window.clearTimeout(timer);
  }, [isOpen, editingSub]);

  const parsedAmount = parseFloat(amountStr) || 0;
  const cadPreview = converter.formatCAD(converter.convertToCAD(parsedAmount, currency));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = InputSanitizer.sanitizeText(name, '', 80);
    const amount = parseFloat(amountStr);

    if (
      !cleanName ||
      !Number.isFinite(amount) ||
      amount < 0 ||
      amount > 1e6 ||
      !DateUtils.isValidISODate(nextRenewal)
    ) {
      setValidationError('Please enter valid subscription details');
      return;
    }

    onSave(
      {
        name: cleanName,
        amount,
        currency,
        cycle,
        nextRenewal,
        category,
        icon: InputSanitizer.sanitizeIcon(icon),
        color: InputSanitizer.sanitizeColor(color),
        isTrial,
        notes: InputSanitizer.sanitizeText(notes, '', 500),
      },
      editingSub?.id,
    );
  };

  return (
    <ModalShell isOpen={isOpen} onClose={onClose} maxWidthClass="sm:max-w-lg">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-bold tracking-tight">
          {editingSub ? 'Edit Subscription' : 'Add Subscription'}
        </h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="p-2 rounded-full ios-pill-surface text-[var(--text-secondary)] hover:opacity-80"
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

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="sub-name"
            className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5"
          >
            Service Name *
          </label>
          <input
            ref={nameInputRef}
            id="sub-name"
            type="text"
            required
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Netflix, JioHotstar, iCloud+"
            className="w-full px-3.5 py-2.5 rounded-xl ios-pill-surface text-sm font-medium focus:outline-none focus:ring-2 focus:ring-iosBlue"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label
              htmlFor="sub-amount"
              className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5"
            >
              Price *
            </label>
            <input
              id="sub-amount"
              type="number"
              step="0.01"
              min="0"
              max="1000000"
              required
              value={amountStr}
              onChange={(e) => setAmountStr(e.target.value)}
              placeholder="16.49"
              className="w-full px-3.5 py-2.5 rounded-xl ios-pill-surface text-sm font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-iosBlue"
            />
          </div>

          <div>
            <label
              htmlFor="sub-currency"
              className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5"
            >
              Currency
            </label>
            <select
              id="sub-currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="w-full px-3 py-2.5 rounded-xl ios-pill-surface text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-iosBlue"
            >
              {(Object.keys(CURRENCY_META) as CurrencyCode[]).map((code) => (
                <option key={code} value={code}>
                  {code} ({CURRENCY_META[code].symbol})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="sub-cycle"
              className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5"
            >
              Billing Cycle
            </label>
            <select
              id="sub-cycle"
              value={cycle}
              onChange={(e) => setCycle(e.target.value as BillingCycle)}
              className="w-full px-3 py-2.5 rounded-xl ios-pill-surface text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-iosBlue"
            >
              {CYCLES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="text-xs px-3.5 py-2 rounded-xl bg-iosBlue/10 text-iosBlue font-medium flex items-center justify-between">
          <span>Converted to Primary Currency:</span>
          <span className="font-bold tabular-nums">{cadPreview}</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="sub-renewal"
              className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5"
            >
              Next Renewal Date *
            </label>
            <input
              id="sub-renewal"
              type="date"
              required
              value={nextRenewal}
              onChange={(e) => setNextRenewal(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl ios-pill-surface text-sm font-medium focus:outline-none focus:ring-2 focus:ring-iosBlue"
            />
          </div>

          <div>
            <label
              htmlFor="sub-category"
              className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5"
            >
              Category
            </label>
            <select
              id="sub-category"
              value={category}
              onChange={(e) =>
                setCategory(e.target.value as SubscriptionCategory)
              }
              className="w-full px-3 py-2.5 rounded-xl ios-pill-surface text-sm font-medium focus:outline-none focus:ring-2 focus:ring-iosBlue"
            >
              {SUBSCRIPTION_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="sub-icon"
              className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5"
            >
              Icon / Emoji
            </label>
            <div className="flex items-center gap-2">
              <input
                id="sub-icon"
                type="text"
                maxLength={8}
                value={icon}
                onChange={(e) => setIcon(e.target.value)}
                className="w-16 text-center px-2 py-2.5 rounded-xl ios-pill-surface text-lg focus:outline-none focus:ring-2 focus:ring-iosBlue"
              />
              <div className="flex flex-wrap gap-1.5">
                {EMOJI_PRESETS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => setIcon(emoji)}
                    className="w-8 h-8 rounded-lg ios-pill-surface text-sm hover:scale-105 transition"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
              Accent Color
            </label>
            <div className="flex items-center gap-2 py-1">
              {COLOR_SWATCHES.map((hex) => {
                const selected = hex.toLowerCase() === color.toLowerCase();
                return (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`Color ${hex}`}
                    onClick={() => setColor(hex)}
                    style={{ backgroundColor: hex }}
                    className={`w-7 h-7 rounded-full transition transform active:scale-90 ring-offset-2 ring-offset-[var(--bg-elevated)] ${
                      selected ? 'ring-2 ring-iosBlue scale-110' : ''
                    }`}
                  />
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between p-3.5 rounded-2xl ios-pill-surface">
          <div>
            <p className="text-sm font-semibold">Free Trial Mode</p>
            <p className="text-[11px] text-[var(--text-secondary)]">
              Highlight trial countdown before auto-renewal
            </p>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={isTrial}
              onChange={(e) => setIsTrial(e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-neutral-300 dark:bg-neutral-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-iosAmber" />
          </label>
        </div>

        {validationError && (
          <p className="text-xs font-semibold text-iosRed px-1">
            {validationError}
          </p>
        )}

        <div className="pt-2 flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-3 rounded-2xl ios-pill-surface text-sm font-semibold hover:opacity-85 transition"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="flex-1 py-3 rounded-2xl bg-iosBlue text-white text-sm font-semibold shadow-sm hover:brightness-105 active:scale-[0.99] transition"
          >
            Save Subscription
          </button>
        </div>
      </form>
    </ModalShell>
  );
};
