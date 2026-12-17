'use client';

import { Languages } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useTransition } from 'react';

import { Button } from '@/components/ui/button';
import { usePathname, useRouter } from '@/i18n/navigation';

export function LocaleSwitch({ compact = false }: { compact?: boolean }) {
  const t = useTranslations('common');
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const [pending, start] = useTransition();
  const next = locale === 'ur' ? 'en' : 'ur';

  return (
    <Button
      variant="ghost"
      size={compact ? 'icon' : 'sm'}
      disabled={pending}
      lang={next}
      aria-label={t('language')}
      onClick={() =>
        start(() => {
          router.replace(`${pathname}${window.location.search}`, { locale: next });
        })
      }
    >
      <Languages />
      {!compact && (next === 'ur' ? t('switchToUrdu') : t('switchToEnglish'))}
    </Button>
  );
}
