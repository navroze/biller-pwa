import type { GoogleAuthSession, GoogleUserProfile } from '../domain/types';

interface GoogleTokenResponse {
  access_token?: string;
  expires_in?: number;
  error?: string;
  error_description?: string;
}

interface GoogleTokenClient {
  requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
}

interface GoogleAccountsOAuth2 {
  initTokenClient: (config: {
    client_id: string;
    scope: string;
    callback: (response: GoogleTokenResponse) => void;
    error_callback?: (error: { type?: string; message?: string }) => void;
  }) => GoogleTokenClient;
  revoke: (token: string, done?: () => void) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: GoogleAccountsOAuth2;
      };
    };
  }
}

const GIS_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';
const DRIVE_APPDATA_SCOPES = [
  'https://www.googleapis.com/auth/drive.appdata',
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/userinfo.profile',
].join(' ');

export class GoogleAuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'GoogleAuthError';
  }
}

/**
 * Handles client-side Google OAuth 2.0 via Google Identity Services (GIS).
 * Requires no backend server; obtains short-lived Drive appDataFolder access tokens in browser memory.
 */
export class GoogleAuthService {
  private scriptLoadPromise: Promise<void> | null = null;
  private session: GoogleAuthSession | null = null;

  getSession(): GoogleAuthSession | null {
    if (!this.session) return null;
    if (Date.now() >= this.session.expiresAt - 30_000) {
      return null;
    }
    return this.session;
  }

  hasValidToken(): boolean {
    return this.getSession() !== null;
  }

  clearSession(): void {
    this.session = null;
  }

  async ensureScriptLoaded(): Promise<void> {
    if (window.google?.accounts?.oauth2) return;
    if (this.scriptLoadPromise) return this.scriptLoadPromise;

    this.scriptLoadPromise = new Promise<void>((resolve, reject) => {
      const existing = document.querySelector<HTMLScriptElement>(
        `script[src="${GIS_SCRIPT_SRC}"]`,
      );
      if (existing) {
        existing.addEventListener('load', () => resolve(), { once: true });
        existing.addEventListener(
          'error',
          () => reject(new GoogleAuthError('Failed to load Google Identity Services script')),
          { once: true },
        );
        return;
      }

      const script = document.createElement('script');
      script.src = GIS_SCRIPT_SRC;
      script.async = true;
      script.defer = true;
      script.onload = () => resolve();
      script.onerror = () => {
        this.scriptLoadPromise = null;
        reject(
          new GoogleAuthError(
            'Could not load Google Sign-In. Check your internet connection or ad blocker.',
          ),
        );
      };
      document.head.appendChild(script);
    });

    return this.scriptLoadPromise;
  }

  async signIn(clientId: string, interactivePrompt: 'select_account' | 'consent' | '' = 'select_account'): Promise<GoogleAuthSession> {
    const trimmedId = clientId.trim();
    if (!trimmedId) {
      throw new GoogleAuthError('Google OAuth Client ID is required before signing in.');
    }

    await this.ensureScriptLoaded();

    const oauth2 = window.google?.accounts?.oauth2;
    if (!oauth2) {
      throw new GoogleAuthError('Google Identity Services failed to initialize.');
    }

    const tokenResponse = await new Promise<GoogleTokenResponse>((resolve, reject) => {
      const tokenClient = oauth2.initTokenClient({
        client_id: trimmedId,
        scope: DRIVE_APPDATA_SCOPES,
        callback: (resp) => {
          if (resp.error || !resp.access_token) {
            reject(
              new GoogleAuthError(
                resp.error_description || resp.error || 'Google sign-in was cancelled.',
              ),
            );
            return;
          }
          resolve(resp);
        },
        error_callback: (err) => {
          reject(
            new GoogleAuthError(
              err.message || 'Google sign-in popup was closed or blocked.',
            ),
          );
        },
      });

      tokenClient.requestAccessToken({ prompt: interactivePrompt });
    });

    const accessToken = tokenResponse.access_token!;
    const expiresInSec = Number(tokenResponse.expires_in) || 3600;
    const user = await this.fetchUserProfile(accessToken);

    this.session = {
      accessToken,
      expiresAt: Date.now() + expiresInSec * 1000,
      user,
    };

    return this.session;
  }

  async signOut(): Promise<void> {
    const token = this.session?.accessToken;
    this.session = null;
    if (token && window.google?.accounts?.oauth2) {
      await new Promise<void>((resolve) => {
        window.google!.accounts!.oauth2!.revoke(token, () => resolve());
      });
    }
  }

  private async fetchUserProfile(accessToken: string): Promise<GoogleUserProfile> {
    const response = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    if (!response.ok) {
      throw new GoogleAuthError('Signed in, but could not load Google account profile.');
    }

    const data = (await response.json()) as Record<string, unknown>;
    return {
      email: typeof data.email === 'string' ? data.email : 'Google Account',
      name:
        typeof data.name === 'string' && data.name
          ? data.name
          : typeof data.email === 'string'
            ? data.email
            : 'Google User',
      picture: typeof data.picture === 'string' ? data.picture : undefined,
    };
  }
}
