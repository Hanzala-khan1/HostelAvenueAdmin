'use client';

import { Plus, RefreshCw, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useState } from 'react';

import { ErrorState } from '@/components/layout/states';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { CheckboxField } from '@/components/ui/checkbox';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui/toaster';
import { useErrorMessage } from '@/hooks/use-error-message';
import { useHostel, useWriteAccess } from '@/hooks/use-hostel';
import { useApplyRoomRate, usePutRoomRates, useRoomRates } from '@/hooks/use-rooms';
import { formatMoney, formatNumber } from '@/lib/format';

type Row = { seaterCapacity: number; rent: string; deposit: string; rooms: number; seats: number };

const CAPACITIES = Array.from({ length: 12 }, (_, i) => i + 1);
const isAmount = (v: string) => /^\d+$/.test(v);

/** FR-102: one rent per room type; pre-fills new rooms; "apply" updates existing rooms. */
export function RentList() {
  const t = useTranslations('rooms.rates');
  const tc = useTranslations('common');
  const errorMessage = useErrorMessage();
  const { hostelId } = useHostel();
  const write = useWriteAccess('ROOMS_WRITE');
  const rates = useRoomRates(hostelId);
  const put = usePutRoomRates(hostelId);
  const apply = useApplyRoomRate(hostelId);
  const [rows, setRows] = useState<Row[]>([]);
  const [newType, setNewType] = useState('');
  const [applyRow, setApplyRow] = useState<Row | null>(null);
  const [includeCustom, setIncludeCustom] = useState(false);
  const [applyResidents, setApplyResidents] = useState(false);

  useEffect(() => {
    if (!rates.data) return;
    const fromApi = rates.data.map((r) => ({
      seaterCapacity: r.seaterCapacity,
      rent: r.monthlyRent === null ? '' : String(r.monthlyRent),
      deposit: r.securityDeposit === null ? '' : String(r.securityDeposit),
      rooms: r.rooms,
      seats: r.seats,
    }));
    // Suggest the common types on an empty list (onboarding step).
    setRows(
      fromApi.length > 0
        ? fromApi
        : [2, 3, 4].map((c) => ({ seaterCapacity: c, rent: '', deposit: '', rooms: 0, seats: 0 })),
    );
  }, [rates.data]);

  const saved = useMemo(
    () => new Map(rates.data?.map((r) => [r.seaterCapacity, r]) ?? []),
    [rates.data],
  );
  const dirty =
    rows.some((r) => {
      const s = saved.get(r.seaterCapacity);
      return (
        (s?.monthlyRent ?? '') !== (r.rent === '' ? '' : Number(r.rent)) ||
        (s?.securityDeposit ?? '') !== (r.deposit === '' ? '' : Number(r.deposit))
      );
    }) ||
    [...saved.values()].some(
      (s) => s.monthlyRent !== null && !rows.some((r) => r.seaterCapacity === s.seaterCapacity),
    );
  const filled = rows.filter((r) => r.rent !== '' || r.deposit !== '');
  const invalid = filled.some((r) => !isAmount(r.rent) || !isAmount(r.deposit));
  const free = CAPACITIES.filter((c) => !rows.some((r) => r.seaterCapacity === c));

  function edit(cap: number, patch: Partial<Row>) {
    setRows((rs) => rs.map((r) => (r.seaterCapacity === cap ? { ...r, ...patch } : r)));
  }

  if (rates.isError) return <ErrorState error={rates.error} onRetry={() => void rates.refetch()} />;

  return (
    <Card>
      <CardHeader title={t('title')} description={t('description')} />
      <CardBody className="flex flex-col gap-4">
        {rates.isPending ? (
          <Skeleton className="h-48" />
        ) : (
          <>
            <div className="hidden grid-cols-[7rem_1fr_1fr_9rem] gap-3 px-1 text-2xs font-semibold text-muted uppercase sm:grid">
              <span>{t('type')}</span>
              <span>{t('rent')}</span>
              <span>{t('deposit')}</span>
              <span />
            </div>
            <ul className="flex flex-col gap-3">
              {[...rows]
                .sort((a, b) => a.seaterCapacity - b.seaterCapacity)
                .map((r) => {
                  const s = saved.get(r.seaterCapacity);
                  const appliable = s?.monthlyRent !== null && s !== undefined && s.rooms > 0;
                  return (
                    <li
                      key={r.seaterCapacity}
                      className="grid grid-cols-2 items-center gap-3 rounded-[var(--radius-card)] border border-border p-3 sm:grid-cols-[7rem_1fr_1fr_9rem] sm:border-0 sm:p-1"
                    >
                      <div className="col-span-2 sm:col-span-1">
                        <p className="text-sm font-semibold">
                          {t('seater', { count: r.seaterCapacity })}
                        </p>
                        <p className="text-2xs text-muted">
                          {t('usage', {
                            rooms: formatNumber(r.rooms),
                            seats: formatNumber(r.seats),
                          })}
                        </p>
                      </div>
                      <Input
                        aria-label={`${t('rent')} — ${t('seater', { count: r.seaterCapacity })}`}
                        placeholder={t('rent')}
                        value={r.rent}
                        inputMode="numeric"
                        numeric
                        disabled={write.disabled}
                        aria-invalid={r.rent !== '' && !isAmount(r.rent) ? true : undefined}
                        onChange={(e) => edit(r.seaterCapacity, { rent: e.target.value })}
                      />
                      <Input
                        aria-label={`${t('deposit')} — ${t('seater', { count: r.seaterCapacity })}`}
                        placeholder={t('deposit')}
                        value={r.deposit}
                        inputMode="numeric"
                        numeric
                        disabled={write.disabled}
                        aria-invalid={r.deposit !== '' && !isAmount(r.deposit) ? true : undefined}
                        onChange={(e) => edit(r.seaterCapacity, { deposit: e.target.value })}
                      />
                      <div className="col-span-2 flex justify-end gap-1 sm:col-span-1">
                        <Button
                          size="sm"
                          variant="soft"
                          disabled={!appliable || write.disabled || dirty}
                          title={dirty ? t('saveFirst') : undefined}
                          onClick={() => {
                            setIncludeCustom(false);
                            setApplyResidents(false);
                            setApplyRow(r);
                          }}
                        >
                          <RefreshCw /> {t('apply')}
                        </Button>
                        {r.rooms === 0 && (
                          <Button
                            size="icon-sm"
                            variant="danger-soft"
                            aria-label={t('removeType', { count: r.seaterCapacity })}
                            disabled={write.disabled}
                            onClick={() =>
                              setRows((rs) =>
                                rs.filter((x) => x.seaterCapacity !== r.seaterCapacity),
                              )
                            }
                          >
                            <Trash2 />
                          </Button>
                        )}
                      </div>
                    </li>
                  );
                })}
            </ul>
            {free.length > 0 && !write.disabled && (
              <div className="flex items-center gap-2">
                <div className="w-40">
                  <Select
                    aria-label={t('addType')}
                    value={newType}
                    onChange={(e) => setNewType(e.target.value)}
                  >
                    <option value="">{t('chooseType')}</option>
                    {free.map((c) => (
                      <option key={c} value={c}>
                        {t('seater', { count: c })}
                      </option>
                    ))}
                  </Select>
                </div>
                <Button
                  variant="secondary"
                  disabled={!newType}
                  onClick={() => {
                    setRows((rs) => [
                      ...rs,
                      {
                        seaterCapacity: Number(newType),
                        rent: '',
                        deposit: '',
                        rooms: 0,
                        seats: 0,
                      },
                    ]);
                    setNewType('');
                  }}
                >
                  <Plus /> {t('addType')}
                </Button>
              </div>
            )}
            {invalid && <Alert tone="warning">{t('incomplete')}</Alert>}
            <p className="text-2xs text-muted">{t('noAutoChange')}</p>
            <Button
              className="self-start"
              disabled={write.disabled || !dirty || invalid}
              title={write.reason ? tc(write.reason) : undefined}
              loading={put.isPending}
              onClick={() =>
                put.mutate(
                  {
                    rates: filled.map((r) => ({
                      seaterCapacity: r.seaterCapacity,
                      monthlyRent: Number(r.rent),
                      securityDeposit: Number(r.deposit),
                    })),
                  },
                  {
                    onSuccess: () => toast.success(t('saved')),
                    onError: (e) => toast.error(errorMessage(e)),
                  },
                )
              }
            >
              {t('save')}
            </Button>
          </>
        )}
      </CardBody>

      <ConfirmDialog
        open={applyRow !== null}
        onOpenChange={(o) => !o && setApplyRow(null)}
        tone="primary"
        title={applyRow ? t('applyTitle', { count: applyRow.seaterCapacity }) : ''}
        description={
          applyRow
            ? t('applyBody', {
                count: applyRow.seaterCapacity,
                rooms: applyRow.rooms,
                seats: applyRow.seats,
                rent: formatMoney(Number(applyRow.rent)),
                deposit: formatMoney(Number(applyRow.deposit)),
              })
            : ''
        }
        confirmLabel={t('apply')}
        cancelLabel={tc('cancel')}
        onConfirm={() =>
          apply
            .mutateAsync({
              seaterCapacity: applyRow!.seaterCapacity,
              body: {
                includeCustomRooms: includeCustom,
                applyRentToCurrentResidents: applyResidents,
              },
            })
            .then((res) => {
              toast.success(
                t('applied', { rooms: res.rooms, seats: res.seats, residents: res.residents }),
              );
            })
        }
      >
        <div className="flex flex-col gap-3">
          <CheckboxField
            checked={includeCustom}
            onCheckedChange={(c) => setIncludeCustom(c === true)}
            label={t('includeCustom')}
            description={t('includeCustomHint')}
          />
          <CheckboxField
            checked={applyResidents}
            onCheckedChange={(c) => setApplyResidents(c === true)}
            label={t('applyResidents')}
            description={t('applyResidentsHint')}
          />
        </div>
      </ConfirmDialog>
    </Card>
  );
}
