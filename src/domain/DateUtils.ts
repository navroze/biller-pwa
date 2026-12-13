/**
 * Pure date formatting, parsing, and renewal-countdown utilities.
 * All local calendar dates are normalized to noon (12:00) to avoid DST off-by-one shifts.
 */
export class DateUtils {
  static toISODateString(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  static daysFromNowISO(offsetDays: number): string {
    const date = new Date();
    date.setHours(12, 0, 0, 0);
    date.setDate(date.getDate() + offsetDays);
    return DateUtils.toISODateString(date);
  }

  static isValidISODate(value: unknown): value is string {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return false;
    }
    const [year, month, day] = value.split('-').map(Number);
    if (year < 1970 || year > 2200) return false;
    const dt = new Date(year, month - 1, day);
    return (
      dt.getFullYear() === year &&
      dt.getMonth() === month - 1 &&
      dt.getDate() === day
    );
  }

  static parseLocalDate(isoStr: string): Date {
    if (!DateUtils.isValidISODate(isoStr)) {
      return new Date();
    }
    const [year, month, day] = isoStr.split('-').map(Number);
    return new Date(year, month - 1, day, 12, 0, 0);
  }

  static getDaysUntil(isoDate: string, now: Date = new Date()): number {
    const target = DateUtils.parseLocalDate(isoDate);
    const todayNoon = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0);
    return Math.round((target.getTime() - todayNoon.getTime()) / 86_400_000);
  }

  static formatCountdown(days: number, isTrial: boolean): string {
    const prefix = isTrial ? 'Trial ends ' : 'Renews ';
    if (days < 0) return `${Math.abs(days)}d overdue`;
    if (days === 0) return isTrial ? 'Trial ends today' : 'Renews today';
    if (days === 1) return `${prefix}tomorrow`;
    return `${prefix}in ${days}d`;
  }

  static formatFriendlyDate(isoDate: string): string {
    return DateUtils.parseLocalDate(isoDate).toLocaleDateString('en-CA', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }

  static isRemainingThisMonth(isoDate: string, now: Date = new Date()): boolean {
    const target = DateUtils.parseLocalDate(isoDate);
    return (
      target.getFullYear() === now.getFullYear() &&
      target.getMonth() === now.getMonth() &&
      target.getDate() >= now.getDate()
    );
  }

  static formatLastSynced(isoString: string | null): string {
    if (!isoString) return 'Last synced: Never';
    const dt = new Date(isoString);
    if (Number.isNaN(dt.getTime())) return 'Last synced: Never';
    return (
      'Last synced: ' +
      dt.toLocaleString('en-CA', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    );
  }
}
