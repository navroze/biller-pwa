import React, { useEffect, useState } from 'react';
import { GOOGLE_DRIVE_SYNC_FILENAME } from '../domain/constants';
import { DateUtils } from '../domain/DateUtils';
import type { GoogleUserProfile } from '../domain/types';
import { ModalShell } from './ModalShell';

interface SettingsModalProps {
  isOpen: boolean;
  lastSyncedAt: string | null;
  settingsThemeStatus: string;
  googleClientId: string;
  hasEnvClientId: boolean;
  googleUser: GoogleUserProfile | null;
  isDriveSyncing: boolean;
  driveError: string | null;
  onClose: () => void;
  onSaveGoogleClientId: (clientId: string) => void;
  onSignInGoogle: () => void;
  onSignOutGoogle: () => void;
  onSyncToDrive: () => void;
  onRestoreFromDrive: () => void;
  onResetAutoTheme: () => void;
  onExportJSON: () => void;
  onExportCSV: () => void;
  onImportJSON: (file: File) => void;
  onResetSamples: () => void;
  onClearAll: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  lastSyncedAt,
  settingsThemeStatus,
  googleClientId,
  hasEnvClientId,
  googleUser,
  isDriveSyncing,
  driveError,
  onClose,
  onSaveGoogleClientId,
  onSignInGoogle,
  onSignOutGoogle,
  onSyncToDrive,
  onRestoreFromDrive,
  onResetAutoTheme,
  onExportJSON,
  onExportCSV,
  onImportJSON,
  onResetSamples,
  onClearAll,
}) => {
  const [clientIdDraft, setClientIdDraft] = useState(googleClientId);
  const [showClientConfig, setShowClientConfig] = useState(!googleClientId);

  useEffect(() => {
    if (!isOpen) return;
    setClientIdDraft(googleClientId);
    setShowClientConfig(!googleClientId && !hasEnvClientId);
  }, [isOpen, googleClientId, hasEnvClientId]);

  return (
    <ModalShell isOpen={isOpen} onClose={onClose} maxWidthClass="sm:max-w-md">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-bold tracking-tight">Data &amp; Settings</h3>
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

      <div className="space-y-4">
        {/* Google Drive Sync Card */}
        <div className="p-3.5 rounded-2xl ios-pill-surface space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-sm font-semibold">Google Drive Sync</p>
              <p className="text-[11px] text-[var(--text-secondary)]">
                {DateUtils.formatLastSynced(lastSyncedAt)}
              </p>
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-iosBlue/15 text-iosBlue">
              AppData
            </span>
          </div>

          <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
            Syncs <code className="font-mono">{GOOGLE_DRIVE_SYNC_FILENAME}</code>{' '}
            directly to your signed-in Google account&apos;s private App Data
            folder—no manual Drive folder needed.
          </p>

          {googleUser ? (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl ios-surface">
                <div className="flex items-center gap-2.5 min-w-0">
                  {googleUser.picture ? (
                    <img
                      src={googleUser.picture}
                      alt={googleUser.name}
                      className="w-8 h-8 rounded-full shrink-0 object-cover"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-iosBlue/15 text-iosBlue font-bold text-xs flex items-center justify-center shrink-0">
                      {googleUser.name.slice(0, 1).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate">
                      {googleUser.name}
                    </p>
                    <p className="text-[11px] text-[var(--text-secondary)] truncate">
                      {googleUser.email}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isDriveSyncing}
                  onClick={onSignOutGoogle}
                  className="px-2.5 py-1 rounded-lg ios-pill-surface text-[11px] font-semibold text-[var(--text-secondary)] hover:text-iosRed transition shrink-0 disabled:opacity-50"
                >
                  Sign Out
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={isDriveSyncing}
                  onClick={onSyncToDrive}
                  className="py-2.5 px-3 rounded-xl bg-iosBlue text-white text-xs font-semibold hover:brightness-105 active:scale-[0.99] transition disabled:opacity-60"
                >
                  {isDriveSyncing ? 'Syncing…' : 'Sync to Drive'}
                </button>
                <button
                  type="button"
                  disabled={isDriveSyncing}
                  onClick={onRestoreFromDrive}
                  className="py-2.5 px-3 rounded-xl ios-surface text-iosBlue text-xs font-semibold hover:opacity-85 active:scale-[0.99] transition disabled:opacity-60"
                >
                  Restore from Drive
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              disabled={isDriveSyncing || !googleClientId}
              onClick={onSignInGoogle}
              className="w-full py-2.5 px-3 rounded-xl bg-white dark:bg-neutral-900 border border-[var(--border-hairline)] text-xs font-semibold flex items-center justify-center gap-2 hover:opacity-90 active:scale-[0.99] transition disabled:opacity-50"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              <span>
                {isDriveSyncing ? 'Connecting…' : 'Sign in with Google'}
              </span>
            </button>
          )}

          {driveError && (
            <p className="text-[11px] font-medium text-iosRed bg-iosRed/10 border border-iosRed/25 rounded-xl px-2.5 py-2 leading-relaxed">
              {driveError}
            </p>
          )}

          {!hasEnvClientId && (
            <div className="pt-1 border-t border-[var(--border-hairline)]">
              <button
                type="button"
                onClick={() => setShowClientConfig((v) => !v)}
                className="text-[11px] font-semibold text-iosBlue hover:underline"
              >
                {showClientConfig
                  ? 'Hide OAuth Client ID setup'
                  : googleClientId
                    ? 'Edit Google OAuth Client ID'
                    : 'Configure Google OAuth Client ID'}
              </button>

              {showClientConfig && (
                <div className="mt-2 space-y-2">
                  <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                    Paste your Google Cloud Web OAuth Client ID (or set{' '}
                    <code className="font-mono">VITE_GOOGLE_CLIENT_ID</code> in{' '}
                    <code className="font-mono">.env</code>).
                  </p>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={clientIdDraft}
                      onChange={(e) => setClientIdDraft(e.target.value)}
                      placeholder="1234567890-abc.apps.googleusercontent.com"
                      className="flex-1 min-w-0 px-2.5 py-1.5 rounded-xl ios-surface text-[11px] font-mono focus:outline-none focus:ring-2 focus:ring-iosBlue"
                    />
                    <button
                      type="button"
                      onClick={() => onSaveGoogleClientId(clientIdDraft)}
                      className="px-3 py-1.5 rounded-xl bg-iosBlue text-white text-[11px] font-semibold shrink-0"
                    >
                      Save
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Appearance */}
        <div className="p-3.5 rounded-2xl ios-pill-surface flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold">Appearance Mode</p>
            <p className="text-xs text-[var(--text-secondary)]">
              {settingsThemeStatus}
            </p>
          </div>
          <button
            type="button"
            onClick={onResetAutoTheme}
            className="px-3 py-1.5 rounded-xl ios-surface text-xs font-semibold text-iosBlue"
          >
            Use Auto
          </button>
        </div>

        {/* Export */}
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Export
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onExportJSON}
              className="py-3 px-3.5 rounded-2xl ios-pill-surface text-xs font-semibold hover:opacity-85 flex items-center justify-center gap-1.5"
            >
              <span>Download JSON</span>
            </button>
            <button
              type="button"
              onClick={onExportCSV}
              className="py-3 px-3.5 rounded-2xl ios-pill-surface text-xs font-semibold hover:opacity-85 flex items-center justify-center gap-1.5"
            >
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Restore Backup */}
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Restore Backup
          </p>
          <label className="block w-full py-3 px-4 rounded-2xl border border-dashed border-[var(--border-hairline)] text-center text-xs font-semibold text-iosBlue cursor-pointer hover:bg-iosBlue/5 transition">
            <span>Select JSON Backup File to Restore</span>
            <input
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onImportJSON(file);
                e.target.value = '';
              }}
            />
          </label>
        </div>

        {/* Sample Data */}
        <div className="space-y-2 pt-2 border-t border-[var(--border-hairline)]">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Sample Data
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onResetSamples}
              className="py-2.5 px-3 rounded-2xl ios-pill-surface text-xs font-semibold hover:opacity-85"
            >
              Reset Samples
            </button>
            <button
              type="button"
              onClick={onClearAll}
              className="py-2.5 px-3 rounded-2xl bg-iosRed/15 text-iosRed text-xs font-semibold hover:bg-iosRed/25 transition"
            >
              Clear All
            </button>
          </div>
        </div>
      </div>
    </ModalShell>
  );
};
