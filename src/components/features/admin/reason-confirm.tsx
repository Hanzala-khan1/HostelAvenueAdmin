'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Field } from '@/components/ui/field';
import { Textarea } from '@/components/ui/input';

/** ConfirmDialog with a required reason (reject / remove a hostel, FR-76). */
export function ReasonConfirm({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: (reason: string) => Promise<unknown>;
}) {
  const t = useTranslations('admin.hostels');
  const tc = useTranslations('common');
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
      title={title}
      description={description}
      confirmLabel={confirmLabel}
      cancelLabel={tc('cancel')}
      onConfirm={async () => {
        const text = reason.trim();
        if (text.length < 3) {
          setError(t('reasonRequired'));
          throw new Error('reason required');
        }
        await onConfirm(text);
        setReason('');
      }}
    >
      <Field label={t('reasonLabel')} error={error} required>
        <Textarea
          value={reason}
          maxLength={500}
          onChange={(e) => {
            setReason(e.target.value);
            setError(undefined);
          }}
        />
      </Field>
    </ConfirmDialog>
  );
}
