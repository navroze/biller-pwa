import {
  CURRENCIES,
  CYCLES,
  MAX_SUBSCRIPTIONS,
  SUBSCRIPTION_CATEGORIES,
} from './constants';
import { DateUtils } from './DateUtils';
import { InputSanitizer } from './Sanitizer';
import type {
  BillingCycle,
  CurrencyCode,
  SubscriptionCategory,
  SubscriptionInput,
  SubscriptionProps,
} from './types';

/**
 * Domain Entity representing a tracked recurring subscription.
 * Enforces invariant validation and exposes renewal/urgency behaviors.
 */
export class Subscription implements SubscriptionProps {
  readonly id: string;
  readonly name: string;
  readonly amount: number;
  readonly currency: CurrencyCode;
  readonly cycle: BillingCycle;
  readonly nextRenewal: string;
  readonly category: SubscriptionCategory;
  readonly icon: string;
  readonly color: string;
  readonly isTrial: boolean;
  readonly notes: string;

  constructor(props: SubscriptionProps) {
    this.id = props.id;
    this.name = props.name;
    this.amount = props.amount;
    this.currency = props.currency;
    this.cycle = props.cycle;
    this.nextRenewal = props.nextRenewal;
    this.category = props.category;
    this.icon = props.icon;
    this.color = props.color;
    this.isTrial = props.isTrial;
    this.notes = props.notes;
  }

  getDaysUntilRenewal(now: Date = new Date()): number {
    return DateUtils.getDaysUntil(this.nextRenewal, now);
  }

  getCountdownLabel(now: Date = new Date()): string {
    return DateUtils.formatCountdown(this.getDaysUntilRenewal(now), this.isTrial);
  }

  isUrgent(now: Date = new Date()): boolean {
    const days = this.getDaysUntilRenewal(now);
    return this.isTrial || (days >= 0 && days <= 3);
  }

  isRemainingThisMonth(now: Date = new Date()): boolean {
    return DateUtils.isRemainingThisMonth(this.nextRenewal, now);
  }

  getFriendlyRenewalDate(): string {
    return DateUtils.formatFriendlyDate(this.nextRenewal);
  }

  withUpdates(updates: Partial<SubscriptionInput>): Subscription {
    return new Subscription({
      id: this.id,
      name:
        updates.name !== undefined
          ? InputSanitizer.sanitizeText(updates.name, this.name, 80)
          : this.name,
      amount:
        updates.amount !== undefined &&
        Number.isFinite(updates.amount) &&
        updates.amount >= 0 &&
        updates.amount <= 1e6
          ? updates.amount
          : this.amount,
      currency:
        updates.currency && CURRENCIES.includes(updates.currency)
          ? updates.currency
          : this.currency,
      cycle:
        updates.cycle && CYCLES.includes(updates.cycle)
          ? updates.cycle
          : this.cycle,
      nextRenewal:
        updates.nextRenewal && DateUtils.isValidISODate(updates.nextRenewal)
          ? updates.nextRenewal
          : this.nextRenewal,
      category:
        updates.category && SUBSCRIPTION_CATEGORIES.includes(updates.category)
          ? updates.category
          : this.category,
      icon:
        updates.icon !== undefined
          ? InputSanitizer.sanitizeIcon(updates.icon)
          : this.icon,
      color:
        updates.color !== undefined
          ? InputSanitizer.sanitizeColor(updates.color)
          : this.color,
      isTrial: updates.isTrial !== undefined ? updates.isTrial : this.isTrial,
      notes:
        updates.notes !== undefined
          ? InputSanitizer.sanitizeText(updates.notes, '', 500)
          : this.notes,
    });
  }

  toJSON(): SubscriptionProps {
    return {
      id: this.id,
      name: this.name,
      amount: this.amount,
      currency: this.currency,
      cycle: this.cycle,
      nextRenewal: this.nextRenewal,
      category: this.category,
      icon: this.icon,
      color: this.color,
      isTrial: this.isTrial,
      notes: this.notes,
    };
  }

  static create(input: SubscriptionInput): Subscription {
    const id = `sub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    return new Subscription({
      id,
      name: InputSanitizer.sanitizeText(input.name, 'Untitled', 80),
      amount: Number.isFinite(input.amount) && input.amount >= 0 && input.amount <= 1e6 ? input.amount : 0,
      currency: CURRENCIES.includes(input.currency) ? input.currency : 'CAD',
      cycle: CYCLES.includes(input.cycle) ? input.cycle : 'Monthly',
      nextRenewal: DateUtils.isValidISODate(input.nextRenewal)
        ? input.nextRenewal
        : DateUtils.daysFromNowISO(30),
      category: SUBSCRIPTION_CATEGORIES.includes(input.category) ? input.category : 'Other',
      icon: InputSanitizer.sanitizeIcon(input.icon),
      color: InputSanitizer.sanitizeColor(input.color),
      isTrial: Boolean(input.isTrial),
      notes: InputSanitizer.sanitizeText(input.notes, '', 500),
    });
  }

  static fromRaw(
    raw: unknown,
    idx: number,
    seenIds: Set<string>,
  ): Subscription | null {
    if (!raw || typeof raw !== 'object') return null;
    const item = raw as Record<string, unknown>;
    const amount = Number(item.amount);

    let id =
      typeof item.id === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(item.id)
        ? item.id
        : `imported-${Date.now()}-${idx}`;
    while (seenIds.has(id)) {
      id = `${id}-${Math.random().toString(36).slice(2, 5)}`;
    }
    seenIds.add(id);

    const currency = CURRENCIES.includes(item.currency as CurrencyCode)
      ? (item.currency as CurrencyCode)
      : 'CAD';
    const cycle = CYCLES.includes(item.cycle as BillingCycle)
      ? (item.cycle as BillingCycle)
      : 'Monthly';
    const category = SUBSCRIPTION_CATEGORIES.includes(
      item.category as SubscriptionCategory,
    )
      ? (item.category as SubscriptionCategory)
      : 'Other';

    return new Subscription({
      id,
      name: InputSanitizer.sanitizeText(item.name, 'Untitled', 80),
      amount: Number.isFinite(amount) && amount >= 0 && amount <= 1e6 ? amount : 0,
      currency,
      cycle,
      nextRenewal: DateUtils.isValidISODate(item.nextRenewal)
        ? item.nextRenewal
        : DateUtils.daysFromNowISO(30),
      category,
      icon: InputSanitizer.sanitizeIcon(item.icon),
      color: InputSanitizer.sanitizeColor(item.color),
      isTrial: item.isTrial === true,
      notes: InputSanitizer.sanitizeText(item.notes, '', 500),
    });
  }

  static sanitizeList(list: unknown[]): Subscription[] {
    const seen = new Set<string>();
    return list
      .slice(0, MAX_SUBSCRIPTIONS)
      .map((item, idx) => Subscription.fromRaw(item, idx, seen))
      .filter((s): s is Subscription => s !== null);
  }

  static getSamples(): Subscription[] {
    const rawSamples: SubscriptionProps[] = [
      {
        id: 'blr-netflix-cad',
        name: 'Netflix Standard',
        amount: 16.49,
        currency: 'CAD',
        cycle: 'Monthly',
        nextRenewal: DateUtils.daysFromNowISO(4),
        category: 'Streaming',
        icon: '🎬',
        color: '#FF453A',
        isTrial: false,
        notes: 'Biller sample — primary CAD streaming plan',
      },
      {
        id: 'blr-icloud-cad',
        name: 'iCloud+ 200GB',
        amount: 3.99,
        currency: 'CAD',
        cycle: 'Monthly',
        nextRenewal: DateUtils.daysFromNowISO(9),
        category: 'Cloud & Storage',
        icon: '☁️',
        color: '#0A84FF',
        isTrial: false,
        notes: 'Biller sample — Apple backup & photos',
      },
      {
        id: 'blr-chatgpt-usd',
        name: 'ChatGPT Plus',
        amount: 20.0,
        currency: 'USD',
        cycle: 'Monthly',
        nextRenewal: DateUtils.daysFromNowISO(13),
        category: 'Software',
        icon: '🤖',
        color: '#30D158',
        isTrial: false,
        notes: 'Biller sample — billed in USD, converted to CAD',
      },
      {
        id: 'blr-hotstar-inr',
        name: 'JioHotstar Super',
        amount: 899,
        currency: 'INR',
        cycle: 'Yearly',
        nextRenewal: DateUtils.daysFromNowISO(6),
        category: 'Streaming',
        icon: '📺',
        color: '#BF5AF2',
        isTrial: false,
        notes: 'Biller sample — annual INR subscription',
      },
      {
        id: 'blr-spotify-inr',
        name: 'Spotify Duo India',
        amount: 179,
        currency: 'INR',
        cycle: 'Monthly',
        nextRenewal: DateUtils.daysFromNowISO(2),
        category: 'Streaming',
        icon: '🎵',
        color: '#30D158',
        isTrial: true,
        notes: 'Biller sample — trial ending soon',
      },
      {
        id: 'blr-figma-eur',
        name: 'Figma Pro Seat',
        amount: 12.0,
        currency: 'EUR',
        cycle: 'Monthly',
        nextRenewal: DateUtils.daysFromNowISO(18),
        category: 'Software',
        icon: '🎨',
        color: '#FF9F0A',
        isTrial: false,
        notes: 'Biller sample — EUR design workspace',
      },
    ];
    return rawSamples.map((props) => new Subscription(props));
  }
}
