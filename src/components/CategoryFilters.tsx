import React from 'react';
import { CATEGORY_FILTERS } from '../domain/constants';
import type { CategoryFilter } from '../domain/types';

interface CategoryFiltersProps {
  selectedCategory: CategoryFilter;
  visibleCount: number;
  onSelectCategory: (category: CategoryFilter) => void;
}

export const CategoryFilters: React.FC<CategoryFiltersProps> = ({
  selectedCategory,
  visibleCount,
  onSelectCategory,
}) => {
  return (
    <section aria-label="Category Filters" className="space-y-2">
      <div className="flex items-center justify-between px-0.5">
        <h2 className="text-sm font-semibold tracking-tight text-[var(--text-secondary)]">
          Subscriptions{' '}
          <span className="ml-1 text-xs font-bold text-[var(--text-primary)]">
            {visibleCount}
          </span>
        </h2>
        <span className="text-[11px] text-[var(--text-secondary)]">
          Sorted by next renewal
        </span>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {CATEGORY_FILTERS.map((cat) => {
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => onSelectCategory(cat)}
              className={
                active
                  ? 'px-3.5 py-1.5 rounded-full bg-iosBlue text-white text-xs font-semibold shrink-0 shadow-xs transition'
                  : 'px-3.5 py-1.5 rounded-full ios-surface text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-xs font-semibold shrink-0 transition'
              }
            >
              {cat}
            </button>
          );
        })}
      </div>
    </section>
  );
};
