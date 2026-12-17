import { useTranslations } from 'next-intl';

import { NoAccess } from '@/components/layout/states';

export default function NotFound() {
  const t = useTranslations('common');
  return (
    <main className="grid min-h-dvh place-items-center p-4">
      <NoAccess title={t('notFoundTitle')} body={t('notFoundBody')} homeLabel={t('goHome')} />
    </main>
  );
}
