'use client';

import { MessageCircle, Printer } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { ErrorState } from '@/components/layout/states';
import { Button, buttonClasses } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useReceipt } from '@/hooks/use-billing';
import { formatDate, formatDateTime, formatPhone } from '@/lib/format';

import { Money, formatMonth } from './shared';

/**
 * FR-42 print-only receipt. Browsers shape Nastaliq correctly, so "Save as PDF" from the print
 * dialog gives a correct Urdu PDF (server-side PDF libraries break the shaping).
 */
export function ReceiptView({ hostelId, paymentId }: { hostelId: string; paymentId: string }) {
  const t = useTranslations('billing');
  const tr = useTranslations('residents');
  const locale = useLocale();
  const receipt = useReceipt(hostelId, paymentId);

  if (receipt.isPending) return <Skeleton className="h-[28rem]" />;
  if (receipt.error)
    return (
      <ErrorState
        error={receipt.error}
        onRetry={() => void receipt.refetch()}
        homeHref={`/hostels/${hostelId}/billing`}
      />
    );
  const r = receipt.data;

  return (
    <div className="flex flex-col gap-4">
      <div className="no-print flex flex-wrap justify-end gap-2">
        <a
          href={r.share.whatsappUrl}
          target="_blank"
          rel="noreferrer"
          className={buttonClasses('secondary', 'md')}
        >
          <MessageCircle /> {t('receipt.whatsapp')}
        </a>
        <Button onClick={() => window.print()}>
          <Printer /> {t('receipt.print')}
        </Button>
      </div>

      <article className="relative overflow-hidden rounded-[var(--radius-card)] border border-border bg-surface p-6 sm:p-8 print:border-0 print:p-0">
        {r.voided && (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 grid [transform:rotate(-20deg)] place-items-center text-6xl font-bold text-danger/15"
          >
            {t('receipt.voidStamp')}
          </div>
        )}
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5">
          <div>
            <h1 className="text-xl font-semibold">{r.hostel.name}</h1>
            <p className="mt-1 text-sm text-muted">{r.hostel.address}</p>
            <p className="num mt-0.5 text-start text-sm text-muted">
              {formatPhone(r.hostel.contactPhone)}
            </p>
          </div>
          <div className="text-end">
            <p className="text-xs tracking-wide text-muted uppercase">{t('receipt.title')}</p>
            <p className="num text-lg font-semibold">{r.receiptNumber}</p>
            <p className="text-sm text-muted">{formatDate(r.paidAt, locale)}</p>
          </div>
        </header>

        {r.voided && (
          <p className="mt-4 rounded-[var(--radius-control)] bg-danger-soft px-3 py-2 text-sm text-danger-text">
            {t('receipt.voided', { date: formatDateTime(r.voided.at, locale) })}
            {r.voided.reason && ` — ${r.voided.reason}`}
          </p>
        )}

        <section className="grid gap-4 py-5 sm:grid-cols-2">
          <div>
            <p className="text-xs text-muted">{t('receipt.receivedFrom')}</p>
            {r.resident ? (
              <>
                <p className="font-semibold">{r.resident.fullName}</p>
                <p className="text-sm text-muted">
                  {tr('fields.seat')}:{' '}
                  <span className="num">
                    {r.resident.roomNumber}-{r.resident.seatLabel}
                  </span>
                </p>
                <p className="num text-start text-sm text-muted">{formatPhone(r.resident.phone)}</p>
              </>
            ) : (
              <p className="font-semibold">{t('unknownResident')}</p>
            )}
          </div>
          <div className="sm:text-end">
            <p className="text-xs text-muted">{t('payment.method')}</p>
            <p className="font-semibold">{t(`methods.${r.method}`)}</p>
            {r.reference && <p className="num text-sm text-muted sm:text-end">{r.reference}</p>}
          </div>
        </section>

        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-y border-border text-xs text-muted">
              <th className="py-2 text-start font-medium">{t('invoice.month')}</th>
              <th className="py-2 text-start font-medium">{t('receipt.invoice')}</th>
              <th className="py-2 text-end font-medium">{t('receipt.paid')}</th>
              <th className="py-2 text-end font-medium">{t('invoice.balance')}</th>
            </tr>
          </thead>
          <tbody>
            {r.lines.map((l) => (
              <tr key={l.invoiceId} className="border-b border-border">
                <td className="py-2.5">{formatMonth(l.periodMonth, locale)}</td>
                <td className="num py-2.5 text-start text-xs">{l.invoiceNumber}</td>
                <td className="py-2.5 text-end">
                  <Money value={l.amount} />
                </td>
                <td className="py-2.5 text-end">
                  <Money value={l.invoiceBalance} tone="muted" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <dl className="ms-auto mt-5 flex max-w-xs flex-col gap-2 text-sm">
          <div className="flex justify-between gap-4 text-base font-semibold">
            <dt>{t('receipt.total')}</dt>
            <dd>
              <Money value={r.amount} />
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted">{t('receipt.balanceAfter')}</dt>
            <dd>
              <Money value={r.balanceAfter} tone={r.balanceAfter > 0 ? 'danger' : 'muted'} />
            </dd>
          </div>
        </dl>

        <footer className="mt-8 flex flex-wrap items-end justify-between gap-4 border-t border-border pt-4 text-xs text-muted">
          <span>
            {t('receipt.receivedBy')}:{' '}
            <span className="font-medium text-fg">{r.receivedBy ?? '—'}</span>
          </span>
          <span>{formatDateTime(r.createdAt, locale)}</span>
        </footer>
      </article>
    </div>
  );
}
