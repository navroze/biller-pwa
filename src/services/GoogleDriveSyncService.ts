import { DEFAULT_RATES, GOOGLE_DRIVE_SYNC_FILENAME } from '../domain/constants';
import { Subscription } from '../domain/Subscription';
import type { DriveSyncMetadata, ExchangeRates } from '../domain/types';
import { ExportService, type ParsedBackup } from './ExportService';

interface DriveFileResource {
  id: string;
  name?: string;
  modifiedTime?: string;
}

export class DriveAuthExpiredError extends Error {
  constructor() {
    super('Google Drive session expired. Please sign in again.');
    this.name = 'DriveAuthExpiredError';
  }
}

export interface ICloudSyncProvider {
  uploadSnapshot(
    accessToken: string,
    subscriptions: readonly Subscription[],
    rates: ExchangeRates,
  ): Promise<DriveSyncMetadata>;
  downloadSnapshot(
    accessToken: string,
    fallbackRates?: ExchangeRates,
  ): Promise<{ backup: ParsedBackup; metadata: DriveSyncMetadata } | null>;
}

/**
 * Syncs Biller subscription snapshots to the user's hidden Google Drive `appDataFolder`.
 * No user-visible Drive folder is required and the user's regular Drive files stay untouched.
 */
export class GoogleDriveSyncService implements ICloudSyncProvider {
  private readonly fileName: string;

  constructor(fileName: string = GOOGLE_DRIVE_SYNC_FILENAME) {
    this.fileName = fileName;
  }

  async findSyncFile(accessToken: string): Promise<DriveFileResource | null> {
    const query = encodeURIComponent(`name='${this.fileName}' and trashed=false`);
    const url = `https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&q=${query}&fields=files(id,name,modifiedTime)&pageSize=1`;

    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    this.assertAuthorized(response);
    if (!response.ok) {
      throw await this.buildDriveError('Google Drive lookup failed', response);
    }

    const data = (await response.json()) as { files?: DriveFileResource[] };
    return data.files && data.files.length > 0 ? data.files[0] : null;
  }

  async uploadSnapshot(
    accessToken: string,
    subscriptions: readonly Subscription[],
    rates: ExchangeRates,
  ): Promise<DriveSyncMetadata> {
    const existing = await this.findSyncFile(accessToken);
    const syncedAt = new Date().toISOString();

    const payload = ExportService.buildBackupPayload(subscriptions, rates, {
      syncSource: 'Google Drive appDataFolder',
      syncedAt,
    });

    const metadataPart = existing
      ? { name: this.fileName, mimeType: 'application/json' }
      : {
          name: this.fileName,
          mimeType: 'application/json',
          parents: ['appDataFolder'],
        };

    const boundary = `biller_sync_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const body = [
      `--${boundary}`,
      'Content-Type: application/json; charset=UTF-8',
      '',
      JSON.stringify(metadataPart),
      `--${boundary}`,
      'Content-Type: application/json; charset=UTF-8',
      '',
      JSON.stringify(payload, null, 2),
      `--${boundary}--`,
      '',
    ].join('\r\n');

    const endpoint = existing
      ? `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(existing.id)}?uploadType=multipart&fields=id,modifiedTime`
      : 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,modifiedTime';

    const response = await fetch(endpoint, {
      method: existing ? 'PATCH' : 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body,
    });

    this.assertAuthorized(response);
    if (!response.ok) {
      throw await this.buildDriveError('Google Drive upload failed', response);
    }

    const saved = (await response.json()) as DriveFileResource;
    return {
      fileId: saved.id,
      modifiedTime: saved.modifiedTime ?? syncedAt,
      syncedAt,
      storageLocation: 'appDataFolder',
    };
  }

  async downloadSnapshot(
    accessToken: string,
    fallbackRates: ExchangeRates = DEFAULT_RATES,
  ): Promise<{ backup: ParsedBackup; metadata: DriveSyncMetadata } | null> {
    const existing = await this.findSyncFile(accessToken);
    if (!existing) return null;

    const url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(existing.id)}?alt=media`;
    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    this.assertAuthorized(response);
    if (!response.ok) {
      throw await this.buildDriveError('Google Drive download failed', response);
    }

    const rawJson = (await response.json()) as unknown;
    const backup = ExportService.parseBackupData(rawJson, fallbackRates);

    return {
      backup,
      metadata: {
        fileId: existing.id,
        modifiedTime: existing.modifiedTime ?? null,
        syncedAt: backup.syncedAt ?? existing.modifiedTime ?? new Date().toISOString(),
        storageLocation: 'appDataFolder',
      },
    };
  }

  private assertAuthorized(response: Response): void {
    if (response.status === 401) {
      throw new DriveAuthExpiredError();
    }
  }

  private async buildDriveError(action: string, response: Response): Promise<Error> {
    let reason = '';
    let detail = '';
    try {
      const body = (await response.json()) as {
        error?: { message?: string; errors?: Array<{ reason?: string }> };
      };
      reason = body.error?.errors?.[0]?.reason ?? '';
      detail = body.error?.message ?? '';
    } catch {
      // ignore non-JSON error body
    }

    if (reason === 'accessNotConfigured') {
      return new Error('Enable Google Drive API in Google Cloud Console for this project');
    }
    if (reason === 'insufficientPermissions' || reason === 'insufficientFilePermissions') {
      return new Error('Drive permission missing — sign out and check the Drive access box');
    }

    const suffix = detail ? `: ${detail}` : ` (${response.status})`;
    return new Error(`${action}${suffix}`);
  }
}
