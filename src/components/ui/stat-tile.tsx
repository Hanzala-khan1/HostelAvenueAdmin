import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { cn } from '@/lib/utils/cn';

import type { BadgeTone } from './badge';

const ICON_TONES: Record<BadgeTone, string> = {
  neutral: 'bg-neutral-soft text-neutral-text',
  primary: 'bg-primary-soft text-primary-text',
  success: 'bg-success-soft text-success-text',
  warning: 'bg-warning-soft text-warning-text',
  danger: 'bg-danger-soft text-danger-text',
  accent: 'bg-accent-soft text-accent-text',
};

export function StatTile({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'primary',
  className,
}: {
  label: ReactNode;
  value: ReactNode;
  hint?: ReactNode;
  icon?: LucideIcon;
  tone?: BadgeTone;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex items-start gap-3 rounded-[var(--radius-card)] border border-border bg-surface p-4 shadow-soft',
        className,
      )}
    >
      {Icon && (
        <span
          className={cn(
            'grid size-10 shrink-0 place-items-center rounded-[10px]',
            ICON_TONES[tone],
          )}
        >
          <Icon className="size-5" aria-hidden />
        </span>
      )}
      <div className="min-w-0">
        <p className="line-clamp-2 text-xs text-muted">{label}</p>
        <p className="num mt-0.5 text-xl font-semibold tracking-tight text-fg">{value}</p>
        {hint && <p className="mt-0.5 text-2xs text-muted">{hint}</p>}
      </div>
    </div>
  );
}
