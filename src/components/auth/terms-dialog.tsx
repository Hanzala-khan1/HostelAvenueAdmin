'use client';

import { ExternalLink } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { env } from '@/config/env';
import { useAcceptTerms } from '@/hooks/use-session';

/** FR-95: `termsUpdateRequired` → the user must accept the new terms version. */
export function TermsDialog() {
  const t = useTranslations('auth');
  const locale = useLocale();
  const accept = useAcceptTerms();
  return (
    <Dialog open>
      <DialogContent
        size="sm"
        title={t('termsTitle')}
        description={t('termsBody')}
        footer={
          <>
            <Button variant="secondary" asChild>
              <a href={`${env.siteUrl}/${locale}/terms`} target="_blank" rel="noreferrer">
                {t('termsRead')} <ExternalLink />
              </a>
            </Button>
            <Button loading={accept.isPending} onClick={() => accept.mutate()}>
              {t('termsAccept')}
            </Button>
          </>
        }
      />
    </Dialog>
  );
}
