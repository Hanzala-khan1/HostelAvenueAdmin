'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useLocale, useTranslations } from 'next-intl';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { CheckboxField } from '@/components/ui/checkbox';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { env } from '@/config/env';
import { useErrorMessage } from '@/hooks/use-error-message';
import { useFieldError } from '@/hooks/use-field-error';
import { useRegisterOwner } from '@/hooks/use-session';
import { useRouter } from '@/i18n/navigation';
import { applyFieldErrors } from '@/lib/forms';
import {
  newPasswordField,
  optionalEmailField,
  phoneField,
  requiredText,
} from '@/lib/validation/common';

import { PasswordInput } from './password-input';

const schema = z
  .object({
    name: requiredText(120).refine((v) => v.length >= 2, 'required'),
    phone: phoneField,
    email: optionalEmailField,
    password: newPasswordField,
    confirmPassword: z.string(),
    acceptTerms: z.boolean().refine((v) => v, 'termsRequired'),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ['confirmPassword'],
    message: 'passwordsMatch',
  });
type Values = z.infer<typeof schema>;

export function RegisterForm() {
  const t = useTranslations('auth');
  const locale = useLocale();
  const fieldError = useFieldError();
  const errorMessage = useErrorMessage();
  const router = useRouter();
  const register = useRegisterOwner();
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      phone: '',
      email: '',
      password: '',
      confirmPassword: '',
      acceptTerms: false,
    },
  });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit((v) =>
    register.mutate(
      {
        name: v.name,
        phone: v.phone,
        email: v.email || undefined,
        password: v.password,
        acceptTerms: true,
      },
      {
        // FR-1: owner with no hostel → create the first hostel.
        onSuccess: () => router.replace('/hostels/new'),
        onError: (e) => applyFieldErrors(e, form.setError, ['name', 'phone', 'email', 'password']),
      },
    ),
  );

  const siteLink = (path: string) =>
    function SiteLink(chunks: React.ReactNode) {
      return (
        <a
          href={`${env.siteUrl}/${locale}/${path}`}
          target="_blank"
          rel="noreferrer"
          className="font-medium text-primary-text underline underline-offset-2"
        >
          {chunks}
        </a>
      );
    };

  const fieldErrors = register.error?.fieldErrors.length ?? 0;
  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      {register.error && fieldErrors === 0 && (
        <Alert tone="danger">{errorMessage(register.error)}</Alert>
      )}
      <Field label={t('name')} error={fieldError(errors.name)} required>
        <Input {...form.register('name')} autoComplete="name" autoFocus />
      </Field>
      <Field
        label={t('phone')}
        hint={t('identifierHint')}
        error={fieldError(errors.phone)}
        required
      >
        <Input
          {...form.register('phone')}
          numeric
          inputMode="tel"
          autoComplete="tel"
          placeholder="03001234567"
        />
      </Field>
      <Field label={t('email')} hint={t('emailHint')} error={fieldError(errors.email)}>
        <Input
          {...form.register('email')}
          type="email"
          autoComplete="email"
          dir="ltr"
          className="text-start"
        />
      </Field>
      <Field
        label={t('newPassword')}
        hint={t('newPasswordHint')}
        error={fieldError(errors.password)}
        required
      >
        <PasswordInput {...form.register('password')} autoComplete="new-password" />
      </Field>
      <Field label={t('confirmPassword')} error={fieldError(errors.confirmPassword)} required>
        <PasswordInput {...form.register('confirmPassword')} autoComplete="new-password" />
      </Field>
      <Controller
        control={form.control}
        name="acceptTerms"
        render={({ field }) => (
          <CheckboxField
            checked={field.value}
            onCheckedChange={(c) => field.onChange(c === true)}
            label={t.rich('acceptTerms', {
              terms: siteLink('terms'),
              privacy: siteLink('privacy'),
            })}
            error={fieldError(errors.acceptTerms)}
          />
        )}
      />
      <Button type="submit" size="lg" loading={register.isPending} className="mt-1">
        {t('register')}
      </Button>
    </form>
  );
}
