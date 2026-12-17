import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { RegisterForm } from '@/components/auth/register-form';
import { Link } from '@/i18n/navigation';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('auth');
  return { title: t('registerTitle') };
}

export default async function RegisterPage() {
  const t = await getTranslations('auth');
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">{t('registerTitle')}</h1>
      <p className="mt-1 mb-7 text-sm text-muted">{t('registerSubtitle')}</p>
      <RegisterForm />
      <p className="mt-8 text-center text-sm text-muted">
        {t('haveAccount')}{' '}
        <Link href="/login" className="font-semibold text-primary-text hover:underline">
          {t('loginLink')}
        </Link>
      </p>
    </>
  );
}
