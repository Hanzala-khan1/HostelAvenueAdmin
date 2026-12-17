'use client';

import { ArrowLeft, ArrowRight, CheckCircle2, LogOut } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';

import { ErrorState } from '@/components/layout/states';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { PageSkeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui/toaster';
import { useErrorMessage } from '@/hooks/use-error-message';
import { useHostel } from '@/hooks/use-hostel';
import {
  useCheckout,
  useCheckoutSummary,
  useResident,
  type PaymentMethod,
} from '@/hooks/use-residents';
import { Link } from '@/i18n/navigation';
import { isApiError } from '@/lib/api/errors';
import type { Schema } from '@/lib/api/types';
import { formatDate, formatMoney, todayIso } from '@/lib/format';
import { cn } from '@/lib/utils/cn';

import { MethodOptions, Money, formatMonth, parseAmount } from '../billing/shared';

type Lines = Record<string, { pay: string; adjust: string }>;
const STEPS = ['date', 'dues', 'deposit', 'confirm'] as const;

/**
 * FR-34 checkout: date → dues (payments / deposit adjustments per invoice) → deposit refund →
 * confirm. The API decides everything (voids later months, checks the deposit balance, answers
 * 409 DUES_PENDING — then the owner may confirm "checkout with pending dues").
 */
export function CheckoutWizard({ stayId }: { stayId: string }) {
  const t = useTranslations('residents.checkout');
  const tr = useTranslations('residents');
  const tb = useTranslations('billing');
  const tc = useTranslations('common');
  const locale = useLocale();
  const errorMessage = useErrorMessage();
  const { hostelId, can } = useHostel();
  const resident = useResident(hostelId, stayId);
  const [step, setStep] = useState(0);
  const [date, setDate] = useState(todayIso());
  const [lines, setLines] = useState<Lines>({});
  const [method, setMethod] = useState<PaymentMethod>('CASH');
  const [refund, setRefund] = useState('');
  const [refundMethod, setRefundMethod] = useState<PaymentMethod>('CASH');
  const [pendingDue, setPendingDue] = useState<number | null>(null);
  const [inputError, setInputError] = useState<string | null>(null);
  const summary = useCheckoutSummary(hostelId, stayId, step > 0 ? date : '');
  const checkout = useCheckout(hostelId, stayId);
  const canBill = can('BILLING_WRITE');
  const base = `/hostels/${hostelId}/residents/${stayId}`;

  if (resident.isPending) return <PageSkeleton />;
  if (resident.error)
    return <ErrorState error={resident.error} onRetry={() => void resident.refetch()} />;
  const r = resident.data;

  if (checkout.isSuccess) {
    const res = checkout.data;
    return (
      <Card>
        <CardBody className="flex flex-col items-center gap-4 py-10 text-center">
          <CheckCircle2 className="size-12 text-success" aria-hidden />
          <div>
            <h2 className="text-lg font-semibold">{t('done', { name: r.fullName })}</h2>
            <p className="mt-1 text-sm text-muted">{t('doneHint')}</p>
          </div>
          <dl className="grid w-full max-w-md gap-2 text-sm">
            {res.receipts.length > 0 && (
              <div className="flex justify-between gap-3">
                <dt className="text-muted">{t('receipts')}</dt>
                <dd className="num">{res.receipts.join(', ')}</dd>
              </div>
            )}
            {res.voidedInvoices.length > 0 && (
              <div className="flex justify-between gap-3">
                <dt className="text-muted">{t('voided')}</dt>
                <dd className="num">{res.voidedInvoices.join(', ')}</dd>
              </div>
            )}
            <div className="flex justify-between gap-3">
              <dt className="text-muted">{t('remainingDue')}</dt>
              <dd>
                <Money value={res.remainingDue} tone={res.remainingDue > 0 ? 'danger' : 'muted'} />
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted">{tr('fields.depositHeld')}</dt>
              <dd>
                <Money value={res.depositHeld} />
              </dd>
            </div>
          </dl>
          <div className="flex flex-wrap justify-center gap-2">
            <Button asChild variant="secondary">
              <Link href={`${base}?tab=ledger`}>{tr('tabs.ledger')}</Link>
            </Button>
            <Button asChild>
              <Link href={`/hostels/${hostelId}/residents`}>{tr('title')}</Link>
            </Button>
          </div>
        </CardBody>
      </Card>
    );
  }

  if (r.status === 'CHECKED_OUT') {
    return (
      <EmptyState
        icon={LogOut}
        title={t('already')}
        action={<Link href={base}>{tc('back')}</Link>}
      />
    );
  }

  const s = summary.data;
  const open = s?.openInvoices.filter((i) => !i.voidedOnCheckout) ?? [];

  function buildBody(allowPendingDues: boolean): Schema<'CheckoutDto'> | null {
    const payments: NonNullable<Schema<'CheckoutDto'>['payments']> = [];
    const depositAdjustments: NonNullable<Schema<'CheckoutDto'>['depositAdjustments']> = [];
    for (const inv of open) {
      const line = lines[inv.id];
      if (!line) continue;
      for (const [key, value] of [
        ['pay', line.pay],
        ['adjust', line.adjust],
      ] as const) {
        if (value.trim() === '') continue;
        const amount = parseAmount(value);
        if (amount === undefined) return null;
        if (amount === 0) continue;
        if (key === 'pay') payments.push({ invoiceId: inv.id, amount, method });
        else depositAdjustments.push({ invoiceId: inv.id, amount });
      }
    }
    const refundAmount = refund.trim() === '' ? 0 : parseAmount(refund);
    if (refundAmount === undefined) return null;
    return {
      checkoutDate: date,
      payments,
      depositAdjustments,
      depositRefund: refundAmount > 0 ? { amount: refundAmount, method: refundMethod } : undefined,
      allowPendingDues,
    };
  }

  function submit(allowPendingDues: boolean) {
    const body = buildBody(allowPendingDues);
    if (!body) {
      setInputError(tc('validation.number'));
      return Promise.reject(new Error('invalid'));
    }
    setInputError(null);
    return checkout.mutateAsync(body).then(
      () => toast.success(t('done', { name: r.fullName })),
      (e: unknown) => {
        if (isApiError(e, 'DUES_PENDING')) {
          setPendingDue((e.details as { due?: number } | undefined)?.due ?? s?.totalDue ?? 0);
        } else {
          toast.error(errorMessage(e));
        }
        throw e;
      },
    );
  }

  const setLine = (id: string, key: 'pay' | 'adjust', value: string) =>
    setLines((l) => ({
      ...l,
      [id]: { pay: l[id]?.pay ?? '', adjust: l[id]?.adjust ?? '', [key]: value },
    }));

  const stepKey = STEPS[step]!;
  return (
    <div className="flex flex-col gap-5">
      <ol className="flex flex-wrap gap-2 text-xs" aria-label={t('steps')}>
        {STEPS.map((k, i) => (
          <li
            key={k}
            aria-current={i === step ? 'step' : undefined}
            className={cn(
              'rounded-full border px-3 py-1',
              i === step
                ? 'border-primary bg-primary-soft font-semibold text-primary-text'
                : 'border-border text-muted',
            )}
          >
            <span className="num">{i + 1}</span>. {t(`step.${k}`)}
          </li>
        ))}
      </ol>

      {step > 0 && summary.error && (
        <ErrorState error={summary.error} onRetry={() => void summary.refetch()} />
      )}
      {step > 0 && summary.isPending && <PageSkeleton rows={3} />}

      {stepKey === 'date' && (
        <Card>
          <CardHeader title={t('step.date')} description={t('dateHint')} />
          <CardBody>
            <Field label={t('checkoutDate')} required>
              <Input
                type="date"
                numeric
                value={date}
                min={r.checkInDate}
                max={todayIso()}
                onChange={(e) => setDate(e.target.value)}
              />
            </Field>
            {r.notice && (
              <p className="mt-3 text-xs text-muted">
                {tr('notice.summary', {
                  notice: formatDate(r.notice.noticeDate, locale),
                  leave: formatDate(r.notice.leaveDate, locale),
                })}
              </p>
            )}
          </CardBody>
        </Card>
      )}

      {stepKey === 'dues' && s && (
        <Card>
          <CardHeader
            title={t('step.dues')}
            description={t('duesHint')}
            actions={
              <span className="text-sm">
                {t('totalDue')}:{' '}
                <Money value={s.totalDue} tone={s.totalDue > 0 ? 'danger' : 'muted'} />
              </span>
            }
          />
          <CardBody className="flex flex-col gap-4">
            {s.openInvoices.length === 0 && <Alert tone="success">{t('noDues')}</Alert>}
            {s.openInvoices.some((i) => i.voidedOnCheckout) && (
              <Alert tone="info">{t('voidNote')}</Alert>
            )}
            {s.openInvoices.length > 0 && (
              <Alert tone="info">
                {t('suggestion', {
                  adjust: formatMoney(s.suggestion.adjustFromDeposit),
                  refund: formatMoney(s.suggestion.refund),
                  remaining: formatMoney(s.suggestion.remainingDue),
                })}
              </Alert>
            )}
            {!canBill && s.openInvoices.length > 0 && (
              <Alert tone="warning">{t('needsBilling')}</Alert>
            )}
            <ul className="flex flex-col gap-3">
              {s.openInvoices.map((inv) => (
                <li
                  key={inv.id}
                  className={cn(
                    'rounded-[var(--radius-control)] border border-border p-3',
                    inv.voidedOnCheckout && 'bg-surface-2 opacity-80',
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="flex flex-wrap items-center gap-2 text-sm font-medium">
                      {formatMonth(inv.periodMonth, locale)}
                      <span className="num text-2xs text-muted">{inv.invoiceNumber}</span>
                      {inv.voidedOnCheckout && <Badge>{t('willVoid')}</Badge>}
                    </span>
                    <span className="text-sm">
                      {tb('invoice.balance')}: <Money value={inv.balance} tone="danger" />
                    </span>
                  </div>
                  {!inv.voidedOnCheckout && canBill && (
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <Field label={t('payNow')}>
                        <Input
                          numeric
                          inputMode="numeric"
                          placeholder="0"
                          value={lines[inv.id]?.pay ?? ''}
                          onChange={(e) => setLine(inv.id, 'pay', e.target.value)}
                        />
                      </Field>
                      <Field label={t('fromDeposit')}>
                        <Input
                          numeric
                          inputMode="numeric"
                          placeholder="0"
                          value={lines[inv.id]?.adjust ?? ''}
                          onChange={(e) => setLine(inv.id, 'adjust', e.target.value)}
                        />
                      </Field>
                    </div>
                  )}
                </li>
              ))}
            </ul>
            {open.length > 0 && canBill && (
              <Field label={tb('payment.method')} className="sm:max-w-xs">
                <Select value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)}>
                  <MethodOptions />
                </Select>
              </Field>
            )}
          </CardBody>
        </Card>
      )}

      {stepKey === 'deposit' && s && (
        <Card>
          <CardHeader
            title={t('step.deposit')}
            description={t('depositHint')}
            actions={
              <span className="text-sm">
                {tr('fields.depositHeld')}: <Money value={s.depositHeld} />
              </span>
            }
          />
          <CardBody className="grid gap-4 sm:grid-cols-2">
            {canBill ? (
              <>
                <Field
                  label={t('refundAmount')}
                  hint={t('refundHint', { amount: formatMoney(s.suggestion.refund) })}
                >
                  <Input
                    numeric
                    inputMode="numeric"
                    placeholder="0"
                    value={refund}
                    onChange={(e) => setRefund(e.target.value)}
                  />
                </Field>
                <Field label={tb('payment.method')}>
                  <Select
                    value={refundMethod}
                    onChange={(e) => setRefundMethod(e.target.value as PaymentMethod)}
                  >
                    <MethodOptions />
                  </Select>
                </Field>
              </>
            ) : (
              <Alert tone="warning" className="sm:col-span-2">
                {t('needsBilling')}
              </Alert>
            )}
          </CardBody>
        </Card>
      )}

      {stepKey === 'confirm' && s && (
        <Card>
          <CardHeader title={t('step.confirm')} />
          <CardBody className="flex flex-col gap-3 text-sm">
            <p>
              {t('confirmBody', {
                name: r.fullName,
                seat: `${r.seat.roomNumber}-${r.seat.label}`,
                date: formatDate(date, locale),
              })}
            </p>
            <ul className="list-disc ps-5 text-muted">
              <li>{t('confirmSeat')}</li>
              {s.openInvoices.some((i) => i.voidedOnCheckout) && <li>{t('confirmVoid')}</li>}
              {buildBody(false)?.payments && <li>{t('confirmPayments')}</li>}
              {buildBody(false)?.depositAdjustments && <li>{t('confirmAdjust')}</li>}
              {buildBody(false)?.depositRefund && (
                <li>{t('confirmRefund', { amount: formatMoney(parseAmount(refund) ?? 0) })}</li>
              )}
            </ul>
            {inputError && <Alert tone="danger">{inputError}</Alert>}
          </CardBody>
        </Card>
      )}

      <div className="flex items-center justify-between gap-2">
        <Button
          variant="secondary"
          disabled={step === 0 || checkout.isPending}
          onClick={() => setStep((x) => x - 1)}
        >
          <ArrowLeft className="rtl:rotate-180" /> {tc('previous')}
        </Button>
        {stepKey === 'confirm' ? (
          <Button
            variant="danger"
            loading={checkout.isPending}
            onClick={() => void submit(false).catch(() => undefined)}
          >
            <LogOut /> {t('complete')}
          </Button>
        ) : (
          <Button disabled={(step > 0 && !s) || !date} onClick={() => setStep((x) => x + 1)}>
            {tc('next')} <ArrowRight className="rtl:rotate-180" />
          </Button>
        )}
      </div>

      <ConfirmDialog
        open={pendingDue !== null}
        onOpenChange={(o) => !o && setPendingDue(null)}
        title={t('pendingTitle')}
        description={t('pendingBody', { name: r.fullName, amount: formatMoney(pendingDue ?? 0) })}
        confirmLabel={t('pendingConfirm')}
        cancelLabel={tc('cancel')}
        onConfirm={() => submit(true)}
      />
    </div>
  );
}
