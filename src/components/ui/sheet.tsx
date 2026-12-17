'use client';

import { X } from 'lucide-react';
import { Dialog as D } from 'radix-ui';
import type { ReactNode } from 'react';

import { useReturnFocus } from '@/hooks/use-return-focus';
import { cn } from '@/lib/utils/cn';

export const Sheet = D.Root;
export const SheetTrigger = D.Trigger;
export const SheetClose = D.Close;

/** Side drawer (detail panels, mobile navigation). `side="end"` follows the text direction. */
export function SheetContent({
  title,
  description,
  side = 'end',
  children,
  footer,
  closeLabel = 'Close',
  hideHeader = false,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  side?: 'start' | 'end';
  children: ReactNode;
  footer?: ReactNode;
  closeLabel?: string;
  hideHeader?: boolean;
  className?: string;
}) {
  const returnFocus = useReturnFocus();
  return (
    <D.Portal>
      <D.Overlay className="fixed inset-0 z-50 bg-overlay data-[state=open]:animate-fade-in" />
      <D.Content
        {...returnFocus}
        className={cn(
          'fixed inset-y-0 z-50 flex w-[min(100vw-2.5rem,28rem)] flex-col border-border bg-surface shadow-pop transition-transform duration-200 focus:outline-none data-[state=open]:animate-fade-in',
          side === 'end' ? 'end-0 border-s' : 'start-0 border-e',
          className,
        )}
      >
        <div
          className={cn(
            'flex items-start justify-between gap-4 border-b border-border px-5 py-4',
            hideHeader && 'sr-only',
          )}
        >
          <div className="min-w-0">
            <D.Title className="title-serif text-lg text-heading">{title}</D.Title>
            {description ? (
              <D.Description className="mt-0.5 text-xs text-muted">{description}</D.Description>
            ) : (
              <D.Description className="sr-only">{title}</D.Description>
            )}
          </div>
          <D.Close
            className="-me-1 grid size-8 shrink-0 place-items-center rounded-[8px] text-muted hover:bg-surface-2 hover:text-fg"
            aria-label={closeLabel}
          >
            <X className="size-4" />
          </D.Close>
        </div>
        <div className="flex-1 overflow-y-auto">{children}</div>
        {footer && <div className="flex gap-2 border-t border-border px-5 py-3">{footer}</div>}
      </D.Content>
    </D.Portal>
  );
}
