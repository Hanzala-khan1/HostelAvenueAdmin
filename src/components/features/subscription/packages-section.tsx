'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { toast } from '@/components/ui/toaster';
import {
  useCreatePackageInvoice,
  usePlans,
  useQuote,
  type DiscountPackage,
} from '@/hooks/use-subscription';
import { formatDate, formatMoney, formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils/cn';

/** FR-72: prepaid package — quote from the API, then create the package bill. */
export function PackagesSection({ hostelId, disabled }: { hostelId: string; disabled: boolean }) {
  const t = useTranslations('subscription');
  const tc = useTranslations('common');
  const locale = useLocale();
  const plans = usePlans(hostelId);
  const quote = useQuote(hostelId);
  const create = useCreatePackageInvoice(hostelId);
  const [selected, setSelected] = useState<DiscountPackage | null>(null);
  const [confirming, setConfirming] = useState(false);
  const packages = plans.data?.packages ?? [];
  if (packages.length === 0) return null;

  const q = quote.data;
  return (
    <Card>
      <CardHeader title={t('packagesTitle')} description={t('packagesHint')} />
      <CardBody className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {packages.map((p) => (
            <button
              key={p.id}
              type="button"
              disabled={disabled}
              aria-pressed={selected?.id === p.id}
              onClick={() => {
                setSelected(p);
                quote.mutate(p.prepayMonths);
              }}
              className={cn(
                'flex flex-col items-start gap-1 rounded-[var(--radius-control)] border p-3 text-start transition-colors hover:border-border-strong disabled:opacity-60',
                selected?.id === p.id ? 'border-primary bg-primary-soft/40' : 'border-border',
              )}
            >
              <span className="font-semibold">{t('months', { count: p.prepayMonths })}</span>
              <span className="text-xs font-medium text-accent-text">
                {p.discountType === 'PERCENT'
                  ? t('percentOff', { value: p.discountValue })
                  : t('freeMonths', { value: p.discountValue })}
              </span>
            </button>
          ))}
        </div>
        {selected && (quote.isPending || q) && (
          <div
            aria-live="polite"
            className="rounded-[var(--radius-control)] border border-border bg-surface-2 p-4"
          >
            <p className="mb-3 text-sm font-semibold">{t('quoteTitle')}</p>
            {quote.isPending || !q ? (
              <p className="text-sm text-muted">{tc('loading')}</p>
            ) : (
              <>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                  <dt className="text-muted">{t('quotePeriod')}</dt>
                  <dd className="num text-end">
                    {formatDate(q.periodStart, locale)} – {formatDate(q.periodEnd, locale)}
                  </dd>
                  <dt className="text-muted">{t('quoteSeats')}</dt>
                  <dd className="num text-end">{formatNumber(q.billableSeats)}</dd>
                  <dt className="text-muted">{t('quoteGross')}</dt>
                  <dd className="num text-end">{formatMoney(q.grossAmount)}</dd>
                  <dt className="text-muted">{t('quoteDiscount')}</dt>
                  <dd className="num text-end text-success-text">
                    − {formatMoney(q.discountAmount)}
                  </dd>
                  <dt className="border-t border-border pt-2 font-semibold">{t('quoteDue')}</dt>
                  <dd className="num border-t border-border pt-2 text-end text-lg font-semibold">
                    {formatMoney(q.amountDue)}
                  </dd>
                </dl>
                <Button
                  className="mt-4 w-full sm:w-auto"
                  disabled={disabled}
                  onClick={() => setConfirming(true)}
                >
                  {t('createInvoice')}
                </Button>
              </>
            )}
          </div>
        )}
      </CardBody>
      {confirming && q && (
        <ConfirmDialog
          open
          onOpenChange={setConfirming}
          tone="primary"
          title={t('createInvoice')}
          description={`${t('months', { count: q.months })} · ${formatMoney(q.amountDue)}`}
          confirmLabel={t('createInvoice')}
          cancelLabel={tc('cancel')}
          onConfirm={async () => {
            await create.mutateAsync({ months: q.months, discountPackageId: q.discountPackageId });
            toast.success(t('invoiceCreated'));
            setSelected(null);
            quote.reset();
          }}
        />
      )}
    </Card>
  );
}
