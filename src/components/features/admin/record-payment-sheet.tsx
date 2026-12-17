'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { LifeBuoy } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui/toaster';
import {
  useRecordSubscriptionPayment,
  useSubscriptionInvoices,
  type AdminSubscriptionRow,
  type SubscriptionInvoice,
} from '@/hooks/use-admin';
import { useErrorMessage } from '@/hooks/use-error-message';
import { useFieldError } from '@/hooks/use-field-error';
import { useStartSupport } from '@/hooks/use-hostel';
import { isApiError } from '@/lib/api/errors';
import { applyFieldErrors } from '@/lib/forms';
import { formatDate, formatMoney, todayIso } from '@/lib/format';
import { cn } from '@/lib/utils/cn';

const METHODS = ['EASYPAISA', 'JAZZCASH', 'BANK_TRANSFER', 'CASH'] as const;

const schema = z.object({
  amount: z.string().refine((v) => /^\d+$/.test(v.trim()) && Number(v) > 0, 'positive'),
  method: z.enum(METHODS),
  reference: z.string().trim().max(80, 'maxLength'),
  paidAt: z.string().min(1, 'required'),
});
type Values = z.infer<typeof schema>;

/**
 * FR-73: record an Easypaisa / JazzCash / bank / cash payment on an unpaid subscription bill.
 * Bills are read through the hostel's support session (no admin bill list yet — API_GAPS).
 */
export function RecordPaymentSheet({
  subscription,
  onClose,
}: {
  subscription: AdminSubscriptionRow | null;
  onClose: () => void;
}) {
  const t = useTranslations('admin.subscriptions');
  const ts = useTranslations('shell');
  const tc = useTranslations('common');
  const locale = useLocale();
  const fieldError = useFieldError();
  const errorMessage = useErrorMessage();
  const hostelId = subscription?.hostel.id ?? '';
  const invoices = useSubscriptionInvoices(hostelId, subscription !== null);
  const support = useStartSupport();
  const record = useRecordSubscriptionPayment(hostelId);
  const [selected, setSelected] = useState<SubscriptionInvoice | null>(null);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { amount: '', method: 'EASYPAISA', reference: '', paidAt: todayIso() },
  });
  const { errors } = form.formState;

  useEffect(() => {
    setSelected(null);
    record.reset();
    form.reset({ amount: '', method: 'EASYPAISA', reference: '', paidAt: todayIso() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subscription]);

  const unpaid = invoices.rows.filter((i) => i.status === 'UNPAID');
  const needsSupport = isApiError(invoices.error, 'FORBIDDEN');

  function pick(inv: SubscriptionInvoice) {
    setSelected(inv);
    form.setValue('amount', String(inv.amountDue - inv.amountPaid));
  }

  const onSubmit = form.handleSubmit((v) => {
    if (!selected) return;
    record.mutate(
      {
        invoiceId: selected.id,
        body: {
          amount: Number(v.amount),
          method: v.method,
          reference: v.reference || undefined,
          paidAt: v.paidAt,
        },
      },
      {
        onSuccess: (r) => {
          toast.success(
            t('paymentDone', { status: ts(`subscriptionStatus.${r.subscriptionStatus}`) }),
          );
          onClose();
        },
        onError: (e) =>
          applyFieldErrors(e, form.setError, ['amount', 'method', 'reference', 'paidAt']),
      },
    );
  });

  const amount = Number(form.watch('amount')) || 0;

  return (
    <Sheet open={subscription !== null} onOpenChange={(o) => !o && onClose()}>
      <SheetContent
        title={t('paymentTitle', { hostel: subscription?.hostel.name ?? '' })}
        description={t('paymentBody')}
        closeLabel={tc('close')}
        footer={
          selected ? (
            <>
              <Button type="submit" form="record-payment" loading={record.isPending}>
                {t('confirmPayment', { amount: formatMoney(amount) })}
              </Button>
              <Button variant="secondary" onClick={onClose}>
                {tc('cancel')}
              </Button>
            </>
          ) : undefined
        }
      >
        <div className="flex flex-col gap-4 p-5">
          <section>
            <h3 className="mb-2 text-sm font-semibold">{t('invoices')}</h3>
            {needsSupport ? (
              <Alert
                tone="warning"
                action={
                  <Button
                    size="sm"
                    variant="secondary"
                    loading={support.isPending}
                    onClick={() =>
                      support.mutate(hostelId, { onSuccess: () => void invoices.refetch() })
                    }
                  >
                    <LifeBuoy /> {t('startSupport')}
                  </Button>
                }
              >
                {t('needSupport')}
              </Alert>
            ) : invoices.isError ? (
              <Alert tone="danger">{errorMessage(invoices.error)}</Alert>
            ) : invoices.isPending ? (
              <div className="flex flex-col gap-2">
                <Skeleton className="h-16" />
                <Skeleton className="h-16" />
              </div>
            ) : unpaid.length === 0 && !invoices.hasNextPage ? (
              <p className="text-sm text-muted">{t('noUnpaid')}</p>
            ) : (
              <ul className="flex flex-col gap-2" role="radiogroup" aria-label={t('invoices')}>
                {unpaid.map((inv) => {
                  const open = inv.amountDue - inv.amountPaid;
                  const active = selected?.id === inv.id;
                  return (
                    <li key={inv.id}>
                      <button
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => pick(inv)}
                        className={cn(
                          'flex w-full items-center justify-between gap-3 rounded-[10px] border border-border p-3 text-start transition-colors hover:border-border-strong',
                          active && 'border-primary bg-primary-soft/50 ring-2 ring-primary/20',
                        )}
                      >
                        <span className="min-w-0">
                          <span className="block text-sm font-medium">
                            {t(`invoiceKinds.${inv.kind}`)}
                          </span>
                          <span className="num block text-2xs text-muted">
                            {t('invoicePeriod', {
                              from: formatDate(inv.periodStart, locale),
                              to: formatDate(inv.periodEnd, locale),
                            })}{' '}
                            · {t('due', { date: formatDate(inv.dueDate, locale) })}
                          </span>
                        </span>
                        <span className="num shrink-0 text-sm font-semibold">
                          {t('open', { amount: formatMoney(open) })}
                        </span>
                      </button>
                    </li>
                  );
                })}
                {invoices.hasNextPage && (
                  <li className="flex justify-center">
                    <Button
                      variant="ghost"
                      size="sm"
                      loading={invoices.isFetchingNextPage}
                      onClick={() => void invoices.fetchNextPage()}
                    >
                      {tc('loadMore')}
                    </Button>
                  </li>
                )}
              </ul>
            )}
          </section>

          {selected && (
            <form
              id="record-payment"
              noValidate
              onSubmit={onSubmit}
              className="flex flex-col gap-4 border-t border-border pt-4"
            >
              {record.error && !record.error.fieldErrors.length && (
                <Alert tone="danger">{errorMessage(record.error)}</Alert>
              )}
              <Field label={t('amount')} error={fieldError(errors.amount)} required>
                <Input {...form.register('amount')} numeric inputMode="numeric" />
              </Field>
              <Field label={t('method')} error={fieldError(errors.method)} required>
                <Select {...form.register('method')}>
                  {METHODS.map((m) => (
                    <option key={m} value={m}>
                      {t(`methods.${m}`)}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label={t('reference')} error={fieldError(errors.reference)}>
                <Input {...form.register('reference')} dir="ltr" className="text-start" />
              </Field>
              <Field label={t('paidAt')} error={fieldError(errors.paidAt)} required>
                <Input {...form.register('paidAt')} type="date" max={todayIso()} numeric />
              </Field>
            </form>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
