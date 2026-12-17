import type { MeResponse } from '@/lib/api/types';

/** Where a user lands after login (FR-1 "After login"). `null` = not allowed in this app. */
export function homePathFor(me: MeResponse): string | null {
  switch (me.user.role) {
    case 'SUPER_ADMIN':
      return '/admin';
    case 'OWNER':
    case 'STAFF': {
      const first = me.hostels[0];
      if (first) return `/hostels/${first.id}`;
      return me.user.role === 'OWNER' ? '/hostels/new' : '/no-hostel';
    }
    default:
      return null;
  }
}

/** Only same-app relative paths are accepted as `?next=` (no open redirects). */
export function safeNextPath(next: string | null | undefined): string | null {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\'))
    return null;
  return next;
}

/** Strips the locale prefix: `/ur/hostels/1` → `/hostels/1` (for ?next= and active nav). */
export function withoutLocale(pathname: string, locales: readonly string[]): string {
  const [, first, ...rest] = pathname.split('/');
  if (first && locales.includes(first)) return `/${rest.join('/')}`;
  return pathname;
}
