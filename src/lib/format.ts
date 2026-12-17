// Display helpers only (no business rules). Numbers use Latin digits in both locales — common
// in Pakistan and readable next to Nastaliq; wrap them in the `.num` class.

const LOCALE_TAG = { ur: 'ur-PK', en: 'en-PK' } as const;
type AppLocale = keyof typeof LOCALE_TAG;

function tag(locale: string): string {
  return LOCALE_TAG[(locale as AppLocale) in LOCALE_TAG ? (locale as AppLocale) : 'en'];
}

const numberFmt = new Intl.NumberFormat('en-PK', { maximumFractionDigits: 0 });

/** `Rs 15,000` */
export function formatMoney(amount: number | null | undefined): string {
  if (amount === null || amount === undefined) return '—';
  return `Rs ${numberFmt.format(amount)}`;
}

export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—';
  return numberFmt.format(value);
}

/** 0–1 rate → `42%` */
export function formatPercent(rate: number | null | undefined): string {
  if (rate === null || rate === undefined) return '—';
  return `${Math.round(rate * 100)}%`;
}

/** ISO date (`2026-12-18`) or datetime → `18 Dec 2026` (month name in the UI language). */
export function formatDate(value: string | null | undefined, locale: string): string {
  if (!value) return '—';
  const date = value.length === 10 ? new Date(`${value}T00:00:00`) : new Date(value);
  return new Intl.DateTimeFormat(tag(locale), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    numberingSystem: 'latn',
  }).format(date);
}

/** ISO date → `18 Dec` (chart axes). */
export function formatShortDate(value: string, locale: string): string {
  const date = value.length === 10 ? new Date(`${value}T00:00:00`) : new Date(value);
  return new Intl.DateTimeFormat(tag(locale), {
    day: 'numeric',
    month: 'short',
    numberingSystem: 'latn',
  }).format(date);
}

export function formatDateTime(value: string | null | undefined, locale: string): string {
  if (!value) return '—';
  return new Intl.DateTimeFormat(tag(locale), {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    numberingSystem: 'latn',
  }).format(new Date(value));
}

export function formatRelative(value: string, locale: string, now = Date.now()): string {
  const diffSec = Math.round((new Date(value).getTime() - now) / 1000);
  const rtf = new Intl.RelativeTimeFormat(tag(locale), { numeric: 'auto' });
  const abs = Math.abs(diffSec);
  if (abs < 60) return rtf.format(diffSec, 'second');
  if (abs < 3600) return rtf.format(Math.round(diffSec / 60), 'minute');
  if (abs < 86400) return rtf.format(Math.round(diffSec / 3600), 'hour');
  return rtf.format(Math.round(diffSec / 86400), 'day');
}

/** Today's date as `YYYY-MM-DD` in Pakistan time (form defaults). */
export function todayIso(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Karachi' }).format(new Date());
}

/** `+923001234567` → `0300 1234567` for display. */
export function formatPhone(e164: string | null | undefined): string {
  if (!e164) return '—';
  if (e164.startsWith('+92') && e164.length === 13) return `0${e164.slice(3, 6)} ${e164.slice(6)}`;
  return e164;
}

/** Triggers a browser download of a Blob. */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
