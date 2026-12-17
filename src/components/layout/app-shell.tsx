'use client';

import type { LucideIcon } from 'lucide-react';
import { Menu, MessageCircle, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState, type ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { Link, usePathname } from '@/i18n/navigation';
import type { MeResponse } from '@/lib/api/types';
import { whatsappSupportUrl } from '@/lib/support';
import { cn } from '@/lib/utils/cn';

import { Brand } from './brand';
import { LocaleSwitch } from './locale-switch';
import { NotificationBell } from './notification-bell';
import { ThemeToggle } from './theme-toggle';
import { UserMenu } from './user-menu';

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Active only on the exact path (e.g. the overview at the hostel root). */
  exact?: boolean;
  /** Shown in the mobile bottom bar (max 4). */
  primary?: boolean;
};
export type NavGroup = { label?: string; items: NavItem[] };

const COLLAPSE_KEY = 'ha-sidebar-collapsed';

function isActive(pathname: string, item: NavItem): boolean {
  return item.exact
    ? pathname === item.href
    : pathname === item.href || pathname.startsWith(`${item.href}/`);
}

function NavList({
  groups,
  collapsed,
  onNavigate,
  dark,
}: {
  groups: NavGroup[];
  collapsed?: boolean;
  onNavigate?: () => void;
  /** Rendered on the midnight-navy sidebar. */
  dark?: boolean;
}) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-col gap-5">
      {groups.map((group, i) => (
        <div key={group.label ?? i} className="flex flex-col gap-0.5">
          {group.label && !collapsed && (
            <p
              className={cn(
                'px-3 pb-1 text-2xs font-semibold tracking-wide uppercase',
                dark ? 'text-sidebar-muted' : 'text-muted',
              )}
            >
              {group.label}
            </p>
          )}
          {group.items.map((item) => {
            const active = isActive(pathname, item);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                aria-current={active ? 'page' : undefined}
                title={collapsed ? item.label : undefined}
                className={cn(
                  'group relative flex min-h-9 items-center gap-3 rounded-[10px] px-3 text-sm font-medium transition-colors duration-150',
                  dark
                    ? 'text-sidebar-muted hover:bg-sidebar-hover hover:text-sidebar-fg'
                    : 'text-muted hover:bg-surface-2 hover:text-fg',
                  active &&
                    (dark
                      ? 'bg-sidebar-active text-sidebar-active-fg before:absolute before:inset-y-2 before:start-0 before:w-0.5 before:rounded-full before:bg-accent hover:bg-sidebar-active hover:text-sidebar-active-fg'
                      : 'bg-primary-soft text-primary-text hover:bg-primary-soft hover:text-primary-text'),
                  collapsed && 'justify-center px-0',
                )}
              >
                <item.icon className="size-[18px] shrink-0" aria-hidden />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

function SupportLink({ collapsed, dark }: { collapsed?: boolean; dark?: boolean }) {
  const t = useTranslations('common');
  const url = whatsappSupportUrl();
  if (!url) return null;
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      title={collapsed ? t('support') : undefined}
      className={cn(
        'flex min-h-9 items-center gap-3 rounded-[10px] px-3 text-sm',
        dark
          ? 'text-sidebar-muted hover:bg-sidebar-hover hover:text-sidebar-fg'
          : 'text-muted hover:bg-surface-2 hover:text-fg',
        collapsed && 'justify-center px-0',
      )}
    >
      <MessageCircle className="size-[18px] shrink-0" aria-hidden />
      {!collapsed && t('support')}
    </a>
  );
}

export function AppShell({
  me,
  groups,
  switcher,
  banners,
  children,
}: {
  me: MeResponse;
  groups: NavGroup[];
  /** Top-bar control next to the menu (hostel switcher, admin title). */
  switcher?: ReactNode;
  /** Full-width banners above the content (read-only, support mode, trial). */
  banners?: ReactNode;
  children: ReactNode;
}) {
  const t = useTranslations('nav');
  const tc = useTranslations('common');
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem(COLLAPSE_KEY) === '1');
    } catch {
      /* storage unavailable */
    }
  }, []);

  function toggleCollapsed() {
    setCollapsed((c) => {
      try {
        localStorage.setItem(COLLAPSE_KEY, c ? '0' : '1');
      } catch {
        /* storage unavailable */
      }
      return !c;
    });
  }

  const primary = groups
    .flatMap((g) => g.items)
    .filter((i) => i.primary)
    .slice(0, 4);

  return (
    <div className="min-h-dvh">
      <a
        href="#main"
        className="sr-only z-[60] rounded-md bg-surface px-3 py-2 focus:not-sr-only focus:fixed focus:start-3 focus:top-3"
      >
        {t('skipToContent')}
      </a>

      {/* Desktop sidebar */}
      <aside
        data-navy-panel
        className={cn(
          'fixed inset-y-0 start-0 z-30 hidden flex-col border-e border-sidebar-border bg-sidebar text-sidebar-fg transition-[width] duration-200 lg:flex',
          collapsed ? 'w-[68px]' : 'w-64',
        )}
      >
        <div
          className={cn(
            'flex h-14 items-center border-b border-sidebar-border px-4',
            collapsed && 'justify-center px-0',
          )}
        >
          <Link href="/" className="min-w-0 rounded-md">
            <Brand name={tc('appName')} collapsed={collapsed} onDark />
          </Link>
        </div>
        <div className="flex-1 scrollbar-thin overflow-y-auto px-3 py-4">
          <NavList groups={groups} collapsed={collapsed} dark />
        </div>
        <div className="flex flex-col gap-0.5 border-t border-sidebar-border px-3 py-3">
          <SupportLink collapsed={collapsed} dark />
          <button
            type="button"
            onClick={toggleCollapsed}
            className={cn(
              'flex min-h-9 items-center gap-3 rounded-[10px] px-3 text-sm text-sidebar-muted hover:bg-sidebar-hover hover:text-sidebar-fg',
              collapsed && 'justify-center px-0',
            )}
            aria-label={collapsed ? t('expand') : t('collapse')}
          >
            {collapsed ? (
              <PanelLeftOpen className="size-[18px] rtl:-scale-x-100" />
            ) : (
              <PanelLeftClose className="size-[18px] rtl:-scale-x-100" />
            )}
            {!collapsed && t('collapse')}
          </button>
        </div>
      </aside>

      <div
        className={cn(
          'flex min-h-dvh flex-col transition-[padding] duration-200',
          collapsed ? 'lg:ps-[68px]' : 'lg:ps-64',
        )}
      >
        {/* Top bar */}
        <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b border-border bg-surface/85 px-3 backdrop-blur-md sm:px-5">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            aria-label={t('openMenu')}
            onClick={() => setMobileOpen(true)}
          >
            <Menu />
          </Button>
          <div className="min-w-0 flex-1">{switcher}</div>
          <div className="flex items-center gap-0.5">
            <NotificationBell />
            <LocaleSwitch compact />
            <span className="hidden sm:inline-flex">
              <ThemeToggle />
            </span>
            <UserMenu me={me} />
          </div>
        </header>

        {banners}

        <main
          id="main"
          className={cn(
            'mx-auto w-full max-w-7xl flex-1 px-4 py-5 sm:px-6 sm:py-7',
            primary.length > 0 && 'pb-24 lg:pb-7',
          )}
        >
          {children}
        </main>
      </div>

      {/* Mobile bottom navigation */}
      {primary.length > 0 && (
        <nav
          aria-label={t('main')}
          className="fixed inset-x-0 bottom-0 z-30 grid border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
          style={{ gridTemplateColumns: `repeat(${primary.length + 1}, minmax(0, 1fr))` }}
        >
          {primary.map((item) => {
            const active = isActive(pathname, item);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex h-16 flex-col items-center justify-center gap-1 text-2xs font-medium text-muted transition-colors',
                  active && 'text-primary-text',
                )}
              >
                <item.icon className="size-5" aria-hidden />
                <span className="max-w-full truncate px-1">{item.label}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="flex h-16 flex-col items-center justify-center gap-1 text-2xs font-medium text-muted"
          >
            <Menu className="size-5" aria-hidden />
            {t('more')}
          </button>
        </nav>
      )}

      {/* Mobile drawer */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent
          title={tc('appName')}
          side="start"
          closeLabel={t('closeMenu')}
          className="w-72"
        >
          <div className="flex flex-col gap-4 px-3 py-4">
            <NavList groups={groups} onNavigate={() => setMobileOpen(false)} />
            <div className="flex flex-col gap-0.5 border-t border-border pt-3">
              <SupportLink />
              <div className="px-1">
                <ThemeToggle withLabel />
              </div>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
