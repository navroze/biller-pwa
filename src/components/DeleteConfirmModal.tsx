import React from 'react';
import type { CurrencyConverter } from '../domain/CurrencyConverter';
import type { Subscription } from '../domain/Subscription';
import { ModalShell } from './ModalShell';

interface DeleteConfirmModalProps {
  subscription: Subscription | null;
  converter: CurrencyConverter;
  onClose: () => void;
  onConfirm: () => void;
}

export const DeleteConfirmModal: React.FC<DeleteConfirmModalProps> = ({
  subscription,
  converter,
  onClose,
  onConfirm,
}) => {
  return (
    <ModalShell
      isOpen={subscription !== null}
      onClose={onClose}
      maxWidthClass="sm:max-w-sm"
      zIndexClass="z-50"
    >
      {subscription && (
        <>
          <div className="flex items-start gap-3 mb-4">
            <div className="w-11 h-11 rounded-2xl bg-iosRed/15 text-iosRed flex items-center justify-center shrink-0">
              <svg
                className="w-5 h-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M3 6h18" />
                <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
              </svg>
            </div>
            <div>
              <h3 className="text-lg font-bold tracking-tight">
                Remove Subscription?
              </h3>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                This will permanently delete this subscription from Biller.
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl ios-pill-surface flex items-center justify-between gap-3 mb-5">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="text-xl shrink-0">
                {subscription.icon || '💳'}
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold truncate">
                  {subscription.name}
                </p>
                <p className="text-[11px] text-[var(--text-secondary)] truncate">
                  {subscription.cycle} • {subscription.getFriendlyRenewalDate()}
                </p>
              </div>
            </div>
            <p className="text-sm font-bold tabular-nums shrink-0">
              {converter.formatOriginalCurrency(
                subscription.amount,
                subscription.currency,
              )}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 rounded-2xl ios-pill-surface text-sm font-semibold hover:opacity-85 transition"
            >
              Keep It
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className="flex-1 py-3 rounded-2xl bg-iosRed text-white text-sm font-semibold shadow-sm hover:brightness-105 active:scale-[0.99] transition"
            >
              Remove
            </button>
          </div>
        </>
      )}
    </ModalShell>
  );
};
