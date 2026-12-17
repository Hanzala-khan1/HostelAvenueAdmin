'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Card, CardBody } from '@/components/ui/card';
import { Field } from '@/components/ui/field';
import { PageHeader } from '@/components/ui/page-header';
import { toast } from '@/components/ui/toaster';
import { useErrorMessage } from '@/hooks/use-error-message';
import { useFieldError } from '@/hooks/use-field-error';
import { useChangePassword } from '@/hooks/use-session';
import { Link } from '@/i18n/navigation';
import { applyFieldErrors } from '@/lib/forms';
import { newPasswordField } from '@/lib/validation/common';

import { PasswordInput } from './password-input';

const schema = z
  .object({
    currentPassword: z.string().min(1, 'required'),
    newPassword: newPasswordField,
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ['confirmPassword'],
    message: 'passwordsMatch',
  });
type Values = z.infer<typeof schema>;

export function ChangePasswordCard({ backHref }: { backHref?: string }) {
  const t = useTranslations('auth');
  const tc = useTranslations('common');
  const fieldError = useFieldError();
  const errorMessage = useErrorMessage();
  const change = useChangePassword();
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });
  const { errors } = form.formState;

  return (
    <div className="mx-auto max-w-lg">
      <PageHeader
        title={t('changePasswordTitle')}
        back={
          backHref && (
            <Link
              href={backHref}
              className="inline-flex items-center gap-1 text-sm text-muted hover:text-fg"
            >
              <ArrowLeft className="size-4 rtl:rotate-180" /> {tc('back')}
            </Link>
          )
        }
      />
      <Card>
        <CardBody>
          <form
            noValidate
            className="flex flex-col gap-4"
            onSubmit={form.handleSubmit((v) =>
              change.mutate(
                { currentPassword: v.currentPassword, newPassword: v.newPassword },
                {
                  onSuccess: () => {
                    toast.success(t('changePasswordDone'));
                    form.reset();
                  },
                  onError: (e) => {
                    // Wrong current password → 400 VALIDATION_ERROR on currentPassword (FR-4).
                    if (!applyFieldErrors(e, form.setError, ['currentPassword', 'newPassword'])) {
                      toast.error(errorMessage(e));
                    }
                  },
                },
              ),
            )}
          >
            <Field label={t('currentPassword')} error={fieldError(errors.currentPassword)} required>
              <PasswordInput
                {...form.register('currentPassword')}
                autoComplete="current-password"
              />
            </Field>
            <Field
              label={t('newPassword')}
              hint={t('newPasswordHint')}
              error={fieldError(errors.newPassword)}
              required
            >
              <PasswordInput {...form.register('newPassword')} autoComplete="new-password" />
            </Field>
            <Field label={t('confirmPassword')} error={fieldError(errors.confirmPassword)} required>
              <PasswordInput {...form.register('confirmPassword')} autoComplete="new-password" />
            </Field>
            <Button type="submit" loading={change.isPending} className="self-start">
              {tc('saveChanges')}
            </Button>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}
