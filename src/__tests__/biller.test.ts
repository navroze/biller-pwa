import { describe, expect, it, vi } from 'vitest';
import { CurrencyConverter } from '../domain/CurrencyConverter';
import { DateUtils } from '../domain/DateUtils';
import { InputSanitizer } from '../domain/Sanitizer';
import { Subscription } from '../domain/Subscription';
import { DEFAULT_RATES } from '../domain/constants';
import { ExportService } from '../services/ExportService';
import {
  DriveAuthExpiredError,
  GoogleDriveSyncService,
} from '../services/GoogleDriveSyncService';

describe('Subscription domain model', () => {
  it('sanitizes malformed raw records safely', () => {
    const seen = new Set<string>();
    const sub = Subscription.fromRaw(
      {
        id: 'bad id with spaces',
        name: '  Netflix\u0000  ',
        amount: -25,
        currency: 'XYZ',
        cycle: 'Daily',
        nextRenewal: '2026-02-31',
        category: 'All',
        icon: '',
        color: 'red',
        isTrial: 'yes',
      },
      0,
      seen,
    );

    expect(sub).not.toBeNull();
    expect(sub!.name).toBe('Netflix');
    expect(sub!.amount).toBe(0);
    expect(sub!.currency).toBe('CAD');
    expect(sub!.cycle).toBe('Monthly');
    expect(sub!.category).toBe('Other');
    expect(sub!.icon).toBe('💳');
    expect(sub!.color).toBe('#0A84FF');
    expect(sub!.isTrial).toBe(false);
  });

  it('computes countdown and urgency correctly', () => {
    const now = new Date(2026, 11, 13, 12, 0, 0);
    const sub = new Subscription({
      id: 's1',
      name: 'Spotify',
      amount: 10,
      currency: 'CAD',
      cycle: 'Monthly',
      nextRenewal: '2026-12-15',
      category: 'Streaming',
      icon: '🎵',
      color: '#30D158',
      isTrial: false,
      notes: '',
    });

    expect(sub.getDaysUntilRenewal(now)).toBe(2);
    expect(sub.getCountdownLabel(now)).toBe('Renews in 2d');
    expect(sub.isUrgent(now)).toBe(true);
    expect(sub.isRemainingThisMonth(now)).toBe(true);
  });

  it('updates immutably via withUpdates', () => {
    const original = Subscription.create({
      name: 'Cloud',
      amount: 5,
      currency: 'USD',
      cycle: 'Monthly',
      nextRenewal: '2026-12-20',
      category: 'Cloud & Storage',
      icon: '☁️',
      color: '#0A84FF',
      isTrial: false,
    });

    const updated = original.withUpdates({ amount: 9.99, isTrial: true });
    expect(updated.id).toBe(original.id);
    expect(updated.amount).toBe(9.99);
    expect(updated.isTrial).toBe(true);
    expect(original.amount).toBe(5);
  });
});

describe('CurrencyConverter', () => {
  it('normalizes weekly, monthly, quarterly, and yearly cycles to CAD', () => {
    const converter = new CurrencyConverter({
      CAD: 1,
      USD: 1.5,
      EUR: 1.6,
      INR: 0.02,
    });

    const weekly = new Subscription({
      id: 'w1',
      name: 'Weekly Plan',
      amount: 10,
      currency: 'CAD',
      cycle: 'Weekly',
      nextRenewal: '2026-12-20',
      category: 'Other',
      icon: '💳',
      color: '#0A84FF',
      isTrial: false,
      notes: '',
    });

    const yearlyUSD = new Subscription({
      id: 'y1',
      name: 'Annual USD',
      amount: 120,
      currency: 'USD',
      cycle: 'Yearly',
      nextRenewal: '2026-12-20',
      category: 'Software',
      icon: '🤖',
      color: '#30D158',
      isTrial: false,
      notes: '',
    });

    expect(converter.toYearlyCAD(weekly)).toBeCloseTo(520);
    expect(converter.toMonthlyCAD(weekly)).toBeCloseTo((10 * 52) / 12);
    expect(converter.convertToCAD(yearlyUSD.amount, yearlyUSD.currency)).toBeCloseTo(180);
    expect(converter.toMonthlyCAD(yearlyUSD)).toBeCloseTo(15);
  });

  it('calculates portfolio rollup including remaining renewals this month', () => {
    const converter = new CurrencyConverter(DEFAULT_RATES);
    const now = new Date(2026, 11, 13, 12, 0, 0);
    const subs = [
      new Subscription({
        id: '1',
        name: 'Due Soon',
        amount: 20,
        currency: 'CAD',
        cycle: 'Monthly',
        nextRenewal: '2026-12-20',
        category: 'Streaming',
        icon: '🎬',
        color: '#0A84FF',
        isTrial: true,
        notes: '',
      }),
      new Subscription({
        id: '2',
        name: 'Next Month',
        amount: 10,
        currency: 'USD',
        cycle: 'Monthly',
        nextRenewal: '2027-01-05',
        category: 'Software',
        icon: '🤖',
        color: '#30D158',
        isTrial: false,
        notes: '',
      }),
    ];

    const rollup = converter.calculateRollup(subs, now);
    expect(rollup.remainingCount).toBe(1);
    expect(rollup.remainingThisMonth).toBeCloseTo(20);
    expect(rollup.trialCount).toBe(1);
    expect(rollup.usedCurrencies).toEqual(['CAD', 'USD']);
  });
});

describe('InputSanitizer & DateUtils', () => {
  it('neutralises spreadsheet formula injection in CSV cells', () => {
    expect(InputSanitizer.csvCell('=SUM(A1:A2)')).toBe('"\'=SUM(A1:A2)"');
    expect(InputSanitizer.csvCell('+cmd')).toBe('"\'+cmd"');
    expect(InputSanitizer.csvCell('Netflix "4K"')).toBe('"Netflix ""4K"""');
  });

  it('validates leap-year and invalid calendar dates', () => {
    expect(DateUtils.isValidISODate('2024-02-29')).toBe(true);
    expect(DateUtils.isValidISODate('2025-02-29')).toBe(false);
    expect(DateUtils.isValidISODate('2026-12-13')).toBe(true);
  });
});

describe('ExportService', () => {
  it('generates valid ICS reminder content 2 days before renewal', () => {
    const converter = new CurrencyConverter(DEFAULT_RATES);
    const sub = new Subscription({
      id: 'ics-1',
      name: 'Netflix',
      amount: 16.49,
      currency: 'CAD',
      cycle: 'Monthly',
      nextRenewal: '2026-12-20',
      category: 'Streaming',
      icon: '🎬',
      color: '#FF453A',
      isTrial: false,
      notes: 'Family plan',
    });

    const ics = ExportService.generateICSContent(sub, converter);
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('DTSTART:20261218T090000');
    expect(ics).toContain('SUMMARY:Renewal Reminder: Netflix');
    expect(ics).toContain('END:VCALENDAR');
  });
});

describe('GoogleDriveSyncService', () => {
  it('uploads to appDataFolder via POST when no existing file exists', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ files: [] }), { status: 200 }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ id: 'drive-file-123', modifiedTime: '2026-12-13T16:00:00Z' }),
          { status: 200 },
        ),
      );

    vi.stubGlobal('fetch', fetchMock);
    const service = new GoogleDriveSyncService();
    const meta = await service.uploadSnapshot(
      'token-abc',
      Subscription.getSamples(),
      DEFAULT_RATES,
    );

    expect(meta.fileId).toBe('drive-file-123');
    expect(meta.storageLocation).toBe('appDataFolder');
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[0][0]).toContain('spaces=appDataFolder');
    expect(fetchMock.mock.calls[1][1]?.method).toBe('POST');
    expect(String(fetchMock.mock.calls[1][1]?.body)).toContain('"parents":["appDataFolder"]');

    vi.unstubAllGlobals();
  });

  it('throws DriveAuthExpiredError on HTTP 401', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response('Unauthorized', { status: 401 }));
    vi.stubGlobal('fetch', fetchMock);

    const service = new GoogleDriveSyncService();
    await expect(service.findSyncFile('expired-token')).rejects.toBeInstanceOf(
      DriveAuthExpiredError,
    );

    vi.unstubAllGlobals();
  });

  it('surfaces helpful message when Google Drive API is not enabled (403 accessNotConfigured)', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          error: {
            code: 403,
            message: 'Google Drive API has not been used in project...',
            errors: [{ reason: 'accessNotConfigured' }],
          },
        }),
        { status: 403 },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    const service = new GoogleDriveSyncService();
    await expect(service.findSyncFile('token')).rejects.toThrow(
      'Enable Google Drive API in Google Cloud Console for this project',
    );

    vi.unstubAllGlobals();
  });
});
