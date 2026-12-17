'use client';

import { KeyRound, LogOut } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useLogout } from '@/hooks/use-session';
import { Link, useRouter } from '@/i18n/navigation';
import type { MeResponse } from '@/lib/api/types';
import { formatPhone } from '@/lib/format';

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');
}

export function UserMenu({ me }: { me: MeResponse }) {
  const t = useTranslations('shell');
  const logout = useLogout();
  const router = useRouter();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={t('userMenu')} className="rounded-full">
          <span className="num grid size-8 place-items-center rounded-full bg-primary-soft text-xs font-semibold text-primary-text">
            {initials(me.user.name)}
          </span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-60">
        <DropdownMenuLabel className="flex flex-col gap-0.5 py-2">
          <span className="truncate text-sm font-semibold text-fg">{me.user.name}</span>
          <span className="num text-start text-2xs">{formatPhone(me.user.phone)}</span>
          <span className="text-2xs text-primary-text">{t(`roles.${me.user.role}`)}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/account">
            <KeyRound />
            {t('changePassword')}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem
          icon={<LogOut />}
          tone="danger"
          onSelect={() => logout.mutate(undefined, { onSettled: () => router.replace('/login') })}
        >
          {t('logout')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
