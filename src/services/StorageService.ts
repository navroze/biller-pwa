import {
  CATEGORY_FILTERS,
  DEFAULT_RATES,
  GOOGLE_CLIENT_ID_STORAGE_KEY,
  STORAGE_KEY,
} from '../domain/constants';
import { CurrencyConverter } from '../domain/CurrencyConverter';
import { Subscription } from '../domain/Subscription';
import type { CategoryFilter, PersistedAppState, ThemePreference } from '../domain/types';

export interface IStateRepository {
  load(): PersistedAppState;
  save(state: PersistedAppState): boolean;
  getGoogleClientId(): string;
  setGoogleClientId(clientId: string): void;
}

/**
 * Persists and hydrates Biller application state in browser localStorage.
 * Preserves compatibility with legacy `subtrack_v1` storage records.
 */
export class LocalStorageRepository implements IStateRepository {
  private readonly storageKey: string;
  private readonly clientIdKey: string;

  constructor(
    storageKey: string = STORAGE_KEY,
    clientIdKey: string = GOOGLE_CLIENT_ID_STORAGE_KEY,
  ) {
    this.storageKey = storageKey;
    this.clientIdKey = clientIdKey;
  }

  load(): PersistedAppState {
    const defaults: PersistedAppState = {
      subscriptions: Subscription.getSamples().map((s) => s.toJSON()),
      rates: { ...DEFAULT_RATES },
      selectedCategory: 'All',
      themePreference: 'auto',
      lastSyncedAt: null,
    };

    try {
      const raw = localStorage.getItem(this.storageKey);
      if (!raw) return defaults;

      const parsed = JSON.parse(raw) as Record<string, unknown>;
      if (!parsed || typeof parsed !== 'object') return defaults;

      const subscriptions = Array.isArray(parsed.subscriptions)
        ? Subscription.sanitizeList(parsed.subscriptions).map((s) => s.toJSON())
        : defaults.subscriptions;

      const rates =
        parsed.rates && typeof parsed.rates === 'object'
          ? CurrencyConverter.sanitizeRates(parsed.rates, DEFAULT_RATES)
          : defaults.rates;

      const selectedCategory: CategoryFilter =
        typeof parsed.selectedCategory === 'string' &&
        CATEGORY_FILTERS.includes(parsed.selectedCategory as CategoryFilter)
          ? (parsed.selectedCategory as CategoryFilter)
          : 'All';

      const themePreference: ThemePreference =
        parsed.themePreference === 'auto' ||
        parsed.themePreference === 'light' ||
        parsed.themePreference === 'dark'
          ? parsed.themePreference
          : 'auto';

      const lastSyncedAt =
        typeof parsed.lastSyncedAt === 'string' &&
        !Number.isNaN(new Date(parsed.lastSyncedAt).getTime())
          ? parsed.lastSyncedAt
          : null;

      return {
        subscriptions,
        rates,
        selectedCategory,
        themePreference,
        lastSyncedAt,
      };
    } catch (err) {
      console.error('Failed to load state from localStorage:', err);
      return defaults;
    }
  }

  save(state: PersistedAppState): boolean {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(state));
      return true;
    } catch (err) {
      console.error('Failed to save state to localStorage:', err);
      return false;
    }
  }

  getGoogleClientId(): string {
    const envClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim() ?? '';
    if (envClientId) return envClientId;
    try {
      return localStorage.getItem(this.clientIdKey)?.trim() ?? '';
    } catch {
      return '';
    }
  }

  setGoogleClientId(clientId: string): void {
    try {
      const trimmed = clientId.trim();
      if (trimmed) {
        localStorage.setItem(this.clientIdKey, trimmed);
      } else {
        localStorage.removeItem(this.clientIdKey);
      }
    } catch (err) {
      console.error('Failed to store Google Client ID:', err);
    }
  }
}
