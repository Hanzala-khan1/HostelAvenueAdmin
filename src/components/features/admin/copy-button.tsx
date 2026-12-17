'use client';

import { Check, Copy } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { toast } from '@/components/ui/toaster';

export function CopyButton({ text, label }: { text: string; label?: string }) {
  const t = useTranslations('admin.common');
  const [copied, setCopied] = useState(false);
  return (
    <Button
      variant="secondary"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          toast.success(t('copied'));
          setTimeout(() => setCopied(false), 1500);
        } catch {
          /* clipboard blocked: the link stays selectable in the box */
        }
      }}
    >
      {copied ? <Check /> : <Copy />}
      {label ?? t('copy')}
    </Button>
  );
}
