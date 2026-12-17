import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react';
import type { ReactNode } from 'react';

import { cn } from '@/lib/utils/cn';

const TONES = {
  info: { cls: 'border-primary/25 bg-primary-soft text-primary-text', Icon: Info },
  success: { cls: 'border-success/25 bg-success-soft text-success-text', Icon: CheckCircle2 },
  warning: { cls: 'border-warning/30 bg-warning-soft text-warning-text', Icon: AlertTriangle },
  danger: { cls: 'border-danger/25 bg-danger-soft text-danger-text', Icon: XCircle },
} as const;

export function Alert({
  tone = 'info',
  title,
  children,
  action,
  className,
}: {
  tone?: keyof typeof TONES;
  title?: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  const { cls, Icon } = TONES[tone];
  return (
    <div
      role={tone === 'danger' || tone === 'warning' ? 'alert' : 'status'}
      className={cn(
        'flex flex-wrap items-start gap-3 rounded-[var(--radius-card)] border px-4 py-3 text-sm',
        cls,
        className,
      )}
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={cn(title && 'mt-0.5', 'opacity-95')}>{children}</div>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
