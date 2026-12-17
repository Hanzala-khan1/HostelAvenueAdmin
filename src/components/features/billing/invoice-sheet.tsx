'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Ban, HandCoins, Pencil } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { ErrorState } from '@/components/layout/states';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Field } from '@/components/ui/field';
import { Input, Textarea } from '@/components/ui/input';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui/toaster';
import { useInvoice, useUpdateInvoice, useVoidInvoice, type Invoice } from '@/hooks/use-billing';
import { useErrorMessage } from '@/hooks/use-error-message';
import { useFieldError } from '@/hooks/use-field-error';
import { useHostel } from '@/hooks/use-hostel';
import { Link } from '@/i18n/navigation';
import { formatDate } from '@/lib/format';
import { applyFieldErrors } from '@/lib/forms';

import { PaymentDialog } from './payment-dialog';
import { InvoiceStatusBadge, Money, amountRule, formatMonth, parseAmount } from './shared';

const schema = z.object({
  amount: z.string().refine((v) => amountRule(v), 'number'),
  notes: z.string().trim().max(500, 'maxLength'),
});

function EditInvoiceForm({ invoice, onDone }: { invoice: Invoice; onDone: () => void }) {
  const t = useTranslations('billing');
  const tc = useTranslations('common');
  const fieldError = useFieldError();
  const errorMessage = useErrorMessage();
  const { hostelId } = useHostel();
  const update = useUpdateInvoice(hostelId, invoice.id);
  const amountEditable = invoice.status === 'UNPAID';
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { amount: String(invoice.totalAmount), notes: invoice.notes ?? '' },
  });
  const { errors } = form.formState;
  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={form.handleSubmit((v) =>
        update.mutate(
          {
            amount: amountEditable ? parseAmount(v.amount) : undefined,
            notes: v.notes || null,
          },
          {
            onSuccess: () => {
              toast.success(tc('saved'));
              onDone();
            },
            onError: (e) => {
              if (!applyFieldErrors(e, form.setError, ['amount', 'notes']))
                toast.error(errorMessage(e));
            },
          },
        ),
      )}
    >
      <Field
        label={t('invoice.amount')}
        hint={amountEditable ? t('invoice.amountHint') : t('invoice.amountLocked')}
        error={fieldError(errors.amount)}
      >
        <Input
          numeric
          inputMode="numeric"
          disabled={!amountEditable}
          {...form.register('amount')}
        />
      </Field>
      <Field label={tc('notes')} hint={t('invoice.notesHint')} error={fieldError(errors.notes)}>
        <Textarea rows={2} {...form.register('notes')} />
      </Field>
      <div className="flex gap-2">
        <Button variant="secondary" onClick={onDone}>
          {tc('cancel')}
        </Button>
        <Button type="submit" loading={update.isPending}>
          {tc('saveChanges')}
        </Button>
      </div>
    </form>
  );
}

/** Invoice detail drawer: amounts, edit (FR-39), receive payment (FR-40), void. */
export function InvoiceSheet({
  invoiceId,
  onClose,
}: {
  invoiceId: string | null;
  onClose: () => void;
}) {
  const t = useTranslations('billing');
  const tc = useTranslations('common');
  const locale = useLocale();
  const { hostelId, can, readOnly, supportMode } = useHostel();
  const invoice = useInvoice(hostelId, invoiceId);
  const voidInvoice = useVoidInvoice(hostelId);
  const [mode, setMode] = useState<'view' | 'edit'>('view');
  const [dialog, setDialog] = useState<'pay' | 'void' | null>(null);
  const canWrite = can('BILLING_WRITE') && (!readOnly || supportMode);
  const inv = invoice.data;

  return (
    <Sheet
      open={invoiceId !== null}
      onOpenChange={(o) => {
        if (!o) {
          setMode('view');
          onClose();
        }
      }}
    >
      <SheetContent
        title={inv ? inv.invoiceNumber : t('invoice.title')}
        description={
          inv
            ? `${inv.resident?.fullName ?? t('unknownResident')} · ${formatMonth(inv.periodMonth, locale)}`
            : undefined
        }
        closeLabel={tc('close')}
        footer={
          inv && canWrite && mode === 'view' && inv.status !== 'VOID' ? (
            <div className="flex w-full flex-wrap gap-2">
              {inv.balance > 0 && (
                <Button onClick={() => setDialog('pay')}>
                  <HandCoins /> {t('payment.action')}
                </Button>
              )}
              <Button variant="secondary" onClick={() => setMode('edit')}>
                <Pencil /> {tc('edit')}
              </Button>
              {inv.paidAmount === 0 && (
                <Button variant="danger-soft" onClick={() => setDialog('void')}>
                  <Ban /> {t('invoice.void')}
                </Button>
              )}
            </div>
          ) : undefined
        }
      >
        <div className="p-5">
          {invoice.isPending && <Skeleton className="h-48" />}
          {invoice.error && (
            <ErrorState error={invoice.error} onRetry={() => void invoice.refetch()} />
          )}
          {inv && mode === 'edit' && (
            <EditInvoiceForm invoice={inv} onDone={() => setMode('view')} />
          )}
          {inv && mode === 'view' && (
            <div className="flex flex-col gap-4">
              <InvoiceStatusBadge status={inv.status} overdue={inv.overdue} />
              <dl className="divide-y divide-border rounded-[var(--radius-control)] border border-border text-sm">
                {(
                  [
                    [t('invoice.total'), <Money key="t" value={inv.totalAmount} />],
                    [t('invoice.paid'), <Money key="p" value={inv.paidAmount} tone="success" />],
                    [
                      t('invoice.balance'),
                      <Money
                        key="b"
                        value={inv.balance}
                        tone={inv.balance > 0 ? 'danger' : 'muted'}
                      />,
                    ],
                    [t('invoice.dueDate'), formatDate(inv.dueDate, locale)],
                    [
                      t('invoice.resident'),
                      inv.resident ? (
                        <Link
                          key="r"
                          href={`/hostels/${hostelId}/residents/${inv.resident.stayId}?tab=ledger`}
                          className="text-primary-text hover:underline"
                        >
                          {inv.resident.fullName} ·{' '}
                          <span className="num">
                            {inv.resident.roomNumber}-{inv.resident.seatLabel}
                          </span>
                        </Link>
                      ) : (
                        t('unknownResident')
                      ),
                    ],
                    ...(inv.voidedAt
                      ? [[t('invoice.voidedAt'), formatDate(inv.voidedAt, locale)] as const]
                      : []),
                  ] as const
                ).map(([label, value]) => (
                  <div
                    key={String(label)}
                    className="flex items-start justify-between gap-3 px-3 py-2.5"
                  >
                    <dt className="text-muted">{label}</dt>
                    <dd className="text-end font-medium">{value}</dd>
                  </div>
                ))}
              </dl>
              {inv.notes && (
                <div>
                  <p className="text-xs text-muted">{tc('notes')}</p>
                  <p className="mt-1 text-sm whitespace-pre-line">{inv.notes}</p>
                </div>
              )}
            </div>
          )}
        </div>
      </SheetContent>
      {inv && dialog === 'pay' && (
        <PaymentDialog
          open
          onOpenChange={(o) => !o && setDialog(null)}
          target="invoice"
          id={inv.id}
          title={`${inv.invoiceNumber} · ${inv.resident?.fullName ?? t('unknownResident')}`}
          suggested={inv.balance}
        />
      )}
      {inv && (
        <ConfirmDialog
          open={dialog === 'void'}
          onOpenChange={(o) => !o && setDialog(null)}
          title={t('invoice.voidTitle')}
          description={t('invoice.voidBody', {
            number: inv.invoiceNumber,
            name: inv.resident?.fullName ?? t('unknownResident'),
            month: formatMonth(inv.periodMonth, locale),
          })}
          confirmLabel={t('invoice.void')}
          cancelLabel={tc('cancel')}
          onConfirm={async () => {
            await voidInvoice.mutateAsync(inv.id);
            toast.success(t('invoice.voided'));
          }}
        />
      )}
    </Sheet>
  );
}
