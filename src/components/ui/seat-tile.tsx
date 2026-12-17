'use client';

import { cn } from '@/lib/utils/cn';

import { Spinner } from './spinner';

/** Seat colours are identical to the public site (green / amber / rose / slate). */
export type SeatTone = 'AVAILABLE' | 'NEXT_MONTH' | 'OCCUPIED' | 'UNKNOWN';

const TONES: Record<SeatTone, string> = {
  AVAILABLE:
    'border-success/40 bg-success-soft text-success-text hover:border-success data-[selected=true]:ring-success/40',
  NEXT_MONTH:
    'border-warning/40 bg-warning-soft text-warning-text hover:border-warning data-[selected=true]:ring-warning/40',
  OCCUPIED:
    'border-danger/40 bg-danger-soft text-danger-text hover:border-danger data-[selected=true]:ring-danger/40',
  UNKNOWN: 'border-border bg-neutral-soft text-neutral-text',
};

const DOT: Record<SeatTone, string> = {
  AVAILABLE: 'bg-success',
  NEXT_MONTH: 'bg-warning',
  OCCUPIED: 'bg-danger',
  UNKNOWN: 'bg-neutral',
};

export function SeatTile({
  label,
  status,
  sublabel,
  statusLabel,
  selected,
  pending,
  disabled,
  onClick,
}: {
  label: string;
  status: SeatTone;
  /** e.g. resident name or "from 1 Jan" */
  sublabel?: string;
  /** Translated status for screen readers. */
  statusLabel: string;
  selected?: boolean;
  pending?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || !onClick}
      data-selected={selected}
      aria-pressed={selected}
      aria-label={`${label} — ${statusLabel}${sublabel ? ` — ${sublabel}` : ''}`}
      className={cn(
        'group relative flex min-h-16 min-w-0 flex-col items-start justify-between gap-1 rounded-[10px] border p-2.5 text-start transition-[border-color,transform,box-shadow] duration-150 active:scale-[0.97] disabled:cursor-default disabled:active:scale-100 data-[selected=true]:ring-3',
        TONES[status],
      )}
    >
      <span className="flex w-full items-center justify-between gap-1">
        <span className="num truncate text-sm font-semibold">{label}</span>
        {pending ? (
          <Spinner className="size-3.5" />
        ) : (
          <span aria-hidden className={cn('size-2 shrink-0 rounded-full', DOT[status])} />
        )}
      </span>
      <span className="w-full truncate text-2xs opacity-90">{sublabel ?? statusLabel}</span>
    </button>
  );
}

export function SeatLegend({ labels }: { labels: Record<Exclude<SeatTone, 'UNKNOWN'>, string> }) {
  return (
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-2xs text-muted">
      {(Object.keys(labels) as Exclude<SeatTone, 'UNKNOWN'>[]).map((k) => (
        <li key={k} className="flex items-center gap-1.5">
          <span aria-hidden className={cn('size-2.5 rounded-full', DOT[k])} />
          {labels[k]}
        </li>
      ))}
    </ul>
  );
}
