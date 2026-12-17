'use client';

import { Toaster as Sonner } from 'sonner';

export { toast } from 'sonner';

export function Toaster({ dir }: { dir: 'rtl' | 'ltr' }) {
  return (
    <Sonner
      dir={dir}
      position={dir === 'rtl' ? 'top-left' : 'top-right'}
      closeButton
      duration={4000}
      toastOptions={{
        classNames: {
          toast:
            '!rounded-[var(--radius-card)] !border !border-border !bg-surface !text-fg !shadow-pop !font-[inherit]',
          description: '!text-muted',
          success: '[&_[data-icon]]:!text-success',
          error: '[&_[data-icon]]:!text-danger',
          warning: '[&_[data-icon]]:!text-warning',
        },
      }}
    />
  );
}
