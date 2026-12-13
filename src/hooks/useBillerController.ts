import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_RATES, MAX_SUBSCRIPTIONS } from '../domain/constants';
import { CurrencyConverter } from '../domain/CurrencyConverter';
import { DateUtils } from '../domain/DateUtils';
import { Subscription } from '../domain/Subscription';
import type {
  CategoryFilter,
  ExchangeRates,
  GoogleUserProfile,
  SubscriptionInput,
  ThemePreference,
} from '../domain/types';
import { ExportService } from '../services/ExportService';
import { GoogleAuthError, GoogleAuthService } from '../services/GoogleAuthService';
import {
  DriveAuthExpiredError,
  GoogleDriveSyncService,
} from '../services/GoogleDriveSyncService';
import { LocalStorageRepository } from '../services/StorageService';
import { ThemeService } from '../services/ThemeService';

export type ActiveModal = 'sub' | 'fx' | 'settings' | 'delete' | null;

export function useBillerController() {
  const storageRef = useRef(new LocalStorageRepository());
  const themeRef = useRef(new ThemeService());
  const googleAuthRef = useRef(new GoogleAuthService());
  const driveSyncRef = useRef(new GoogleDriveSyncService());

  const initial = useMemo(() => storageRef.current.load(), []);

  const [subscriptions, setSubscriptions] = useState<Subscription[]>(() =>
    initial.subscriptions.map((props) => new Subscription(props)),
  );
  const [rates, setRates] = useState<ExchangeRates>(() => initial.rates);
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>(
    () => initial.selectedCategory,
  );
  const [themePreference, setThemePreference] = useState<ThemePreference>(
    () => initial.themePreference,
  );
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(
    () => initial.lastSyncedAt,
  );

  const [googleClientId, setGoogleClientIdState] = useState<string>(() =>
    storageRef.current.getGoogleClientId(),
  );
  const [googleUser, setGoogleUser] = useState<GoogleUserProfile | null>(null);
  const [isDriveSyncing, setIsDriveSyncing] = useState(false);
  const [driveError, setDriveError] = useState<string | null>(null);

  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [editingSub, setEditingSub] = useState<Subscription | null>(null);
  const [pendingDeleteSub, setPendingDeleteSub] = useState<Subscription | null>(null);

  const [loaderText, setLoaderText] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [, setSystemDarkTick] = useState(0);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2600);
  }, []);

  // Persist state whenever domain state changes
  useEffect(() => {
    const ok = storageRef.current.save({
      subscriptions: subscriptions.map((s) => s.toJSON()),
      rates,
      selectedCategory,
      themePreference,
      lastSyncedAt,
    });
    if (!ok) {
      showToast('Storage full or unavailable');
    }
  }, [subscriptions, rates, selectedCategory, themePreference, lastSyncedAt, showToast]);

  // Apply theme & listen for OS color-scheme changes
  useEffect(() => {
    themeRef.current.applyToDocument(themePreference);
  }, [themePreference]);

  useEffect(() => {
    return themeRef.current.subscribeSystemChange(() => {
      if (themePreference === 'auto') {
        themeRef.current.applyToDocument('auto');
        setSystemDarkTick((n) => n + 1);
      }
    });
  }, [themePreference]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const converter = useMemo(() => new CurrencyConverter(rates), [rates]);
  const rollup = useMemo(
    () => converter.calculateRollup(subscriptions),
    [converter, subscriptions],
  );

  const filteredSubscriptions = useMemo(() => {
    return subscriptions
      .filter(
        (sub) => selectedCategory === 'All' || sub.category === selectedCategory,
      )
      .slice()
      .sort(
        (a, b) =>
          DateUtils.parseLocalDate(a.nextRenewal).getTime() -
          DateUtils.parseLocalDate(b.nextRenewal).getTime(),
      );
  }, [subscriptions, selectedCategory]);

  const isDark = themeRef.current.isEffectiveDark(themePreference);
  const headerSubtitle = themeRef.current.getHeaderSubtitle(themePreference);
  const settingsThemeStatus = themeRef.current.getSettingsStatusLabel(themePreference);

  const toggleTheme = useCallback(() => {
    const next: ThemePreference = themeRef.current.isEffectiveDark(themePreference)
      ? 'light'
      : 'dark';
    setThemePreference(next);
    showToast(next === 'dark' ? 'Switched to Dark Mode' : 'Switched to Light Mode');
  }, [themePreference, showToast]);

  const resetAutoTheme = useCallback(() => {
    setThemePreference('auto');
    showToast('Theme set to automatic');
  }, [showToast]);

  const openAddModal = useCallback(() => {
    setEditingSub(null);
    setActiveModal('sub');
  }, []);

  const openEditModal = useCallback((sub: Subscription) => {
    setEditingSub(sub);
    setActiveModal('sub');
  }, []);

  const openDeleteModal = useCallback((sub: Subscription) => {
    setPendingDeleteSub(sub);
    setActiveModal('delete');
  }, []);

  const closeModal = useCallback(() => {
    setActiveModal(null);
    setEditingSub(null);
    setPendingDeleteSub(null);
  }, []);

  const saveSubscription = useCallback(
    (input: SubscriptionInput, existingId?: string): boolean => {
      if (existingId) {
        setSubscriptions((prev) =>
          prev.map((sub) => (sub.id === existingId ? sub.withUpdates(input) : sub)),
        );
        showToast(`Updated ${input.name}`);
      } else {
        if (subscriptions.length >= MAX_SUBSCRIPTIONS) {
          showToast('Subscription limit reached');
          return false;
        }
        const created = Subscription.create(input);
        setSubscriptions((prev) => [...prev, created]);
        showToast(`Added ${created.name}`);
      }
      closeModal();
      return true;
    },
    [subscriptions.length, closeModal, showToast],
  );

  const confirmDeleteSubscription = useCallback(() => {
    if (!pendingDeleteSub) return;
    const targetName = pendingDeleteSub.name;
    const targetId = pendingDeleteSub.id;
    setSubscriptions((prev) => prev.filter((s) => s.id !== targetId));
    closeModal();
    showToast(`Removed ${targetName}`);
  }, [pendingDeleteSub, closeModal, showToast]);

  const saveRates = useCallback(
    (nextRates: ExchangeRates) => {
      setRates(CurrencyConverter.sanitizeRates(nextRates, DEFAULT_RATES));
      closeModal();
      showToast('CAD exchange rates updated');
    },
    [closeModal, showToast],
  );

  const downloadICSReminder = useCallback(
    (sub: Subscription) => {
      try {
        ExportService.downloadICSReminder(sub, converter);
        showToast(`.ics reminder set 2d before ${sub.name}`);
      } catch (err) {
        console.error('ICS generation failed:', err);
        showToast('Could not create calendar reminder');
      }
    },
    [converter, showToast],
  );

  const exportJSON = useCallback(() => {
    ExportService.exportJSON(subscriptions, rates);
    showToast('Biller JSON backup downloaded');
  }, [subscriptions, rates, showToast]);

  const exportCSV = useCallback(() => {
    ExportService.exportCSV(subscriptions, converter);
    showToast('Biller CSV exported');
  }, [subscriptions, converter, showToast]);

  const importBackupFile = useCallback(
    async (file: File) => {
      setLoaderText('Importing…');
      try {
        const parsed = await ExportService.readBackupFile(file, rates);
        setLoaderText(null);
        const ok = window.confirm(
          `Replace your ${subscriptions.length} current subscription(s) with ${parsed.subscriptions.length} from this file?\n\nThis cannot be undone.`,
        );
        if (!ok) {
          showToast('Import cancelled');
          return;
        }
        setSubscriptions(parsed.subscriptions);
        if (parsed.rates) setRates(parsed.rates);
        setLastSyncedAt(new Date().toISOString());
        closeModal();
        showToast(`Imported ${parsed.subscriptions.length} subscriptions`);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Could not import JSON file';
        showToast(msg);
      } finally {
        setLoaderText(null);
      }
    },
    [rates, subscriptions.length, closeModal, showToast],
  );

  const resetSamples = useCallback(() => {
    if (!window.confirm('Replace all current subscriptions with the sample data?')) return;
    setSubscriptions(Subscription.getSamples());
    setSelectedCategory('All');
    closeModal();
    showToast('Sample CAD, USD & INR subscriptions restored');
  }, [closeModal, showToast]);

  const clearAllSubscriptions = useCallback(() => {
    if (!window.confirm('Delete ALL subscriptions? This cannot be undone.')) return;
    setSubscriptions([]);
    closeModal();
    showToast('All subscriptions cleared');
  }, [closeModal, showToast]);

  // ---------- Google OAuth & Google Drive Sync ----------
  const hasEnvClientId = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim());

  const saveGoogleClientId = useCallback(
    (clientId: string) => {
      const trimmed = clientId.trim();
      storageRef.current.setGoogleClientId(trimmed);
      setGoogleClientIdState(trimmed);
      showToast(trimmed ? 'Google Client ID saved' : 'Google Client ID cleared');
    },
    [showToast],
  );

  const ensureAccessToken = useCallback(async (): Promise<string> => {
    const existingSession = googleAuthRef.current.getSession();
    if (existingSession) {
      setGoogleUser(existingSession.user);
      return existingSession.accessToken;
    }
    const session = await googleAuthRef.current.signIn(googleClientId);
    setGoogleUser(session.user);
    return session.accessToken;
  }, [googleClientId]);

  const signInGoogle = useCallback(async () => {
    if (!googleClientId) {
      showToast('Enter your Google OAuth Client ID first');
      return;
    }
    setIsDriveSyncing(true);
    setDriveError(null);
    try {
      const session = await googleAuthRef.current.signIn(googleClientId);
      setGoogleUser(session.user);
      showToast(`Signed in as ${session.user.email}`);
    } catch (err) {
      const msg =
        err instanceof GoogleAuthError ? err.message : 'Google sign-in failed';
      setDriveError(msg);
      showToast(msg);
    } finally {
      setIsDriveSyncing(false);
    }
  }, [googleClientId, showToast]);

  const signOutGoogle = useCallback(async () => {
    setIsDriveSyncing(true);
    setDriveError(null);
    try {
      await googleAuthRef.current.signOut();
      setGoogleUser(null);
      showToast('Signed out of Google');
    } finally {
      setIsDriveSyncing(false);
    }
  }, [showToast]);

  const syncToGoogleDrive = useCallback(async () => {
    if (!googleClientId) {
      showToast('Configure your Google OAuth Client ID first');
      return;
    }
    setIsDriveSyncing(true);
    setDriveError(null);
    try {
      let token = await ensureAccessToken();
      let meta;
      try {
        meta = await driveSyncRef.current.uploadSnapshot(token, subscriptions, rates);
      } catch (err) {
        if (err instanceof DriveAuthExpiredError) {
          googleAuthRef.current.clearSession();
          token = await ensureAccessToken();
          meta = await driveSyncRef.current.uploadSnapshot(token, subscriptions, rates);
        } else {
          throw err;
        }
      }
      setLastSyncedAt(meta.syncedAt);
      showToast('Synced subscriptions to Google Drive');
    } catch (err) {
      console.error('Google Drive upload failed:', err);
      const msg =
        err instanceof Error ? err.message : 'Could not sync to Google Drive';
      setDriveError(msg);
      showToast(msg);
    } finally {
      setIsDriveSyncing(false);
    }
  }, [googleClientId, ensureAccessToken, subscriptions, rates, showToast]);

  const restoreFromGoogleDrive = useCallback(async () => {
    if (!googleClientId) {
      showToast('Configure your Google OAuth Client ID first');
      return;
    }
    setIsDriveSyncing(true);
    setDriveError(null);
    try {
      let token = await ensureAccessToken();
      let result;
      try {
        result = await driveSyncRef.current.downloadSnapshot(token, rates);
      } catch (err) {
        if (err instanceof DriveAuthExpiredError) {
          googleAuthRef.current.clearSession();
          token = await ensureAccessToken();
          result = await driveSyncRef.current.downloadSnapshot(token, rates);
        } else {
          throw err;
        }
      }

      if (!result) {
        showToast('No Biller backup found in Google Drive yet');
        return;
      }

      const ok = window.confirm(
        `Replace your ${subscriptions.length} local subscription(s) with ${result.backup.subscriptions.length} from Google Drive (${DateUtils.formatLastSynced(result.metadata.syncedAt).replace('Last synced: ', '')})?`,
      );
      if (!ok) {
        showToast('Google Drive restore cancelled');
        return;
      }

      setSubscriptions(result.backup.subscriptions);
      if (result.backup.rates) {
        setRates(result.backup.rates);
      }
      setLastSyncedAt(result.metadata.syncedAt);
      closeModal();
      showToast(
        `Restored ${result.backup.subscriptions.length} subscriptions from Drive`,
      );
    } catch (err) {
      console.error('Google Drive download failed:', err);
      const msg =
        err instanceof Error ? err.message : 'Could not restore from Google Drive';
      setDriveError(msg);
      showToast(msg);
    } finally {
      setIsDriveSyncing(false);
    }
  }, [
    googleClientId,
    ensureAccessToken,
    rates,
    subscriptions.length,
    closeModal,
    showToast,
  ]);

  return {
    subscriptions,
    filteredSubscriptions,
    rates,
    converter,
    rollup,
    selectedCategory,
    setSelectedCategory,
    themePreference,
    isDark,
    headerSubtitle,
    settingsThemeStatus,
    lastSyncedAt,
    googleClientId,
    hasEnvClientId,
    googleUser,
    isDriveSyncing,
    driveError,
    activeModal,
    setActiveModal,
    editingSub,
    pendingDeleteSub,
    loaderText,
    toastMessage,
    toggleTheme,
    resetAutoTheme,
    openAddModal,
    openEditModal,
    openDeleteModal,
    closeModal,
    saveSubscription,
    confirmDeleteSubscription,
    saveRates,
    downloadICSReminder,
    exportJSON,
    exportCSV,
    importBackupFile,
    resetSamples,
    clearAllSubscriptions,
    saveGoogleClientId,
    signInGoogle,
    signOutGoogle,
    syncToGoogleDrive,
    restoreFromGoogleDrive,
  };
}
