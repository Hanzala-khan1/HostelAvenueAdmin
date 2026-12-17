import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';

import { ResetForm } from '@/components/auth/reset-form';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('auth');
  return { title: t('resetTitle') };
}

export default async function ResetPasswordPage() {
  const t = await getTranslations('auth');
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">{t('resetTitle')}</h1>
      <p className="mt-1 mb-7 text-sm text-muted">{t('resetSubtitle')}</p>
      <Suspense>
        <ResetForm />
      </Suspense>
    </>
  );
}
