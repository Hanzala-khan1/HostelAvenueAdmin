'use client';

import { Check, ChevronsUpDown, Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Link } from '@/i18n/navigation';
import type { MeResponse } from '@/lib/api/types';

import { hostelStatusTone } from './status-tones';

/** FR-14: switch between the owner's hostels / the warden's assignments. */
export function HostelSwitcher({
  me,
  currentId,
  currentName,
}: {
  me: MeResponse;
  currentId: string;
  currentName: string;
}) {
  const t = useTranslations('shell');
  const current = me.hostels.find((h) => h.id === currentId);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex h-10 max-w-full min-w-0 items-center gap-2 rounded-[10px] px-2 text-start transition-colors hover:bg-surface-2 sm:max-w-80">
        <span className="grid size-7 shrink-0 place-items-center rounded-[8px] bg-primary-soft text-xs font-semibold text-primary-text">
          {currentName.slice(0, 1).toUpperCase()}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm leading-tight font-semibold">{currentName}</span>
          {current && (
            <span className="block truncate text-2xs leading-tight text-muted">
              {t(`hostelStatus.${current.status}`)}
            </span>
          )}
        </span>
        <ChevronsUpDown className="size-4 shrink-0 text-muted" aria-hidden />
        <span className="sr-only">{t('hostelSwitcher')}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-72">
        <DropdownMenuLabel>{t('myHostels')}</DropdownMenuLabel>
        {me.hostels.map((h) => (
          <DropdownMenuItem key={h.id} asChild>
            <Link href={`/hostels/${h.id}`} className="flex items-center gap-2">
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{h.name}</span>
                <span className="mt-0.5 flex gap-1">
                  <Badge tone={hostelStatusTone(h.status)}>{t(`hostelStatus.${h.status}`)}</Badge>
                  {h.via === 'STAFF' && <Badge>{t('viaStaff')}</Badge>}
                </span>
              </span>
              {h.id === currentId && <Check className="!text-primary-text" />}
            </Link>
          </DropdownMenuItem>
        ))}
        {me.user.role === 'OWNER' && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/hostels/new">
                <Plus />
                {t('addHostel')}
              </Link>
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
