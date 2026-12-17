'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Field } from '@/components/ui/field';
import { Textarea } from '@/components/ui/input';
import { toast } from '@/components/ui/toaster';
import { useVoidPayment } from '@/hooks/use-billing';
import { useHostel } from '@/hooks/use-hostel';

/** FR-40 void (owner only): voids the WHOLE receipt this payment belongs to. */
export function VoidPaymentDialog({
  open,
  onOpenChange,
  paymentId,
  receiptLabel,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  paymentId: string;
  receiptLabel: string;
}) {
  const t = useTranslations('billing');
  const tc = useTranslations('common');
  const { hostelId } = useHostel();
  const voidPayment = useVoidPayment(hostelId);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string>();

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(o) => {
        if (!o) {
          setReason('');
          setError(undefined);
        }
        onOpenChange(o);
      }}
      title={t('voidPayment.title')}
      description={t('voidPayment.description', { receipt: receiptLabel })}
      confirmLabel={t('voidPayment.confirm')}
      cancelLabel={tc('cancel')}
      onConfirm={async () => {
        if (!reason.trim()) {
          setError(tc('validation.required'));
          throw new Error('reason required');
        }
        await voidPayment.mutateAsync({ paymentId, reason: reason.trim() });
        toast.success(t('voidPayment.done'));
      }}
    >
      <Field label={tc('reason')} error={error} required>
        <Textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} />
      </Field>
    </ConfirmDialog>
  );
}
