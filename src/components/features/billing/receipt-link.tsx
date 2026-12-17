'use client';

import { useLocale } from 'next-intl';
import type { ReactNode } from 'react';

import { buttonClasses } from '@/components/ui/button';

/** Opens the print-only receipt page in a new tab (FR-42). */
export function ReceiptLink({
  hostelId,
  paymentId,
  children,
  variant = 'link',
}: {
  hostelId: string;
  paymentId: string | undefined;
  children: ReactNode;
  variant?: 'link' | 'button';
}) {
  const locale = useLocale();
  if (!paymentId) return null;
  return (
    <a
      href={`/${locale}/print/${hostelId}/receipt/${paymentId}`}
      target="_blank"
      rel="noreferrer"
      className={
        variant === 'button'
          ? buttonClasses('primary', 'md')
          : 'inline-flex items-center gap-1 text-xs font-medium text-primary-text hover:underline [&_svg]:size-3.5'
      }
    >
      {children}
    </a>
  );
}
