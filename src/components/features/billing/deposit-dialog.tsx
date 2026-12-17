'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Input, Textarea } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { toast } from '@/components/ui/toaster';
import { useDepositEntry } from '@/hooks/use-billing';
import { useErrorMessage } from '@/hooks/use-error-message';
import { useFieldError } from '@/hooks/use-field-error';
import { useHostel } from '@/hooks/use-hostel';
import { formatMoney, todayIso } from '@/lib/format';
import { applyFieldErrors } from '@/lib/forms';

import { MethodOptions, amountRule, parseAmount } from './shared';

export type DepositType = 'COLLECTED' | 'REFUNDED';

const schema = z.object({
  amount: z.string().refine((v) => amountRule(v) && (parseAmount(v) ?? 0) >= 1, 'positive'),
  method: z.enum(['CASH', 'EASYPAISA', 'JAZZCASH', 'BANK_TRANSFER']),
  date: z.string().min(1, 'required'),
  note: z.string().trim().max(300, 'maxLength'),
});
type Values = z.infer<typeof schema>;

/**
 * FR-44: collect a deposit later, or refund outside checkout. Adjusting a deposit against dues
 * happens in the checkout wizard (it needs the invoice). The API keeps the balance ≥ 0.
 */
export function DepositDialog({
  open,
  onOpenChange,
  stayId,
  name,
  type,
  held,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  stayId: string;
  name: string;
  type: DepositType;
  held: number;
}) {
  const t = useTranslations('billing');
  const tc = useTranslations('common');
  const fieldError = useFieldError();
  const errorMessage = useErrorMessage();
  const { hostelId } = useHostel();
  const entry = useDepositEntry(hostelId);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    values: {
      amount: type === 'REFUNDED' && held > 0 ? String(held) : '',
      method: 'CASH',
      date: todayIso(),
      note: '',
    },
  });
  const { errors } = form.formState;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        size="sm"
        title={t(`deposit.${type}.title`)}
        description={t(`deposit.${type}.description`, { name, held: formatMoney(held) })}
        closeLabel={tc('close')}
        footer={
          <>
            <Button variant="secondary" onClick={() => onOpenChange(false)}>
              {tc('cancel')}
            </Button>
            <Button type="submit" form="deposit-form" loading={entry.isPending}>
              {t(`deposit.${type}.save`)}
            </Button>
          </>
        }
      >
        <form
          id="deposit-form"
          noValidate
          className="flex flex-col gap-4"
          onSubmit={form.handleSubmit((v) =>
            entry.mutate(
              {
                stayId,
                body: {
                  type,
                  amount: parseAmount(v.amount)!,
                  method: v.method,
                  date: v.date,
                  note: v.note || undefined,
                },
              },
              {
                onSuccess: (r) => {
                  toast.success(t('deposit.saved', { held: formatMoney(r.held) }));
                  onOpenChange(false);
                },
                onError: (e) => {
                  if (e.code === 'DEPOSIT_EXCEEDED') {
                    form.setError('amount', { type: 'server', message: errorMessage(e) });
                    return;
                  }
                  if (!applyFieldErrors(e, form.setError, ['amount', 'method', 'date', 'note'])) {
                    toast.error(errorMessage(e));
                  }
                },
              },
            ),
          )}
        >
          <Field label={tc('amount')} error={fieldError(errors.amount)} required>
            <Input numeric inputMode="numeric" autoFocus {...form.register('amount')} />
          </Field>
          <Field label={t('payment.method')} required>
            <Select {...form.register('method')}>
              <MethodOptions />
            </Select>
          </Field>
          <Field label={tc('date')} error={fieldError(errors.date)} required>
            <Input type="date" numeric max={todayIso()} {...form.register('date')} />
          </Field>
          <Field label={tc('notes')} error={fieldError(errors.note)}>
            <Textarea rows={2} {...form.register('note')} />
          </Field>
        </form>
      </DialogContent>
    </Dialog>
  );
}
