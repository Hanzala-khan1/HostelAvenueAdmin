'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { MailCheck, MessageCircle } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { useErrorMessage } from '@/hooks/use-error-message';
import { useFieldError } from '@/hooks/use-field-error';
import { useForgotPassword } from '@/hooks/use-session';
import { whatsappSupportUrl } from '@/lib/support';

const schema = z.object({ identifier: z.string().trim().min(1, 'required').max(254, 'maxLength') });
type Values = z.infer<typeof schema>;

export function ForgotForm() {
  const t = useTranslations('auth');
  const tc = useTranslations('common');
  const fieldError = useFieldError();
  const errorMessage = useErrorMessage();
  const forgot = useForgotPassword();
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { identifier: '' },
  });
  const support = whatsappSupportUrl();

  if (forgot.isSuccess) {
    return (
      <Alert tone="success" title={t('linkSentTitle')}>
        <MailCheck className="sr-only" />
        {t('linkSent')}
      </Alert>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <form
        onSubmit={form.handleSubmit((v) => forgot.mutate(v))}
        noValidate
        className="flex flex-col gap-4"
      >
        {forgot.error && <Alert tone="danger">{errorMessage(forgot.error)}</Alert>}
        <Field
          label={t('identifier')}
          hint={t('identifierHint')}
          error={fieldError(form.formState.errors.identifier)}
          required
        >
          <Input
            {...form.register('identifier')}
            autoComplete="username"
            dir="ltr"
            className="text-start"
            autoFocus
          />
        </Field>
        <Button type="submit" size="lg" loading={forgot.isPending}>
          {t('sendLink')}
        </Button>
      </form>
      <Alert tone="info">
        {t('noEmail')}
        {support && (
          <a
            href={support}
            target="_blank"
            rel="noreferrer"
            className="mt-2 flex items-center gap-1.5 font-semibold underline underline-offset-2"
          >
            <MessageCircle className="size-4" /> {tc('support')}
          </a>
        )}
      </Alert>
    </div>
  );
}
