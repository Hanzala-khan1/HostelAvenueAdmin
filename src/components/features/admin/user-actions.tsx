'use client';

import { useTranslations } from 'next-intl';

import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { toast } from '@/components/ui/toaster';
import { useSetUserActive } from '@/hooks/use-admin';

/** Enable / disable confirmation (PATCH /admin/users/:id {isActive}). */
export function ToggleActiveDialog({
  user,
  onClose,
}: {
  user: { id: string; name: string; isActive: boolean } | null;
  onClose: () => void;
}) {
  const t = useTranslations('admin.users');
  const tc = useTranslations('common');
  const setActive = useSetUserActive();
  const disabling = user?.isActive ?? false;
  const name = user?.name ?? '';
  return (
    <ConfirmDialog
      open={user !== null}
      onOpenChange={(o) => !o && onClose()}
      tone={disabling ? 'danger' : 'primary'}
      title={disabling ? t('disableTitle', { name }) : t('enableTitle', { name })}
      description={disabling ? t('disableBody', { name }) : t('enableBody', { name })}
      confirmLabel={disabling ? t('disable') : t('enable')}
      cancelLabel={tc('cancel')}
      onConfirm={async () => {
        if (!user) return;
        await setActive.mutateAsync({ userId: user.id, isActive: !user.isActive });
        toast.success(disabling ? t('disabledToast') : t('enabledToast'));
      }}
    />
  );
}
