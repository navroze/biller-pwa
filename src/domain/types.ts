export type CurrencyCode = 'CAD' | 'USD' | 'EUR' | 'INR';

export type BillingCycle = 'Weekly' | 'Monthly' | 'Quarterly' | 'Yearly';

export type SubscriptionCategory =
  | 'Streaming'
  | 'Software'
  | 'Cloud & Storage'
  | 'Utilities'
  | 'Fitness'
  | 'News & Media'
  | 'Other';

export type CategoryFilter = 'All' | SubscriptionCategory;

export type ThemePreference = 'auto' | 'light' | 'dark';

export type ExchangeRates = Record<CurrencyCode, number>;

export interface SubscriptionProps {
  id: string;
  name: string;
  amount: number;
  currency: CurrencyCode;
  cycle: BillingCycle;
  nextRenewal: string;
  category: SubscriptionCategory;
  icon: string;
  color: string;
  isTrial: boolean;
  notes: string;
}

export type SubscriptionInput = Omit<SubscriptionProps, 'id' | 'notes'> & {
  notes?: string;
};

export interface RollupSummary {
  monthlyTotal: number;
  yearlyTotal: number;
  remainingThisMonth: number;
  remainingCount: number;
  trialCount: number;
  usedCurrencies: CurrencyCode[];
}

export interface PersistedAppState {
  subscriptions: SubscriptionProps[];
  rates: ExchangeRates;
  selectedCategory: CategoryFilter;
  themePreference: ThemePreference;
  lastSyncedAt: string | null;
}

export interface BackupPayload {
  app: string;
  tagline: string;
  syncSource?: string;
  version: number;
  exportedAt?: string;
  syncedAt?: string;
  rates: ExchangeRates;
  subscriptions: SubscriptionProps[];
}

export interface GoogleUserProfile {
  email: string;
  name: string;
  picture?: string;
}

export interface GoogleAuthSession {
  accessToken: string;
  expiresAt: number;
  user: GoogleUserProfile;
}

export interface DriveSyncMetadata {
  fileId: string;
  modifiedTime: string | null;
  syncedAt: string;
  storageLocation: 'appDataFolder';
}
