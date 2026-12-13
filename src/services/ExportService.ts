import { DEFAULT_RATES, MAX_IMPORT_BYTES } from '../domain/constants';
import { CurrencyConverter } from '../domain/CurrencyConverter';
import { DateUtils } from '../domain/DateUtils';
import { InputSanitizer } from '../domain/Sanitizer';
import { Subscription } from '../domain/Subscription';
import type { BackupPayload, ExchangeRates } from '../domain/types';

export interface ParsedBackup {
  subscriptions: Subscription[];
  rates: ExchangeRates | null;
  syncedAt: string | null;
}

/**
 * Handles JSON/CSV backups, backup validation/parsing, and .ics calendar reminder generation.
 */
export class ExportService {
  static buildBackupPayload(
    subscriptions: readonly Subscription[],
    rates: ExchangeRates,
    options: { syncSource?: string; syncedAt?: string } = {},
  ): BackupPayload {
    const nowIso = options.syncedAt ?? new Date().toISOString();
    return {
      app: 'Biller',
      tagline: 'Smart Subscription Radar',
      ...(options.syncSource ? { syncSource: options.syncSource } : {}),
      version: 1,
      ...(options.syncedAt ? { syncedAt: nowIso } : { exportedAt: nowIso }),
      rates: { ...rates },
      subscriptions: subscriptions.map((s) => s.toJSON()),
    };
  }

  static parseBackupData(data: unknown, fallbackRates: ExchangeRates = DEFAULT_RATES): ParsedBackup {
    const rawSubs = Array.isArray(data)
      ? data
      : data && typeof data === 'object'
        ? (data as Record<string, unknown>).subscriptions
        : null;

    if (!Array.isArray(rawSubs)) {
      throw new Error('Invalid JSON backup structure');
    }

    const subscriptions = Subscription.sanitizeList(rawSubs);
    let rates: ExchangeRates | null = null;
    let syncedAt: string | null = null;

    if (!Array.isArray(data) && data && typeof data === 'object') {
      const obj = data as Record<string, unknown>;
      if (obj.rates && typeof obj.rates === 'object') {
        rates = CurrencyConverter.sanitizeRates(obj.rates, fallbackRates);
      }
      const rawTimestamp = obj.syncedAt ?? obj.exportedAt;
      if (typeof rawTimestamp === 'string' && !Number.isNaN(new Date(rawTimestamp).getTime())) {
        syncedAt = rawTimestamp;
      }
    }

    return { subscriptions, rates, syncedAt };
  }

  static async readBackupFile(
    file: File,
    fallbackRates: ExchangeRates = DEFAULT_RATES,
  ): Promise<ParsedBackup> {
    if (file.size > MAX_IMPORT_BYTES) {
      throw new Error('File too large (max 1 MB)');
    }
    const text = await file.text();
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new Error('Could not parse JSON file');
    }
    return ExportService.parseBackupData(parsed, fallbackRates);
  }

  static downloadFile(content: string, filename: string, mimeType: string): void {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  static exportJSON(subscriptions: readonly Subscription[], rates: ExchangeRates): void {
    const payload = ExportService.buildBackupPayload(subscriptions, rates);
    ExportService.downloadFile(
      JSON.stringify(payload, null, 2),
      `biller-backup-${DateUtils.toISODateString(new Date())}.json`,
      'application/json',
    );
  }

  static exportCSV(
    subscriptions: readonly Subscription[],
    converter: CurrencyConverter,
  ): void {
    const headers = [
      'Tracker App',
      'Name',
      'Amount',
      'Currency',
      'CAD Equivalent',
      'Monthly CAD',
      'Billing Cycle',
      'Next Renewal',
      'Category',
      'Free Trial',
      'Notes',
    ];

    const rows = subscriptions.map((s) => [
      'Biller',
      s.name,
      s.amount,
      s.currency,
      converter.convertToCAD(s.amount, s.currency).toFixed(2),
      converter.toMonthlyCAD(s).toFixed(2),
      s.cycle,
      s.nextRenewal,
      s.category,
      s.isTrial ? 'Yes' : 'No',
      s.notes || '',
    ]);

    const csvString = [headers, ...rows]
      .map((row) => row.map((cell) => InputSanitizer.csvCell(cell)).join(','))
      .join('\r\n');

    ExportService.downloadFile(
      csvString,
      `biller-export-${DateUtils.toISODateString(new Date())}.csv`,
      'text/csv;charset=utf-8;',
    );
  }

  static generateICSContent(sub: Subscription, converter: CurrencyConverter): string {
    const renewalDate = DateUtils.parseLocalDate(sub.nextRenewal);
    const reminderDate = new Date(
      renewalDate.getFullYear(),
      renewalDate.getMonth(),
      renewalDate.getDate() - 2,
      9,
      0,
      0,
    );

    const pad = (n: number) => String(n).padStart(2, '0');
    const fmt = (dt: Date) =>
      `${dt.getFullYear()}${pad(dt.getMonth() + 1)}${pad(dt.getDate())}T${pad(dt.getHours())}${pad(dt.getMinutes())}00`;

    const dtStart = fmt(reminderDate);
    const dtEnd = fmt(new Date(reminderDate.getTime() + 30 * 60 * 1000));
    const dtStamp = fmt(new Date());

    const cadEquiv = converter.formatCAD(converter.convertToCAD(sub.amount, sub.currency));
    const origStr = converter.formatOriginalCurrency(sub.amount, sub.currency);
    const summary = `${sub.isTrial ? 'Free Trial Ending' : 'Renewal Reminder'}: ${sub.name} (${origStr})`;
    const noteSuffix = sub.notes ? ` Note: ${sub.notes}` : '';
    const description = `${sub.name} (${sub.cycle}) renews on ${sub.nextRenewal} for ${origStr} (~${cadEquiv}).${noteSuffix} Tracked with Biller — Smart Subscription Radar.`;
    const safeUid = String(sub.id).replace(/[^A-Za-z0-9_-]/g, '');

    return [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Biller//Smart Subscription Radar//EN',
      'BEGIN:VEVENT',
      `UID:${safeUid}-${Date.now()}@biller.local`,
      `DTSTAMP:${dtStamp}`,
      `DTSTART:${dtStart}`,
      `DTEND:${dtEnd}`,
      `SUMMARY:${InputSanitizer.escapeICS(summary)}`,
      `DESCRIPTION:${InputSanitizer.escapeICS(description)}`,
      'BEGIN:VALARM',
      'TRIGGER:-PT15M',
      'ACTION:DISPLAY',
      `DESCRIPTION:${InputSanitizer.escapeICS(summary)}`,
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
  }

  static downloadICSReminder(sub: Subscription, converter: CurrencyConverter): void {
    const ics = ExportService.generateICSContent(sub, converter);
    const safeSlug =
      sub.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '') || 'subscription';
    ExportService.downloadFile(
      ics,
      `biller-${safeSlug}-reminder.ics`,
      'text/calendar;charset=utf-8',
    );
  }
}
