'use client';

import {
  BarChart3,
  BedDouble,
  Building,
  CreditCard,
  FileUp,
  LayoutDashboard,
  LifeBuoy,
  Receipt,
  ShieldCheck,
  Users,
  UsersRound,
  Inbox,
  TrendingUp,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useMemo, type ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import {
  HostelContext,
  useEndSupport,
  useHostelDetail,
  useStartSupport,
  type HostelContextValue,
} from '@/hooks/use-hostel';
import { Link, usePathname, useRouter } from '@/i18n/navigation';
import { ApiError, isApiError } from '@/lib/api/errors';
import type { MeResponse, Permission } from '@/lib/api/types';
import { formatDate } from '@/lib/format';

import { AppShell, type NavGroup } from './app-shell';
import { HostelSwitcher } from './hostel-switcher';
import { PageSkeletonShell } from './page-skeleton-shell';
import { ErrorState } from './states';

function Banner({
  tone,
  children,
  action,
}: {
  tone: 'danger' | 'warning' | 'info' | 'support';
  children: ReactNode;
  action?: ReactNode;
}) {
  const cls = {
    danger: 'bg-danger-soft text-danger-text border-danger/20',
    warning: 'bg-warning-soft text-warning-text border-warning/25',
    info: 'bg-primary-soft text-primary-text border-primary/20',
    support: 'bg-accent text-sidebar border-accent',
  }[tone];
  return (
    <div
      role={tone === 'info' ? 'status' : 'alert'}
      className={`flex flex-wrap items-center justify-center gap-x-3 gap-y-1 border-b px-4 py-2 text-center text-xs font-medium sm:text-sm ${cls}`}
    >
      <span>{children}</span>
      {action}
    </div>
  );
}

/** The owner / warden dashboard frame for `/hostels/:hostelId/*` (also admin support mode). */
export function HostelShell({
  me,
  hostelId,
  children,
}: {
  me: MeResponse;
  hostelId: string;
  children: ReactNode;
}) {
  const t = useTranslations('shell');
  const tn = useTranslations('nav');
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const summary = me.hostels.find((h) => h.id === hostelId) ?? null;
  const isAdmin = me.user.role === 'SUPER_ADMIN';
  const detail = useHostelDetail(hostelId);
  const startSupport = useStartSupport();
  const endSupport = useEndSupport();

  const supportMode = isAdmin && detail.isSuccess;
  const subscriptionRequired = isApiError(detail.error, 'SUBSCRIPTION_REQUIRED');

  const ctx = useMemo<HostelContextValue>(() => {
    const permissions = new Set<Permission>(summary?.permissions ?? []);
    const subscription = detail.data?.subscription ?? summary?.subscription ?? undefined;
    return {
      hostelId,
      summary,
      hostel: detail.data,
      name: detail.data?.name ?? summary?.name ?? '',
      isOwner: summary?.via === 'OWNER' || supportMode,
      supportMode,
      subscription,
      readOnly: Boolean(subscription?.readOnly) || subscriptionRequired,
      can: (p) => supportMode || summary?.via === 'OWNER' || permissions.has(p),
    };
  }, [hostelId, summary, detail.data, supportMode, subscriptionRequired]);

  const base = `/hostels/${hostelId}`;
  const groups = useMemo<NavGroup[]>(() => {
    const { can, isOwner } = ctx;
    const main: NavGroup = {
      items: [
        { href: base, label: tn('overview'), icon: LayoutDashboard, exact: true, primary: true },
        { href: `${base}/rooms`, label: tn('rooms'), icon: BedDouble, primary: true },
        ...(can('RESIDENTS_READ')
          ? [{ href: `${base}/residents`, label: tn('residents'), icon: Users, primary: true }]
          : []),
        ...(can('BILLING_READ')
          ? [{ href: `${base}/billing`, label: tn('billing'), icon: Receipt, primary: true }]
          : []),
        ...(can('SEAT_REQUESTS_READ')
          ? [{ href: `${base}/seat-requests`, label: tn('seatRequests'), icon: Inbox }]
          : []),
      ],
    };
    const manage: NavGroup = {
      label: tn('manage'),
      items: [
        { href: `${base}/leads`, label: tn('leads'), icon: TrendingUp },
        ...(can('REPORTS_READ')
          ? [{ href: `${base}/reports`, label: tn('reports'), icon: BarChart3 }]
          : []),
        ...(can('IMPORT') ? [{ href: `${base}/import`, label: tn('import'), icon: FileUp }] : []),
        ...(isOwner ? [{ href: `${base}/staff`, label: tn('staff'), icon: UsersRound }] : []),
      ],
    };
    const setup: NavGroup = {
      label: tn('setup'),
      items: [
        ...(can('HOSTEL_PROFILE_WRITE')
          ? [{ href: `${base}/profile`, label: tn('profile'), icon: Building }]
          : []),
        ...(isOwner
          ? [{ href: `${base}/subscription`, label: tn('subscription'), icon: CreditCard }]
          : []),
      ],
    };
    const admin: NavGroup[] = isAdmin
      ? [
          {
            label: t('admin'),
            items: [{ href: '/admin', label: t('adminPanel'), icon: ShieldCheck, exact: true }],
          },
        ]
      : [];
    return [main, manage, setup, ...admin].filter((g) => g.items.length > 0);
  }, [ctx, base, tn, t, isAdmin]);

  const switcher = isAdmin ? (
    <span className="flex min-w-0 items-center gap-2 px-2 text-sm font-semibold">
      <LifeBuoy className="size-4 shrink-0 text-accent-text" aria-hidden />
      <span className="truncate">{ctx.name}</span>
    </span>
  ) : (
    <HostelSwitcher me={me} currentId={hostelId} currentName={ctx.name} />
  );

  // --- Not one of the user's hostels (owner / staff): 404 page, nothing else.
  if (!isAdmin && !summary) {
    return (
      <AppShell me={me} groups={[]} switcher={null}>
        <div className="grid place-items-center py-16">
          <ErrorState
            error={new ApiError({ status: 404, code: 'NOT_FOUND', message: 'Not your hostel' })}
            homeHref="/"
          />
        </div>
      </AppShell>
    );
  }

  // --- Admin without a support session for this hostel.
  if (isAdmin && detail.isError && !subscriptionRequired) {
    const needsSession = isApiError(detail.error, 'FORBIDDEN');
    return (
      <AppShell me={me} groups={groups} switcher={switcher}>
        <div className="grid place-items-center py-16">
          {needsSession ? (
            <EmptyState
              icon={LifeBuoy}
              title={t('startSupport')}
              description={t('supportNeeded')}
              className="w-full max-w-md border-solid bg-surface"
              action={
                <Button
                  loading={startSupport.isPending}
                  onClick={() =>
                    startSupport.mutate(hostelId, { onSuccess: () => void detail.refetch() })
                  }
                >
                  {t('startSupport')}
                </Button>
              }
            />
          ) : (
            <ErrorState
              error={detail.error}
              onRetry={() => void detail.refetch()}
              homeHref="/admin/hostels"
            />
          )}
        </div>
      </AppShell>
    );
  }

  // --- Banners
  const sub = ctx.subscription;
  const subscriptionHref = `${base}/subscription`;
  const banners = (
    <>
      {supportMode && (
        <Banner
          tone="support"
          action={
            <Button
              size="sm"
              variant="secondary"
              loading={endSupport.isPending}
              onClick={() =>
                endSupport.mutate(undefined, {
                  onSuccess: () => router.replace(`/admin/hostels/${hostelId}`),
                })
              }
            >
              {t('endSupport')}
            </Button>
          }
        >
          {t('supportBanner', { hostel: ctx.name })}
        </Banner>
      )}
      {!supportMode && sub?.readOnly && !subscriptionRequired && (
        <Banner
          tone="danger"
          action={
            ctx.isOwner && (
              <Link href={subscriptionHref} className="font-semibold underline underline-offset-2">
                {t('payNow')}
              </Link>
            )
          }
        >
          {t('readOnlyBanner')}
        </Banner>
      )}
      {!supportMode && sub?.status === 'PAST_DUE' && !sub.readOnly && sub.readOnlyFrom && (
        <Banner
          tone="warning"
          action={
            ctx.isOwner && (
              <Link href={subscriptionHref} className="font-semibold underline underline-offset-2">
                {t('payNow')}
              </Link>
            )
          }
        >
          {t('pastDueBanner', { date: formatDate(sub.readOnlyFrom, locale) })}
        </Banner>
      )}
    </>
  );

  // --- 403 SUBSCRIPTION_REQUIRED: only the subscription routes are reachable (owner).
  if (subscriptionRequired && !pathname.startsWith(subscriptionHref)) {
    return (
      <HostelContext.Provider value={ctx}>
        <AppShell
          me={me}
          groups={
            ctx.isOwner
              ? [
                  {
                    items: [
                      { href: subscriptionHref, label: tn('subscription'), icon: CreditCard },
                    ],
                  },
                ]
              : []
          }
          switcher={switcher}
        >
          <div className="grid place-items-center py-10 sm:py-16">
            <EmptyState
              icon={CreditCard}
              title={t('gateTitle')}
              description={ctx.isOwner ? t('gateBody') : t('gateStaff')}
              className="w-full max-w-lg border-solid bg-surface py-14"
              action={
                ctx.isOwner && (
                  <Button asChild size="lg">
                    <Link href={subscriptionHref}>{t('gateCta')}</Link>
                  </Button>
                )
              }
            />
          </div>
        </AppShell>
      </HostelContext.Provider>
    );
  }

  return (
    <HostelContext.Provider value={ctx}>
      <AppShell
        me={me}
        groups={
          subscriptionRequired
            ? [{ items: [{ href: subscriptionHref, label: tn('subscription'), icon: CreditCard }] }]
            : groups
        }
        switcher={switcher}
        banners={banners}
      >
        {detail.isPending && isAdmin ? <PageSkeletonShell /> : children}
      </AppShell>
    </HostelContext.Provider>
  );
}
