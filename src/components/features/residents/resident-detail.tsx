'use client';

import {
  ArrowLeft,
  ArrowRightLeft,
  BellOff,
  CalendarClock,
  HandCoins,
  LogOut,
  MoreHorizontal,
  Pencil,
  PiggyBank,
  Undo2,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { useState, type ReactNode } from 'react';

import { ErrorState } from '@/components/layout/states';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { PageHeader } from '@/components/ui/page-header';
import { PageSkeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from '@/components/ui/toaster';
import { useHostel } from '@/hooks/use-hostel';
import { useResident, useWithdrawNotice } from '@/hooks/use-residents';
import { Link, usePathname, useRouter } from '@/i18n/navigation';
import { formatDate, formatPhone } from '@/lib/format';

import { DepositDialog, type DepositType } from '../billing/deposit-dialog';
import { LedgerView } from '../billing/ledger-view';
import { PaymentDialog } from '../billing/payment-dialog';
import { Money } from '../billing/shared';
import { CnicCard } from './cnic-card';
import { EditResidentSheet, NoticeDialog, TransferDialog } from './resident-dialogs';
import { ResidentStatusBadge, SeatName } from './shared';

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 py-2 text-sm">
      <dt className="text-muted">{label}</dt>
      <dd className="text-end font-medium text-fg">{children}</dd>
    </div>
  );
}

type Dialog = 'edit' | 'notice' | 'withdraw' | 'transfer' | 'pay' | DepositType | null;

export function ResidentDetail({ stayId }: { stayId: string }) {
  const t = useTranslations('residents');
  const tb = useTranslations('billing');
  const tc = useTranslations('common');
  const locale = useLocale();
  const { hostelId, can, readOnly, supportMode } = useHostel();
  const resident = useResident(hostelId, stayId);
  const withdraw = useWithdrawNotice(hostelId, stayId);
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const tab = params.get('tab') === 'ledger' ? 'ledger' : 'profile';
  const [dialog, setDialog] = useState<Dialog>(null);
  const base = `/hostels/${hostelId}/residents`;

  if (resident.isPending) return <PageSkeleton />;
  if (resident.error) {
    return (
      <div className="grid place-items-center py-16">
        <ErrorState
          error={resident.error}
          onRetry={() => void resident.refetch()}
          homeHref={base}
        />
      </div>
    );
  }

  const r = resident.data;
  const live = r.status !== 'CHECKED_OUT';
  const writable = !readOnly || supportMode;
  const canWrite = can('RESIDENTS_WRITE') && writable;
  const canBill = can('BILLING_WRITE') && writable;
  const seat = `${r.seat.roomNumber}-${r.seat.label}`;
  const close = (o: boolean) => !o && setDialog(null);

  return (
    <>
      <PageHeader
        back={
          <Link
            href={base}
            className="inline-flex items-center gap-1 text-sm text-muted hover:text-fg"
          >
            <ArrowLeft className="size-4 rtl:rotate-180" /> {t('title')}
          </Link>
        }
        title={
          <span className="flex flex-wrap items-center gap-2">
            {r.fullName}
            <ResidentStatusBadge status={r.status} />
          </span>
        }
        description={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>
              {t('fields.seat')}: <SeatName roomNumber={r.seat.roomNumber} label={r.seat.label} />
            </span>
            <span className="num">{formatPhone(r.phone)}</span>
            {r.hasStudentAccount && <Badge tone="primary">{t('studentAccount')}</Badge>}
          </span>
        }
        actions={
          <>
            {live && canBill && (
              <Button onClick={() => setDialog('pay')}>
                <HandCoins /> {tb('payment.action')}
              </Button>
            )}
            {live && canWrite && (
              <Button asChild variant="secondary">
                <Link href={`${base}/${r.id}/checkout`}>
                  <LogOut /> {t('checkout.action')}
                </Link>
              </Button>
            )}
            {(canWrite || canBill) && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="secondary" size="icon" aria-label={tc('actions')}>
                    <MoreHorizontal />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56">
                  {canWrite && (
                    <DropdownMenuItem icon={<Pencil />} onSelect={() => setDialog('edit')}>
                      {tc('edit')}
                    </DropdownMenuItem>
                  )}
                  {live && canWrite && !r.notice && (
                    <DropdownMenuItem icon={<CalendarClock />} onSelect={() => setDialog('notice')}>
                      {t('notice.action')}
                    </DropdownMenuItem>
                  )}
                  {live && canWrite && r.notice && (
                    <DropdownMenuItem icon={<BellOff />} onSelect={() => setDialog('withdraw')}>
                      {t('notice.withdraw')}
                    </DropdownMenuItem>
                  )}
                  {live && canWrite && (
                    <DropdownMenuItem
                      icon={<ArrowRightLeft />}
                      onSelect={() => setDialog('transfer')}
                    >
                      {t('transfer.action')}
                    </DropdownMenuItem>
                  )}
                  {canBill && (
                    <>
                      <DropdownMenuSeparator />
                      {live && (
                        <DropdownMenuItem
                          icon={<PiggyBank />}
                          onSelect={() => setDialog('COLLECTED')}
                        >
                          {tb('deposit.COLLECTED.title')}
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuItem
                        icon={<Undo2 />}
                        disabled={r.depositHeld <= 0}
                        onSelect={() => setDialog('REFUNDED')}
                      >
                        {tb('deposit.REFUNDED.title')}
                      </DropdownMenuItem>
                    </>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </>
        }
      />

      <Tabs
        value={tab}
        onValueChange={(v) =>
          router.replace(v === 'ledger' ? `${pathname}?tab=ledger` : pathname, { scroll: false })
        }
      >
        <TabsList>
          <TabsTrigger value="profile">{t('tabs.profile')}</TabsTrigger>
          {can('BILLING_READ') && <TabsTrigger value="ledger">{t('tabs.ledger')}</TabsTrigger>}
        </TabsList>

        <TabsContent value="profile">
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader title={t('sections.stay')} />
              <CardBody className="py-2">
                <dl className="divide-y divide-border">
                  <Row label={t('fields.seat')}>
                    <span className="num">{seat}</span>
                  </Row>
                  <Row label={t('fields.checkInDate')}>{formatDate(r.checkInDate, locale)}</Row>
                  {r.notice && (
                    <Row label={t('notice.label')}>
                      <span className="text-warning-text">
                        {t('notice.summary', {
                          notice: formatDate(r.notice.noticeDate, locale),
                          leave: formatDate(r.notice.leaveDate, locale),
                        })}
                      </span>
                    </Row>
                  )}
                  {r.actualCheckoutDate ? (
                    <Row label={t('fields.checkedOut')}>
                      {formatDate(r.actualCheckoutDate, locale)}
                    </Row>
                  ) : (
                    <Row label={t('fields.expectedCheckoutDate')}>
                      {formatDate(r.expectedCheckoutDate, locale)}
                    </Row>
                  )}
                  <Row label={t('fields.monthlyRent')}>
                    <Money value={r.monthlyRent} />
                  </Row>
                  <Row label={t('fields.billingDay')}>
                    <span className="num">{r.billingDay}</span>
                  </Row>
                  <Row label={t('fields.securityDeposit')}>
                    <Money value={r.securityDepositAmount} />
                  </Row>
                  <Row label={t('fields.depositHeld')}>
                    <Money value={r.depositHeld} tone={r.depositHeld > 0 ? 'success' : 'muted'} />
                  </Row>
                </dl>
              </CardBody>
            </Card>
            <Card>
              <CardHeader title={t('sections.personal')} />
              <CardBody className="py-2">
                <dl className="divide-y divide-border">
                  <Row label={t('fields.fatherName')}>{r.fatherName}</Row>
                  <Row label={tc('phone')}>
                    <a href={`tel:${r.phone}`} className="num text-primary-text hover:underline">
                      {formatPhone(r.phone)}
                    </a>
                  </Row>
                  <Row label={t('fields.permanentAddress')}>{r.permanentAddress}</Row>
                  <Row label={t('fields.emergencyContactName')}>
                    {r.emergencyContactName}
                    {r.emergencyContactRelation && (
                      <span className="text-muted"> ({r.emergencyContactRelation})</span>
                    )}
                  </Row>
                  <Row label={t('fields.emergencyContactPhone')}>
                    <a
                      href={`tel:${r.emergencyContactPhone}`}
                      className="num text-primary-text hover:underline"
                    >
                      {formatPhone(r.emergencyContactPhone)}
                    </a>
                  </Row>
                </dl>
              </CardBody>
            </Card>
            <CnicCard resident={r} />
          </div>
        </TabsContent>

        {can('BILLING_READ') && (
          <TabsContent value="ledger">
            <LedgerView stayId={r.id} />
          </TabsContent>
        )}
      </Tabs>

      <EditResidentSheet open={dialog === 'edit'} onOpenChange={close} resident={r} />
      <NoticeDialog open={dialog === 'notice'} onOpenChange={close} resident={r} />
      <TransferDialog open={dialog === 'transfer'} onOpenChange={close} resident={r} />
      <ConfirmDialog
        open={dialog === 'withdraw'}
        onOpenChange={close}
        title={t('notice.withdrawTitle')}
        description={t('notice.withdrawBody', { name: r.fullName, seat })}
        confirmLabel={t('notice.withdraw')}
        cancelLabel={tc('cancel')}
        tone="primary"
        onConfirm={async () => {
          await withdraw.mutateAsync(undefined);
          toast.success(t('notice.withdrawn'));
        }}
      />
      {dialog === 'pay' && (
        <PaymentDialog
          open
          onOpenChange={close}
          target="resident"
          id={r.id}
          title={`${r.fullName} · ${seat}`}
        />
      )}
      {(dialog === 'COLLECTED' || dialog === 'REFUNDED') && (
        <DepositDialog
          open
          onOpenChange={close}
          stayId={r.id}
          name={r.fullName}
          type={dialog}
          held={r.depositHeld}
        />
      )}
    </>
  );
}
