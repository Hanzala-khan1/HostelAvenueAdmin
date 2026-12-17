'use client';

import { DropdownMenu as M } from 'radix-ui';
import type { ComponentPropsWithoutRef, ReactNode } from 'react';

import { cn } from '@/lib/utils/cn';

export const DropdownMenu = M.Root;
export const DropdownMenuTrigger = M.Trigger;

export function DropdownMenuContent({
  className,
  align = 'end',
  ...props
}: ComponentPropsWithoutRef<typeof M.Content>) {
  return (
    <M.Portal>
      <M.Content
        align={align}
        sideOffset={6}
        className={cn(
          'z-50 min-w-44 overflow-hidden rounded-[var(--radius-control)] border border-border bg-surface p-1 shadow-pop data-[state=open]:animate-fade-in',
          className,
        )}
        {...props}
      />
    </M.Portal>
  );
}

export function DropdownMenuItem({
  className,
  icon,
  tone,
  children,
  asChild,
  ...props
}: ComponentPropsWithoutRef<typeof M.Item> & { icon?: ReactNode; tone?: 'danger' }) {
  return (
    <M.Item
      className={cn(
        'flex cursor-pointer items-center gap-2 rounded-[8px] px-2.5 py-2 text-sm outline-none select-none data-[disabled]:pointer-events-none data-[disabled]:opacity-50 data-[highlighted]:bg-surface-2 [&_svg]:size-4 [&_svg]:text-muted',
        tone === 'danger' &&
          'text-danger-text data-[highlighted]:bg-danger-soft [&_svg]:text-danger-text',
        className,
      )}
      asChild={asChild}
      {...props}
    >
      {/* With asChild the single child (e.g. a Link) must contain its own icon. */}
      {asChild ? (
        children
      ) : (
        <>
          {icon}
          {children}
        </>
      )}
    </M.Item>
  );
}

export function DropdownMenuLabel({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof M.Label>) {
  return (
    <M.Label
      className={cn('px-2.5 py-1.5 text-2xs font-medium text-muted', className)}
      {...props}
    />
  );
}

export function DropdownMenuSeparator() {
  return <M.Separator className="-mx-1 my-1 h-px bg-border" />;
}
