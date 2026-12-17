'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { useErrorMessage } from '@/hooks/use-error-message';
import { useFieldError } from '@/hooks/use-field-error';
import { useLogin } from '@/hooks/use-session';
import { Link, useRouter } from '@/i18n/navigation';
import { homePathFor, safeNextPath } from '@/lib/auth/redirects';

import { PasswordInput } from './password-input';

const schema = z.object({
  identifier: z.string().trim().min(1, 'required').max(254, 'maxLength'),
  password: z.string().min(1, 'required'),
});
type Values = z.infer<typeof schema>;

export function LoginForm() {
  const t = useTranslations('auth');
  const fieldError = useFieldError();
  const errorMessage = useErrorMessage();
  const router = useRouter();
  const search = useSearchParams();
  const login = useLogin();
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { identifier: '', password: '' },
  });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit((values) =>
    login.mutate(values, {
      onSuccess: (me) => {
        const home = homePathFor(me);
        // Students are not served here: home shows the "use the website" screen.
        const next = home ? safeNextPath(search.get('next')) : null;
        router.replace(next ?? '/');
      },
    }),
  );

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      {login.error && <Alert tone="danger">{errorMessage(login.error)}</Alert>}
      <Field
        label={t('identifier')}
        hint={t('identifierHint')}
        error={fieldError(errors.identifier)}
        required
      >
        <Input
          {...form.register('identifier')}
          autoComplete="username"
          inputMode="email"
          dir="ltr"
          className="text-start"
          autoFocus
        />
      </Field>
      <Field label={t('password')} error={fieldError(errors.password)} required>
        <PasswordInput {...form.register('password')} autoComplete="current-password" />
      </Field>
      <div className="-mt-1 flex justify-end">
        <Link
          href="/forgot-password"
          className="text-xs font-medium text-primary-text hover:underline"
        >
          {t('forgot')}
        </Link>
      </div>
      <Button type="submit" size="lg" loading={login.isPending}>
        {t('login')}
      </Button>
    </form>
  );
}
