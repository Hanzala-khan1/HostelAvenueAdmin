'use client';

import { useTranslations } from 'next-intl';

import { Badge, type BadgeTone } from '@/components/ui/badge';
import type { InvoiceStatus } from '@/hooks/use-billing';
import { PAYMENT_METHODS } from '@/hooks/use-residents';
import { formatMoney } from '@/lib/format';
import { cn } from '@/lib/utils/cn';

const INVOICE_TONES: Record<InvoiceStatus, BadgeTone> = {
  UNPAID: 'danger',
  PARTIAL: 'warning',
  PAID: 'success',
  VOID: 'neutral',
};

export function InvoiceStatusBadge({
  status,
  overdue,
}: {
  status: InvoiceStatus;
  overdue?: boolean;
}) {
  const t = useTranslations('billing');
  return (
    <span className="inline-flex flex-wrap gap-1">
      <Badge tone={INVOICE_TONES[status]} dot>
        {t(`invoiceStatus.${status}`)}
      </Badge>
      {overdue && status !== 'PAID' && status !== 'VOID' && (
        <Badge tone="danger">{t('overdue')}</Badge>
      )}
    </span>
  );
}

/** Money is always shown as given by the API — no client-side maths. */
export function Money({
  value,
  className,
  tone,
}: {
  value: number | null | undefined;
  className?: string;
  tone?: 'danger' | 'success' | 'muted';
}) {
  return (
    <span
      className={cn(
        'num whitespace-nowrap',
        tone === 'danger' && 'font-semibold text-danger-text',
        tone === 'success' && 'text-success-text',
        tone === 'muted' && 'text-muted',
        className,
      )}
    >
      {formatMoney(value)}
    </span>
  );
}

export function MethodOptions() {
  const t = useTranslations('billing');
  return (
    <>
      {PAYMENT_METHODS.map((m) => (
        <option key={m} value={m}>
          {t(`methods.${m}`)}
        </option>
      ))}
    </>
  );
}

/** `2026-12` → `Dec 2026` in the UI language (Latin digits). */
export function formatMonth(periodMonth: string | null | undefined, locale: string): string {
  if (!periodMonth) return '—';
  const [y, m] = periodMonth.split('-').map(Number);
  if (!y || !m) return periodMonth;
  return new Intl.DateTimeFormat(locale === 'ur' ? 'ur-PK' : 'en-PK', {
    month: 'short',
    year: 'numeric',
    numberingSystem: 'latn',
  }).format(new Date(y, m - 1, 1));
}

/** Integer rupees from a text input, or undefined when empty / invalid. */
export function parseAmount(value: string): number | undefined {
  const n = Number(value.replace(/[,\s]/g, ''));
  return Number.isInteger(n) && n >= 0 && value.trim() !== '' ? n : undefined;
}

/** Narrows rows whose `resident` link the API may return as `null`. */
export type WithResident<T extends { resident: unknown }> = T & {
  resident: NonNullable<T['resident']>;
};
export function hasResident<T extends { resident: unknown }>(row: T): row is WithResident<T> {
  return row.resident != null;
}

export const amountRule = (v: string) => /^\d[\d,]*$/.test(v.trim());
