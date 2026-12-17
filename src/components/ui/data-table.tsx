'use client';

import { MoreHorizontal } from 'lucide-react';
import type { ReactNode } from 'react';

import { cn } from '@/lib/utils/cn';

import { Button } from './button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from './dropdown-menu';
import { Skeleton } from './skeleton';

export type Column<T> = {
  key: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  className?: string;
  align?: 'start' | 'end';
  /**
   * Mobile card role: `title` (bold first line), `subtitle` (muted second line), `meta`
   * (label: value grid, default) or `hidden`.
   */
  mobile?: 'title' | 'subtitle' | 'meta' | 'hidden';
};

/**
 * Data table on md+ (sticky header, hover rows, row action menu) and stacked cards on phones.
 * Pagination is a footer ("Load more") — lists are always cursor-paginated.
 */
export function DataTable<T>({
  rows,
  columns,
  rowKey,
  onRowClick,
  rowActions,
  actionsLabel = 'Actions',
  loading,
  empty,
  footer,
  caption,
}: {
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
  /** DropdownMenuItem elements for the row menu. */
  rowActions?: (row: T) => ReactNode;
  actionsLabel?: string;
  loading?: boolean;
  empty?: ReactNode;
  footer?: ReactNode;
  caption?: string;
}) {
  if (loading) {
    return (
      <div className="flex flex-col gap-2" aria-busy>
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-14 w-full" />
        ))}
      </div>
    );
  }
  if (rows.length === 0 && empty) return <>{empty}</>;

  const title = columns.find((c) => c.mobile === 'title') ?? columns[0];
  const subtitle = columns.find((c) => c.mobile === 'subtitle');
  const meta = columns.filter((c) => c !== title && c !== subtitle && c.mobile !== 'hidden');

  const menu = (row: T) =>
    rowActions ? (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={actionsLabel}
            onClick={(e) => e.stopPropagation()}
          >
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent onClick={(e) => e.stopPropagation()}>
          {rowActions(row)}
        </DropdownMenuContent>
      </DropdownMenu>
    ) : null;

  return (
    <div>
      {/* Desktop / tablet */}
      <div className="hidden overflow-hidden rounded-[var(--radius-card)] border border-border bg-surface shadow-soft md:block">
        <div className="max-h-[70vh] scrollbar-thin overflow-auto">
          <table className="w-full border-collapse text-sm">
            {caption && <caption className="sr-only">{caption}</caption>}
            <thead className="sticky top-0 z-10 bg-surface-2/95 backdrop-blur">
              <tr>
                {columns.map((c) => (
                  <th
                    key={c.key}
                    scope="col"
                    className={cn(
                      'border-b border-border px-4 py-2.5 text-start text-2xs font-semibold tracking-wide text-muted uppercase',
                      c.align === 'end' && 'text-end',
                      c.className,
                    )}
                  >
                    {c.header}
                  </th>
                ))}
                {rowActions && (
                  <th className="w-12 border-b border-border">
                    <span className="sr-only">{actionsLabel}</span>
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr
                  key={rowKey(row)}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={cn(
                    'border-b border-border transition-colors duration-150 last:border-b-0 hover:bg-surface-2/60',
                    onRowClick && 'cursor-pointer',
                  )}
                >
                  {columns.map((c) => (
                    <td
                      key={c.key}
                      className={cn(
                        'px-4 py-3 align-middle',
                        c.align === 'end' && 'text-end',
                        c.className,
                      )}
                    >
                      {c.cell(row)}
                    </td>
                  ))}
                  {rowActions && <td className="px-2 text-end">{menu(row)}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Phones: stacked cards */}
      <ul className="flex flex-col gap-2 md:hidden">
        {rows.map((row) => (
          <li
            key={rowKey(row)}
            className={cn(
              'rounded-[var(--radius-card)] border border-border bg-surface p-3.5 shadow-soft',
              onRowClick && 'cursor-pointer active:bg-surface-2',
            )}
            onClick={onRowClick ? () => onRowClick(row) : undefined}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="font-semibold text-fg">{title?.cell(row)}</div>
                {subtitle && <div className="mt-0.5 text-xs text-muted">{subtitle.cell(row)}</div>}
              </div>
              {menu(row)}
            </div>
            {meta.length > 0 && (
              <dl className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1.5 border-t border-border pt-2.5 text-xs">
                {meta.map((c) => (
                  <div key={c.key} className="min-w-0">
                    <dt className="text-2xs text-muted">{c.header}</dt>
                    <dd className="truncate text-fg">{c.cell(row)}</dd>
                  </div>
                ))}
              </dl>
            )}
          </li>
        ))}
      </ul>

      {footer && <div className="mt-3 flex justify-center">{footer}</div>}
    </div>
  );
}
