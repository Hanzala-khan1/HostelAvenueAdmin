import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { ForgotForm } from '@/components/auth/forgot-form';
import { Link } from '@/i18n/navigation';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('auth');
  return { title: t('forgotTitle') };
}

export default async function ForgotPasswordPage() {
  const t = await getTranslations('auth');
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">{t('forgotTitle')}</h1>
      <p className="mt-1 mb-7 text-sm text-muted">{t('forgotSubtitle')}</p>
      <ForgotForm />
      <p className="mt-8 text-center text-sm">
        <Link href="/login" className="font-semibold text-primary-text hover:underline">
          {t('backToLogin')}
        </Link>
      </p>
    </>
  );
}
