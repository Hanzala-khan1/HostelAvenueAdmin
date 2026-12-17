'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Printer } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { toast } from '@/components/ui/toaster';
import { useRecordPayment, type PaymentResult } from '@/hooks/use-billing';
import { useErrorMessage } from '@/hooks/use-error-message';
import { useFieldError } from '@/hooks/use-field-error';
import { useHostel } from '@/hooks/use-hostel';
import { isApiError } from '@/lib/api/errors';
import { formatMoney, todayIso } from '@/lib/format';
import { applyFieldErrors } from '@/lib/forms';

import { MethodOptions, Money, amountRule, parseAmount } from './shared';
import { ReceiptLink } from './receipt-link';

const schema = z.object({
  amount: z.string().refine((v) => amountRule(v) && (parseAmount(v) ?? 0) >= 1, 'positive'),
  method: z.enum(['CASH', 'EASYPAISA', 'JAZZCASH', 'BANK_TRANSFER']),
  reference: z.string().trim().max(100, 'maxLength'),
  paidAt: z.string().min(1, 'required'),
});
type Values = z.infer<typeof schema>;

/**
 * FR-40 "Receive payment". `target = invoice` pays one invoice; `resident` lets the API apply the
 * amount to the oldest open months. `suggested` (the API's balance / due) pre-fills the amount.
 */
export function PaymentDialog({
  open,
  onOpenChange,
  target,
  id,
  title,
  suggested,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  target: 'invoice' | 'resident';
  id: string;
  title: string;
  suggested?: number;
}) {
  const t = useTranslations('billing');
  const tc = useTranslations('common');
  const fieldError = useFieldError();
  const errorMessage = useErrorMessage();
  const { hostelId } = useHostel();
  const pay = useRecordPayment(hostelId);
  const [result, setResult] = useState<PaymentResult | null>(null);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    values: {
      amount: suggested ? String(suggested) : '',
      method: 'CASH',
      reference: '',
      paidAt: todayIso(),
    },
  });
  const { errors } = form.formState;

  function close(o: boolean) {
    if (!o) {
      setResult(null);
      form.reset();
    }
    onOpenChange(o);
  }

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent
        size="sm"
        title={result ? t('payment.recorded') : t('payment.title')}
        description={title}
        closeLabel={tc('close')}
        footer={
          result ? (
            <>
              <Button variant="secondary" onClick={() => close(false)}>
                {tc('done')}
              </Button>
              <ReceiptLink
                hostelId={hostelId}
                paymentId={result.allocations[0]?.paymentId}
                variant="button"
              >
                <Printer /> {t('receipt.print')}
              </ReceiptLink>
            </>
          ) : (
            <>
              <Button variant="secondary" onClick={() => close(false)}>
                {tc('cancel')}
              </Button>
              <Button type="submit" form="payment-form" loading={pay.isPending}>
                {t('payment.save')}
              </Button>
            </>
          )
        }
      >
        {result ? (
          <div className="flex flex-col gap-2 text-sm">
            <p>
              {t('receipt.number')}:{' '}
              <span className="num font-semibold">{result.receiptNumber}</span>
            </p>
            <ul className="divide-y divide-border rounded-[var(--radius-control)] border border-border">
              {result.allocations.map((a) => (
                <li key={a.paymentId} className="flex items-center justify-between gap-2 px-3 py-2">
                  <span className="num text-xs">{a.invoiceNumber}</span>
                  <Money value={a.amount} />
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <form
            id="payment-form"
            noValidate
            className="flex flex-col gap-4"
            onSubmit={form.handleSubmit((v) =>
              pay.mutate(
                {
                  target,
                  id,
                  body: {
                    amount: parseAmount(v.amount)!,
                    method: v.method,
                    reference: v.reference || undefined,
                    paidAt: v.paidAt,
                  },
                },
                {
                  onSuccess: (r) => {
                    toast.success(t('payment.recorded'));
                    setResult(r);
                  },
                  onError: (e) => {
                    if (isApiError(e, 'PAYMENT_EXCEEDS_DUE')) {
                      const max = (e.details as { maxAmount?: number } | undefined)?.maxAmount;
                      form.setError('amount', {
                        type: 'server',
                        message:
                          max !== undefined
                            ? t('payment.max', { amount: formatMoney(max) })
                            : errorMessage(e),
                      });
                      return;
                    }
                    if (
                      !applyFieldErrors(e, form.setError, [
                        'amount',
                        'method',
                        'reference',
                        'paidAt',
                      ])
                    ) {
                      toast.error(errorMessage(e));
                    }
                  },
                },
              ),
            )}
          >
            {target === 'resident' && <Alert tone="info">{t('payment.oldestFirst')}</Alert>}
            <Field
              label={tc('amount')}
              hint={
                suggested !== undefined
                  ? t('payment.due', { amount: formatMoney(suggested) })
                  : undefined
              }
              error={fieldError(errors.amount)}
              required
            >
              <Input numeric inputMode="numeric" autoFocus {...form.register('amount')} />
            </Field>
            <Field label={t('payment.method')} required>
              <Select {...form.register('method')}>
                <MethodOptions />
              </Select>
            </Field>
            <Field
              label={t('payment.reference')}
              hint={t('payment.referenceHint')}
              error={fieldError(errors.reference)}
            >
              <Input {...form.register('reference')} dir="ltr" className="text-start" />
            </Field>
            <Field label={t('payment.paidAt')} error={fieldError(errors.paidAt)} required>
              <Input type="date" numeric max={todayIso()} {...form.register('paidAt')} />
            </Field>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
