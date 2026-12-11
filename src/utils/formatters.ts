import { CurrencyCode } from '../types';

export const CURRENCY_SYMBOLS: Record<CurrencyCode, string> = {
  INR: '₹',
  USD: '$',
  EUR: '€',
  GBP: '£',
  JPY: '¥',
};

// Illustrative reference rates relative to 1 USD
export const USD_RATES: Record<CurrencyCode, number> = {
  USD: 1,
  INR: 85,
  EUR: 0.92,
  GBP: 0.79,
  JPY: 152,
};

export function getExchangeRate(from: CurrencyCode, to: CurrencyCode): number {
  if (from === to) return 1;
  const inUsd = 1 / USD_RATES[from];
  const converted = inUsd * USD_RATES[to];
  return Number(converted.toFixed(4));
}

export function convertCurrency(amount: number, from: CurrencyCode, to: CurrencyCode): number {
  if (from === to) return Number(amount.toFixed(2));
  const rate = getExchangeRate(from, to);
  const raw = amount * rate;
  if (to === 'INR' || to === 'JPY') {
    return Math.round(raw);
  }
  return Number(raw.toFixed(2));
}

export function formatMoney(amount: number, currency: CurrencyCode, compact = false): string {
  const symbol = CURRENCY_SYMBOLS[currency] || '$';
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';

  if (compact && abs >= 1000) {
    const k = abs / 1000;
    const formattedK = Number.isInteger(k) ? `${k}K` : `${k.toFixed(1)}K`;
    return `${sign}${symbol}${formattedK}`;
  }

  const maxFractionDigits = currency === 'INR' || currency === 'JPY' ? 0 : 2;
  const formatted = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: maxFractionDigits,
    minimumFractionDigits: 0,
  }).format(abs);

  return `${sign}${symbol}${formatted}`;
}

export function formatTemp(tempC: number, unit: 'C' | 'F'): string {
  if (unit === 'F') {
    const f = Math.round((tempC * 9) / 5 + 32);
    return `${f}°F`;
  }
  return `${Math.round(tempC)}°C`;
}

export function formatTempShort(tempC: number, unit: 'C' | 'F'): string {
  if (unit === 'F') {
    const f = Math.round((tempC * 9) / 5 + 32);
    return `${f}°`;
  }
  return `${Math.round(tempC)}°`;
}

export function formatShortDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
}

export function formatFullDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function daysBetween(startIso: string, endIso: string): number {
  const start = new Date(`${startIso}T00:00:00`).getTime();
  const end = new Date(`${endIso}T00:00:00`).getTime();
  if (Number.isNaN(start) || Number.isNaN(end)) return 1;
  return Math.max(1, Math.round((end - start) / (1000 * 60 * 60 * 24)) + 1);
}

export function daysUntil(startIso: string): number {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const target = new Date(`${startIso}T00:00:00`);
  return Math.round((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

export function addDays(isoDate: string, offset: number): string {
  const d = new Date(`${isoDate}T00:00:00`);
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
}
