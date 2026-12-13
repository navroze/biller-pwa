import React from 'react';
import type { CurrencyConverter } from '../domain/CurrencyConverter';
import type { Subscription } from '../domain/Subscription';

interface SubscriptionCardProps {
  subscription: Subscription;
  converter: CurrencyConverter;
  onDownloadICS: (sub: Subscription) => void;
  onEdit: (sub: Subscription) => void;
  onDelete: (sub: Subscription) => void;
}

export const SubscriptionCard: React.FC<SubscriptionCardProps> = ({
  subscription,
  converter,
  onDownloadICS,
  onEdit,
  onDelete,
}) => {
  const cadVal = converter.convertToCAD(subscription.amount, subscription.currency);
  const showCadEquiv = subscription.currency !== 'CAD';
  const urgent = subscription.isUrgent();

  const countdownBadgeClass = subscription.isTrial
    ? 'bg-iosAmber/15 text-iosAmber border border-iosAmber/30'
    : urgent
      ? 'bg-iosRed/15 text-iosRed border border-iosRed/25'
      : 'ios-pill-surface text-[var(--text-secondary)]';

  return (
    <article
      className="ios-surface rounded-3xl p-4 shadow-ios-card dark:shadow-ios-card-dark transition hover:scale-[1.005]"
      style={{ borderLeft: `4px solid ${subscription.color}` }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div
            className="w-11 h-11 rounded-2xl flex items-center justify-center text-xl shrink-0"
            style={{ backgroundColor: `${subscription.color}20` }}
          >
            <span>{subscription.icon || '💳'}</span>
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h3 className="text-base font-bold tracking-tight truncate">
                {subscription.name}
              </h3>
              {subscription.isTrial && (
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-iosAmber text-black">
                  Free Trial
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-1.5 mt-1 text-xs text-[var(--text-secondary)]">
              <span className="px-2 py-0.5 rounded-md ios-pill-surface font-medium text-[11px]">
                {subscription.category}
              </span>
              <span>•</span>
              <span className="font-medium">{subscription.cycle}</span>
              <span>•</span>
              <span>{subscription.getFriendlyRenewalDate()}</span>
            </div>
          </div>
        </div>

        <div className="text-right shrink-0">
          <p className="text-base font-bold tabular-nums">
            {converter.formatOriginalCurrency(
              subscription.amount,
              subscription.currency,
            )}
          </p>
          {showCadEquiv ? (
            <p className="text-xs font-semibold text-iosBlue tabular-nums mt-0.5">
              ≈ {converter.formatCAD(cadVal)}
            </p>
          ) : (
            <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
              Primary
            </p>
          )}
        </div>
      </div>

      <div className="mt-3.5 pt-3 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2">
        <span
          className={`text-xs font-semibold px-2.5 py-1 rounded-full ${countdownBadgeClass}`}
        >
          {subscription.getCountdownLabel()}
        </span>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onDownloadICS(subscription)}
            title="Download .ics Calendar Reminder (2 days before renewal)"
            className="px-2.5 py-1.5 rounded-xl ios-pill-surface text-xs font-semibold text-iosBlue hover:opacity-80 active:scale-95 transition flex items-center gap-1"
          >
            <svg
              className="w-3.5 h-3.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
              <line x1="16" x2="16" y1="2" y2="6" />
              <line x1="8" x2="8" y1="2" y2="6" />
              <line x1="3" x2="21" y1="10" y2="10" />
            </svg>
            <span>.ics</span>
          </button>

          <button
            type="button"
            onClick={() => onEdit(subscription)}
            title="Edit Subscription"
            aria-label={`Edit ${subscription.name}`}
            className="p-1.5 rounded-xl ios-pill-surface text-[var(--text-secondary)] hover:text-[var(--text-primary)] active:scale-95 transition"
          >
            <svg
              className="w-4 h-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
              <path d="m15 5 4 4" />
            </svg>
          </button>

          <button
            type="button"
            onClick={() => onDelete(subscription)}
            title="Delete Subscription"
            aria-label={`Delete ${subscription.name}`}
            className="p-1.5 rounded-xl ios-pill-surface text-iosRed/80 hover:text-iosRed active:scale-95 transition"
          >
            <svg
              className="w-4 h-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M3 6h18" />
              <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
              <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
            </svg>
          </button>
        </div>
      </div>
    </article>
  );
};
