'use client';

import { KeyRound, Pencil, Power, Trash2, UserPlus, UsersRound } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';

import { NoAccess } from '@/components/layout/states';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { DataTable, type Column } from '@/components/ui/data-table';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { EmptyState } from '@/components/ui/empty-state';
import { LoadMore } from '@/components/ui/load-more';
import { PageHeader } from '@/components/ui/page-header';
import { toast } from '@/components/ui/toaster';
import { ErrorState } from '@/components/layout/states';
import { useHostel, useWriteAccess } from '@/hooks/use-hostel';
import {
  useRemoveStaff,
  useResetStaffPassword,
  useStaffList,
  useUpdateStaff,
  type StaffCreated,
  type StaffMember,
  type StaffPasswordReset,
} from '@/hooks/use-staff';
import { formatDateTime, formatPhone } from '@/lib/format';

import { SharePanel } from './share-panel';
import { StaffFormDialog } from './staff-form-dialog';

type Pending = { kind: 'deactivate' | 'remove' | 'reset'; member: StaffMember } | null;

/** FR-3: owner-only staff management. */
export function StaffPage() {
  const t = useTranslations('staff');
  const tc = useTranslations('common');
  const locale = useLocale();
  const { hostelId, isOwner } = useHostel();
  const write = useWriteAccess();
  const list = useStaffList(hostelId);
  const update = useUpdateStaff(hostelId);
  const remove = useRemoveStaff(hostelId);
  const reset = useResetStaffPassword(hostelId);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<StaffMember | null>(null);
  const [created, setCreated] = useState<{ result: StaffCreated; password: string } | null>(null);
  const [pending, setPending] = useState<Pending>(null);
  const [resetResult, setResetResult] = useState<{
    member: StaffMember;
    result: StaffPasswordReset;
  } | null>(null);

  if (!isOwner) {
    return (
      <NoAccess
        title={tc('notFoundTitle')}
        body={t('ownerOnly')}
        homeLabel={tc('goHome')}
        homeHref={`/hostels/${hostelId}`}
      />
    );
  }

  const disabledTitle = write.reason ? tc(write.reason) : undefined;
  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const columns: Column<StaffMember>[] = [
    {
      key: 'name',
      header: t('columns.name'),
      mobile: 'title',
      cell: (m) => <span className="font-medium">{m.name}</span>,
    },
    { key: 'title', header: t('columns.role'), mobile: 'subtitle', cell: (m) => m.title },
    {
      key: 'phone',
      header: t('columns.phone'),
      cell: (m) => <span className="num">{formatPhone(m.phone)}</span>,
    },
    {
      key: 'access',
      header: t('columns.access'),
      cell: (m) => (
        <Badge tone="primary">{t('accessCount', { count: m.permissions.length })}</Badge>
      ),
    },
    {
      key: 'status',
      header: t('columns.status'),
      cell: (m) => (
        <Badge tone={m.isActive ? 'success' : 'neutral'} dot>
          {m.isActive ? t('active') : t('inactive')}
        </Badge>
      ),
    },
    {
      key: 'lastLogin',
      header: t('columns.lastLogin'),
      cell: (m) => (
        <span className="text-muted">
          {m.lastLoginAt ? formatDateTime(m.lastLoginAt, locale) : t('never')}
        </span>
      ),
    },
  ];

  const confirmCopy =
    pending &&
    {
      deactivate: {
        title: t('confirm.deactivateTitle', { name: pending.member.name }),
        body: t('confirm.deactivateBody', { name: pending.member.name }),
        label: t('actions.deactivate'),
      },
      remove: {
        title: t('confirm.removeTitle', { name: pending.member.name }),
        body: t('confirm.removeBody', { name: pending.member.name }),
        label: t('actions.remove'),
      },
      reset: {
        title: t('confirm.resetTitle', { name: pending.member.name }),
        body: t('confirm.resetBody', { name: pending.member.name }),
        label: t('confirm.resetConfirm'),
      },
    }[pending.kind];

  async function runPending() {
    if (!pending) return;
    const { member } = pending;
    if (pending.kind === 'deactivate') {
      await update.mutateAsync({ id: member.id, body: { isActive: false } });
      toast.success(t('saved'));
    } else if (pending.kind === 'remove') {
      await remove.mutateAsync(member.id);
      toast.success(t('removed'));
    } else {
      const result = await reset.mutateAsync(member.id);
      setResetResult({ member, result });
    }
  }

  return (
    <>
      <PageHeader
        title={t('title')}
        description={t('description')}
        actions={
          <Button onClick={openCreate} disabled={write.disabled} title={disabledTitle}>
            <UserPlus /> {t('add')}
          </Button>
        }
      />

      {list.isError ? (
        <div className="grid place-items-center py-10">
          <ErrorState error={list.error} onRetry={() => void list.refetch()} />
        </div>
      ) : (
        <DataTable
          rows={list.rows}
          columns={columns}
          rowKey={(m) => m.id}
          loading={list.isPending}
          caption={t('title')}
          actionsLabel={tc('actions')}
          empty={
            <EmptyState
              icon={UsersRound}
              title={t('empty')}
              description={t('emptyHint')}
              action={
                <Button onClick={openCreate} disabled={write.disabled} title={disabledTitle}>
                  <UserPlus /> {t('add')}
                </Button>
              }
            />
          }
          rowActions={(m) => (
            <>
              <DropdownMenuItem
                icon={<Pencil />}
                disabled={write.disabled}
                onSelect={() => {
                  setEditing(m);
                  setFormOpen(true);
                }}
              >
                {t('actions.edit')}
              </DropdownMenuItem>
              <DropdownMenuItem
                icon={<KeyRound />}
                disabled={write.disabled || !m.isActive}
                onSelect={() => setPending({ kind: 'reset', member: m })}
              >
                {t('actions.reset')}
              </DropdownMenuItem>
              {m.isActive ? (
                <DropdownMenuItem
                  icon={<Power />}
                  disabled={write.disabled}
                  onSelect={() => setPending({ kind: 'deactivate', member: m })}
                >
                  {t('actions.deactivate')}
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem
                  icon={<Power />}
                  disabled={write.disabled}
                  onSelect={() =>
                    update.mutate(
                      { id: m.id, body: { isActive: true } },
                      { onSuccess: () => toast.success(t('saved')) },
                    )
                  }
                >
                  {t('actions.activate')}
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                icon={<Trash2 />}
                tone="danger"
                disabled={write.disabled}
                onSelect={() => setPending({ kind: 'remove', member: m })}
              >
                {t('actions.remove')}
              </DropdownMenuItem>
            </>
          )}
          footer={
            <LoadMore
              hasNextPage={list.hasNextPage}
              isFetchingNextPage={list.isFetchingNextPage}
              fetchNextPage={list.fetchNextPage}
              label={tc('loadMore')}
            />
          }
        />
      )}

      <StaffFormDialog
        hostelId={hostelId}
        open={formOpen}
        onOpenChange={setFormOpen}
        editing={editing}
        onCreated={(result, password) => setCreated({ result, password })}
      />

      {confirmCopy && (
        <ConfirmDialog
          open
          onOpenChange={(o) => !o && setPending(null)}
          title={confirmCopy.title}
          description={confirmCopy.body}
          confirmLabel={confirmCopy.label}
          cancelLabel={tc('cancel')}
          tone={pending?.kind === 'reset' ? 'primary' : 'danger'}
          onConfirm={runPending}
        />
      )}

      <Dialog open={created !== null} onOpenChange={(o) => !o && setCreated(null)}>
        {created && (
          <DialogContent
            size="sm"
            title={t('created.title')}
            description={t('created.body')}
            closeLabel={tc('close')}
          >
            {created.result.existingAccount && (
              <p className="mb-3 text-sm text-muted">{t('created.existing')}</p>
            )}
            <SharePanel
              password={created.result.existingAccount ? undefined : created.password}
              passwordLabel={t('reset.password')}
              whatsappUrl={created.result.whatsappUrl}
              shareLabel={t('created.shareWhatsapp')}
            />
          </DialogContent>
        )}
      </Dialog>

      <Dialog open={resetResult !== null} onOpenChange={(o) => !o && setResetResult(null)}>
        {resetResult && (
          <DialogContent
            size="sm"
            title={t('reset.title')}
            description={t('reset.body', { name: resetResult.member.name })}
            closeLabel={tc('close')}
          >
            <SharePanel
              password={resetResult.result.temporaryPassword}
              passwordLabel={t('reset.password')}
              whatsappUrl={resetResult.result.whatsappUrl}
              shareLabel={t('created.shareWhatsapp')}
            />
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
