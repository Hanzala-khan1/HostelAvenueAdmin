import type { ReactNode } from 'react';

import { cn } from '@/lib/utils/cn';

export function PageHeader({
  title,
  description,
  actions,
  back,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  /** A back link element rendered above the title. */
  back?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn('mb-5 flex flex-col gap-3 sm:mb-6', className)}>
      {back}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="title-serif text-xl text-heading sm:text-2xl">{title}</h1>
          {description && <p className="mt-1 max-w-2xl text-sm text-muted">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </header>
  );
}

/** Horizontal filter row; wraps on phones. */
export function FilterBar({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      role="search"
      className={cn(
        'mb-4 flex flex-wrap items-end gap-2 rounded-[var(--radius-card)] border border-border bg-surface p-3 shadow-soft [&>*]:min-w-[10rem] [&>*]:flex-1 sm:[&>*]:flex-none',
        className,
      )}
    >
      {children}
    </div>
  );
}
