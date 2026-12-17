'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { toast } from '@/components/ui/toaster';
import { useCreateOwner, type ResetLink } from '@/hooks/use-admin';
import { useErrorMessage } from '@/hooks/use-error-message';
import { useFieldError } from '@/hooks/use-field-error';
import { applyFieldErrors } from '@/lib/forms';
import { optionalEmailField, phoneField } from '@/lib/validation/common';

import { ResetLinkPanel } from './reset-link-panel';

const schema = z.object({
  name: z.string().trim().min(2, 'required').max(120, 'maxLength'),
  phone: phoneField,
  email: optionalEmailField,
});
type Values = z.infer<typeof schema>;

/** POST /admin/owners → shows the reset link the owner uses to set a password (FR-76). */
export function CreateOwnerDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const t = useTranslations('admin.owners');
  const tf = useTranslations('admin.createOwner');
  const tc = useTranslations('common');
  const fieldError = useFieldError();
  const errorMessage = useErrorMessage();
  const create = useCreateOwner();
  const [link, setLink] = useState<ResetLink | null>(null);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', phone: '', email: '' },
  });
  const { errors } = form.formState;

  function close(o: boolean) {
    if (!o) {
      form.reset();
      create.reset();
      setLink(null);
    }
    onOpenChange(o);
  }

  const onSubmit = form.handleSubmit((v) =>
    create.mutate(
      { name: v.name, phone: v.phone, email: v.email || undefined },
      {
        onSuccess: (r) => {
          toast.success(t('created'));
          setLink(r.resetLink);
        },
        onError: (e) => applyFieldErrors(e, form.setError, ['name', 'phone', 'email']),
      },
    ),
  );

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent
        title={t('createTitle')}
        description={t('createBody')}
        closeLabel={tc('close')}
        footer={
          link ? (
            <Button onClick={() => close(false)}>{tc('done')}</Button>
          ) : (
            <>
              <Button variant="secondary" onClick={() => close(false)}>
                {tc('cancel')}
              </Button>
              <Button type="submit" form="create-owner" loading={create.isPending}>
                {tf('submit')}
              </Button>
            </>
          )
        }
      >
        {link ? (
          <ResetLinkPanel link={link} />
        ) : (
          <form id="create-owner" noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
            {create.error && !create.error.fieldErrors.length && (
              <Alert tone="danger">{errorMessage(create.error)}</Alert>
            )}
            <Field label={tf('name')} error={fieldError(errors.name)} required>
              <Input {...form.register('name')} autoComplete="off" />
            </Field>
            <Field label={tf('phone')} error={fieldError(errors.phone)} required>
              <Input
                {...form.register('phone')}
                numeric
                inputMode="tel"
                placeholder="03001234567"
              />
            </Field>
            <Field label={tf('email')} error={fieldError(errors.email)}>
              <Input {...form.register('email')} type="email" dir="ltr" className="text-start" />
            </Field>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
