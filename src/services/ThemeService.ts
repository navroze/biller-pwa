import type { ThemePreference } from '../domain/types';

/**
 * Manages Light/Dark/Auto theme resolution against system preferences and DOM class toggling.
 */
export class ThemeService {
  private readonly mediaQuery: MediaQueryList;

  constructor() {
    this.mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
  }

  isEffectiveDark(preference: ThemePreference): boolean {
    if (preference === 'dark') return true;
    if (preference === 'light') return false;
    return this.mediaQuery.matches;
  }

  applyToDocument(preference: ThemePreference): boolean {
    const dark = this.isEffectiveDark(preference);
    document.documentElement.classList.toggle('dark', dark);
    return dark;
  }

  getHeaderSubtitle(preference: ThemePreference): string {
    const dark = this.isEffectiveDark(preference);
    if (preference === 'auto') {
      return `Smart Subscription Radar • Auto (${dark ? 'Dark' : 'Light'})`;
    }
    return `Smart Subscription Radar • ${preference === 'dark' ? 'Dark Mode' : 'Light Mode'}`;
  }

  getSettingsStatusLabel(preference: ThemePreference): string {
    const dark = this.isEffectiveDark(preference);
    if (preference === 'auto') {
      return `Auto (System: ${dark ? 'Dark' : 'Light'})`;
    }
    return `Manual ${preference === 'dark' ? 'Dark Mode' : 'Light Mode'}`;
  }

  subscribeSystemChange(listener: () => void): () => void {
    this.mediaQuery.addEventListener('change', listener);
    return () => this.mediaQuery.removeEventListener('change', listener);
  }
}
