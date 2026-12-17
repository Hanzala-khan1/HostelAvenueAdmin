import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';

import { LoginForm } from '@/components/auth/login-form';
import { Link } from '@/i18n/navigation';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('auth');
  return { title: t('loginTitle') };
}

export default async function LoginPage() {
  const t = await getTranslations('auth');
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">{t('loginTitle')}</h1>
      <p className="mt-1 mb-7 text-sm text-muted">{t('loginSubtitle')}</p>
      <Suspense>
        <LoginForm />
      </Suspense>
      <p className="mt-8 text-center text-sm text-muted">
        {t('noAccount')}{' '}
        <Link href="/register" className="font-semibold text-primary-text hover:underline">
          {t('registerLink')}
        </Link>
      </p>
    </>
  );
}
