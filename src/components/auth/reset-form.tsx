'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { toast } from '@/components/ui/toaster';
import { useErrorMessage } from '@/hooks/use-error-message';
import { useFieldError } from '@/hooks/use-field-error';
import { useResetPassword } from '@/hooks/use-session';
import { Link, useRouter } from '@/i18n/navigation';
import { newPasswordField } from '@/lib/validation/common';

import { PasswordInput } from './password-input';

const schema = z
  .object({ newPassword: newPasswordField, confirmPassword: z.string() })
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ['confirmPassword'],
    message: 'passwordsMatch',
  });
type Values = z.infer<typeof schema>;

export function ResetForm() {
  const t = useTranslations('auth');
  const fieldError = useFieldError();
  const errorMessage = useErrorMessage();
  const router = useRouter();
  const token = useSearchParams().get('token');
  const reset = useResetPassword();
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { newPassword: '', confirmPassword: '' },
  });
  const { errors } = form.formState;

  if (!token) {
    return (
      <Alert
        tone="danger"
        action={
          <Link href="/forgot-password" className="font-semibold underline">
            {t('sendLink')}
          </Link>
        }
      >
        {t('resetMissingToken')}
      </Alert>
    );
  }

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={form.handleSubmit((v) =>
        reset.mutate(
          { token, newPassword: v.newPassword },
          {
            onSuccess: () => {
              toast.success(t('resetDone'));
              router.replace('/login');
            },
          },
        ),
      )}
    >
      {reset.error && (
        <Alert
          tone="danger"
          action={
            reset.error.code === 'RESET_LINK_INVALID' ? (
              <Link href="/forgot-password" className="font-semibold underline">
                {t('sendLink')}
              </Link>
            ) : undefined
          }
        >
          {errorMessage(reset.error)}
        </Alert>
      )}
      <Field
        label={t('newPassword')}
        hint={t('newPasswordHint')}
        error={fieldError(errors.newPassword)}
        required
      >
        <PasswordInput {...form.register('newPassword')} autoComplete="new-password" autoFocus />
      </Field>
      <Field label={t('confirmPassword')} error={fieldError(errors.confirmPassword)} required>
        <PasswordInput {...form.register('confirmPassword')} autoComplete="new-password" />
      </Field>
      <Button type="submit" size="lg" loading={reset.isPending}>
        {t('resetSubmit')}
      </Button>
    </form>
  );
}
