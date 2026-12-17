'use client';

import { Bell, BellOff, CheckCheck } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { LoadMore } from '@/components/ui/load-more';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import {
  useMarkAllRead,
  useMarkRead,
  useNotificationList,
  useUnreadCount,
} from '@/hooks/use-notifications';
import { useRouter } from '@/i18n/navigation';
import type { Notification } from '@/lib/api/types';
import { formatRelative } from '@/lib/format';
import { cn } from '@/lib/utils/cn';

/**
 * API links → dashboard routes (`/hostels/:hostelId/<page>`):
 * - `/h/:hostelId/<page>` (newer notifications; `overview` is the hostel home),
 * - `/dashboard/<page>` without the hostel (older ones, API_GAPS.md #4) → the notification's hostel.
 * Other links (`/admin/...`) are used as they are.
 */
function appPath(n: Notification): string | null {
  if (!n.link) return null;
  const short = /^\/h\/([^/]+)(\/.*)?$/.exec(n.link);
  if (short) {
    const rest = short[2] === '/overview' ? '' : (short[2] ?? '');
    return `/hostels/${short[1]}${rest}`;
  }
  if (n.link.startsWith('/dashboard')) {
    if (!n.hostelId) return '/';
    const rest = n.link.slice('/dashboard'.length);
    return `/hostels/${n.hostelId}${rest}`;
  }
  return n.link;
}

export function NotificationBell() {
  const t = useTranslations('shell');
  const tc = useTranslations('common');
  const locale = useLocale();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const unread = useUnreadCount();
  const list = useNotificationList(open);
  const markRead = useMarkRead();
  const markAll = useMarkAllRead();
  const count = unread.data ?? 0;

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        className="relative"
        aria-label={`${t('notifications')} — ${t('unreadCount', { count })}`}
        onClick={() => setOpen(true)}
      >
        <Bell />
        {count > 0 && (
          <span className="num absolute end-1.5 top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-danger px-1 text-[10px] font-semibold text-white ring-2 ring-surface">
            {count > 99 ? '99+' : count}
          </span>
        )}
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          title={t('notifications')}
          description={t('unreadCount', { count })}
          closeLabel={tc('close')}
          footer={
            count > 0 ? (
              <Button
                variant="secondary"
                size="sm"
                loading={markAll.isPending}
                onClick={() => markAll.mutate()}
              >
                <CheckCheck /> {t('markAllRead')}
              </Button>
            ) : undefined
          }
        >
          {list.isPending ? (
            <div className="flex flex-col gap-2 p-4">
              {Array.from({ length: 4 }, (_, i) => (
                <Skeleton key={i} className="h-16" />
              ))}
            </div>
          ) : list.rows.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-6 py-16 text-center text-sm text-muted">
              <BellOff className="size-6" aria-hidden />
              {t('noNotifications')}
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {list.rows.map((n) => {
                const path = appPath(n);
                const title = t.has(`notificationTypes.${n.type}`)
                  ? t(`notificationTypes.${n.type}`)
                  : n.title;
                return (
                  <li key={n.id}>
                    <button
                      type="button"
                      className={cn(
                        'flex w-full gap-3 px-5 py-3.5 text-start transition-colors hover:bg-surface-2',
                        !n.readAt && 'bg-primary-soft/40',
                      )}
                      onClick={() => {
                        if (!n.readAt) markRead.mutate(n.id);
                        if (path) {
                          setOpen(false);
                          router.push(path);
                        }
                      }}
                    >
                      <span
                        aria-hidden
                        className={cn(
                          'mt-2 size-2 shrink-0 rounded-full',
                          n.readAt ? 'bg-transparent' : 'bg-primary',
                        )}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium text-fg">{title}</span>
                        {locale === 'en' && n.body && (
                          <span className="mt-0.5 block text-xs text-muted">{n.body}</span>
                        )}
                        <span className="mt-1 block text-2xs text-muted">
                          {formatRelative(n.createdAt, locale)}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          <div className="flex justify-center p-3">
            <LoadMore
              hasNextPage={list.hasNextPage}
              isFetchingNextPage={list.isFetchingNextPage}
              fetchNextPage={list.fetchNextPage}
              label={tc('loadMore')}
            />
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
