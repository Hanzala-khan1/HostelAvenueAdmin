'use client';

import { Copy, MessageCircle } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { Button } from '@/components/ui/button';
import { toast } from '@/components/ui/toaster';

/** Temporary password (shown once) + the API's wa.me share link. */
export function SharePanel({
  password,
  passwordLabel,
  whatsappUrl,
  shareLabel,
}: {
  password?: string;
  passwordLabel: string;
  whatsappUrl: string;
  shareLabel: string;
}) {
  const tc = useTranslations('common');
  return (
    <div className="flex flex-col gap-3">
      {password && (
        <div className="flex items-center justify-between gap-2 rounded-[var(--radius-control)] border border-border bg-surface-2 px-3 py-2">
          <div className="min-w-0">
            <p className="text-2xs text-muted">{passwordLabel}</p>
            <p className="num truncate text-base font-semibold tracking-wider">{password}</p>
          </div>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={tc('copy')}
            onClick={() =>
              void navigator.clipboard.writeText(password).then(() => toast.success(tc('copied')))
            }
          >
            <Copy />
          </Button>
        </div>
      )}
      <Button asChild size="lg">
        <a href={whatsappUrl} target="_blank" rel="noreferrer">
          <MessageCircle /> {shareLabel}
        </a>
      </Button>
    </div>
  );
}
