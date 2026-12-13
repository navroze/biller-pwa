import type {
  BillingCycle,
  CategoryFilter,
  CurrencyCode,
  ExchangeRates,
  SubscriptionCategory,
} from './types';

export const STORAGE_KEY = 'subtrack_v1';
export const GOOGLE_CLIENT_ID_STORAGE_KEY = 'biller_google_client_id';
export const GOOGLE_DRIVE_SYNC_FILENAME = 'biller-sync.json';

export const MAX_IMPORT_BYTES = 1024 * 1024; // 1 MB
export const MAX_SUBSCRIPTIONS = 1000;

export const DEFAULT_RATES: ExchangeRates = {
  CAD: 1,
  USD: 1.43975,
  EUR: 1.5505,
  INR: 0.015513,
};

export const CURRENCY_META: Record<
  CurrencyCode,
  { symbol: string; label: CurrencyCode; description: string }
> = {
  CAD: { symbol: 'CA$', label: 'CAD', description: 'Canadian Dollar (Base)' },
  USD: { symbol: '$', label: 'USD', description: 'US Dollar' },
  EUR: { symbol: '€', label: 'EUR', description: 'Euro' },
  INR: { symbol: '₹', label: 'INR', description: 'Indian Rupee' },
};

export const CURRENCIES: readonly CurrencyCode[] = ['CAD', 'USD', 'EUR', 'INR'];

export const CYCLES: readonly BillingCycle[] = ['Weekly', 'Monthly', 'Quarterly', 'Yearly'];

export const SUBSCRIPTION_CATEGORIES: readonly SubscriptionCategory[] = [
  'Streaming',
  'Software',
  'Cloud & Storage',
  'Utilities',
  'Fitness',
  'News & Media',
  'Other',
];

export const CATEGORY_FILTERS: readonly CategoryFilter[] = ['All', ...SUBSCRIPTION_CATEGORIES];

export const COLOR_SWATCHES: readonly string[] = [
  '#0A84FF',
  '#30D158',
  '#FF9F0A',
  '#FF453A',
  '#BF5AF2',
  '#64D2FF',
  '#FF375F',
];

export const EMOJI_PRESETS: readonly string[] = ['🎬', '🎵', '☁️', '⚡', '🏋️', '🤖'];
