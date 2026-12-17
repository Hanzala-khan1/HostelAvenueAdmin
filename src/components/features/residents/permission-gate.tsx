'use client';

import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import { NoAccess } from '@/components/layout/states';
import { useHostel } from '@/hooks/use-hostel';
import type { Permission } from '@/lib/api/types';

/** Hides a whole screen the user's rights do not allow (UX; the API enforces with 403). */
export function PermissionGate({
  permission,
  children,
}: {
  permission: Permission;
  children: ReactNode;
}) {
  const { can, hostelId } = useHostel();
  const t = useTranslations('common');
  if (!can(permission)) {
    return (
      <div className="grid place-items-center py-16">
        <NoAccess
          title={t('notFoundTitle')}
          body={t('noPermission')}
          homeLabel={t('goHome')}
          homeHref={`/hostels/${hostelId}`}
        />
      </div>
    );
  }
  return <>{children}</>;
}
