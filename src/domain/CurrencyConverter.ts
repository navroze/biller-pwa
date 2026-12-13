import { CURRENCY_META, DEFAULT_RATES } from './constants';
import type { Subscription } from './Subscription';
import type { CurrencyCode, ExchangeRates, RollupSummary } from './types';

/**
 * Encapsulates multi-currency conversion, formatting, and portfolio rollup math
 * normalized into CAD.
 */
export class CurrencyConverter {
  readonly rates: ExchangeRates;

  constructor(rates: Partial<ExchangeRates> = DEFAULT_RATES) {
    this.rates = CurrencyConverter.sanitizeRates(rates, DEFAULT_RATES);
  }

  convertToCAD(amount: number, currency: CurrencyCode): number {
    const num = Number(amount) || 0;
    const rate = this.rates[currency] ?? 1;
    return num * rate;
  }

  toMonthlyCAD(sub: Pick<Subscription, 'amount' | 'currency' | 'cycle'>): number {
    const cad = this.convertToCAD(sub.amount, sub.currency);
    switch (sub.cycle) {
      case 'Weekly':
        return (cad * 52) / 12;
      case 'Quarterly':
        return cad / 3;
      case 'Yearly':
        return cad / 12;
      case 'Monthly':
      default:
        return cad;
    }
  }

  toYearlyCAD(sub: Pick<Subscription, 'amount' | 'currency' | 'cycle'>): number {
    const cad = this.convertToCAD(sub.amount, sub.currency);
    switch (sub.cycle) {
      case 'Weekly':
        return cad * 52;
      case 'Quarterly':
        return cad * 4;
      case 'Yearly':
        return cad;
      case 'Monthly':
      default:
        return cad * 12;
    }
  }

  formatCAD(val: number): string {
    return (
      'CA$' +
      (Number(val) || 0).toLocaleString('en-CA', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })
    );
  }

  formatOriginalCurrency(amount: number, currency: CurrencyCode): string {
    const meta = CURRENCY_META[currency] || { symbol: `${currency} `, label: currency };
    const num = Number(amount) || 0;
    const formatted =
      num % 1 === 0 && currency === 'INR'
        ? num.toLocaleString('en-IN')
        : num.toLocaleString('en-CA', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          });
    return `${meta.symbol}${formatted} ${currency}`;
  }

  calculateRollup(subscriptions: readonly Subscription[], now: Date = new Date()): RollupSummary {
    let monthlyTotal = 0;
    let yearlyTotal = 0;
    let remainingThisMonth = 0;
    let remainingCount = 0;
    let trialCount = 0;
    const usedCurrencies = new Set<CurrencyCode>(['CAD']);

    for (const sub of subscriptions) {
      monthlyTotal += this.toMonthlyCAD(sub);
      yearlyTotal += this.toYearlyCAD(sub);
      usedCurrencies.add(sub.currency);
      if (sub.isTrial) trialCount += 1;
      if (sub.isRemainingThisMonth(now)) {
        remainingThisMonth += this.convertToCAD(sub.amount, sub.currency);
        remainingCount += 1;
      }
    }

    return {
      monthlyTotal,
      yearlyTotal,
      remainingThisMonth,
      remainingCount,
      trialCount,
      usedCurrencies: Array.from(usedCurrencies),
    };
  }

  static sanitizeRates(
    raw: unknown,
    fallback: ExchangeRates = DEFAULT_RATES,
  ): ExchangeRates {
    const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
    const pick = (value: unknown, fb: number): number => {
      const n = Number(value);
      return Number.isFinite(n) && n > 0 && n <= 1e6 ? n : fb;
    };

    return {
      CAD: 1,
      USD: pick(obj.USD, fallback.USD),
      EUR: pick(obj.EUR, fallback.EUR),
      INR: pick(obj.INR, fallback.INR),
    };
  }
}
