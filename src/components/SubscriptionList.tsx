import React from 'react';
import type { CurrencyConverter } from '../domain/CurrencyConverter';
import type { Subscription } from '../domain/Subscription';
import type { CategoryFilter } from '../domain/types';
import { SubscriptionCard } from './SubscriptionCard';

interface SubscriptionListProps {
  subscriptions: readonly Subscription[];
  selectedCategory: CategoryFilter;
  converter: CurrencyConverter;
  onDownloadICS: (sub: Subscription) => void;
  onEdit: (sub: Subscription) => void;
  onDelete: (sub: Subscription) => void;
}

export const SubscriptionList: React.FC<SubscriptionListProps> = ({
  subscriptions,
  selectedCategory,
  converter,
  onDownloadICS,
  onEdit,
  onDelete,
}) => {
  if (subscriptions.length === 0) {
    return (
      <section aria-label="Subscription List" className="space-y-3">
        <div className="ios-surface rounded-3xl p-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl ios-pill-surface mx-auto flex items-center justify-center text-2xl">
            ✨
          </div>
          <h3 className="text-base font-bold">
            No subscriptions in &ldquo;{selectedCategory}&rdquo;
          </h3>
          <p className="text-xs text-[var(--text-secondary)] max-w-xs mx-auto">
            Tap &ldquo;Add Subscription&rdquo; to track recurring bills in CAD, USD,
            EUR, or INR.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section aria-label="Subscription List" className="space-y-3">
      {subscriptions.map((sub) => (
        <SubscriptionCard
          key={sub.id}
          subscription={sub}
          converter={converter}
          onDownloadICS={onDownloadICS}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ))}
    </section>
  );
};
