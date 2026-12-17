import { Building2 } from 'lucide-react';

import { cn } from '@/lib/utils/cn';

/** Midnight-navy tile with a champagne-gold mark; a gold hairline keeps it visible on the navy sidebar. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        'grid size-8 shrink-0 place-items-center rounded-[9px] bg-sidebar text-accent shadow-soft ring-1 ring-accent/40',
        className,
      )}
    >
      <Building2 className="size-[18px]" strokeWidth={2} />
    </span>
  );
}

export function Brand({
  name,
  collapsed,
  onDark,
}: {
  name: string;
  collapsed?: boolean;
  /** Rendered on the navy sidebar / brand panel. */
  onDark?: boolean;
}) {
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <BrandMark />
      {!collapsed && (
        <span
          className={cn(
            'title-serif truncate text-base',
            onDark ? 'text-sidebar-fg' : 'text-heading',
          )}
        >
          {name}
        </span>
      )}
    </span>
  );
}
