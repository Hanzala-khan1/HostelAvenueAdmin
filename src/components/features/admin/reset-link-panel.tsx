'use client';

import { MessageCircle } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import type { ResetLink } from '@/hooks/use-admin';
import { formatDateTime } from '@/lib/format';

import { CopyButton } from './copy-button';

/** Shows an admin-issued password reset link (FR-4): link, expiry, copy, WhatsApp share. */
export function ResetLinkPanel({ link }: { link: ResetLink }) {
  const t = useTranslations('admin.users');
  const locale = useLocale();
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted">
        {t('resetBody', { time: formatDateTime(link.expiresAt, locale) })}
      </p>
      <input
        readOnly
        value={link.link}
        dir="ltr"
        onFocus={(e) => e.currentTarget.select()}
        aria-label={t('resetTitle')}
        className="num w-full rounded-[var(--radius-control)] border border-border bg-surface-2 px-3 py-2 text-xs break-all"
      />
      <div className="flex flex-wrap gap-2">
        <CopyButton text={link.link} label={t('copyLink')} />
        <Button asChild>
          <a href={link.whatsappUrl} target="_blank" rel="noreferrer">
            <MessageCircle />
            {t('sendWhatsapp')}
          </a>
        </Button>
      </div>
    </div>
  );
}

export function ResetLinkDialog({
  link,
  onClose,
  title,
  description,
}: {
  link: ResetLink | null;
  onClose: () => void;
  title?: string;
  description?: string;
}) {
  const t = useTranslations('admin.users');
  const tc = useTranslations('common');
  return (
    <Dialog open={link !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        title={title ?? t('resetTitle')}
        description={description}
        closeLabel={tc('close')}
        footer={
          <Button variant="secondary" onClick={onClose}>
            {tc('done')}
          </Button>
        }
      >
        {link && <ResetLinkPanel link={link} />}
      </DialogContent>
    </Dialog>
  );
}
