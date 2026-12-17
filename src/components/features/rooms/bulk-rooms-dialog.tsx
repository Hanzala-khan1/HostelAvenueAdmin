'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/checkbox';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { toast } from '@/components/ui/toaster';
import { useErrorMessage } from '@/hooks/use-error-message';
import { useFieldError } from '@/hooks/use-field-error';
import { useHostel } from '@/hooks/use-hostel';
import { useBulkCreateRooms, useRoomRates } from '@/hooks/use-rooms';
import { applyFieldErrors } from '@/lib/forms';

import { SeatCostNote } from './seat-cost-note';

const int = (max: number) =>
  z.coerce.number<string>().int('number').min(0, 'number').max(max, 'number');
const optionalAmount = z
  .string()
  .trim()
  .refine((v) => v === '' || /^\d+$/.test(v), 'number');

const schema = z
  .object({
    floor: z.string().trim().min(1, 'required').max(20, 'maxLength'),
    fromNumber: int(99999),
    toNumber: int(99999),
    seaterCapacity: z.coerce.number<string>().int('number').min(1, 'positive').max(12, 'number'),
    hasAc: z.boolean(),
    hasAttachedBath: z.boolean(),
    monthlyRent: optionalAmount,
    securityDeposit: optionalAmount,
  })
  .refine((v) => v.toNumber >= v.fromNumber, { path: ['toNumber'], message: 'rangeOrder' });
type Values = z.input<typeof schema>;
type Parsed = z.output<typeof schema>;
const FIELDS = [
  'floor',
  'fromNumber',
  'toNumber',
  'seaterCapacity',
  'monthlyRent',
  'securityDeposit',
] as const;

/** FR-15 "Add many rooms": e.g. rooms 101–110 as 3-seaters (the API limits the range). */
export function BulkRoomsDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const t = useTranslations('rooms.bulk');
  const tf = useTranslations('rooms.form');
  const tc = useTranslations('common');
  const fieldError = useFieldError();
  const errorMessage = useErrorMessage();
  const { hostelId } = useHostel();
  const rates = useRoomRates(hostelId);
  const bulk = useBulkCreateRooms(hostelId);
  const form = useForm<Values, unknown, Parsed>({ resolver: zodResolver(schema) });
  const { errors } = form.formState;

  useEffect(() => {
    if (!open) return;
    bulk.reset();
    form.reset({
      floor: '1',
      fromNumber: '101',
      toNumber: '110',
      seaterCapacity: '3',
      hasAc: false,
      hasAttachedBath: false,
      monthlyRent: '',
      securityDeposit: '',
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reset only when the dialog opens
  }, [open]);

  const [from, to, capacity] = form
    .watch(['fromNumber', 'toNumber', 'seaterCapacity'])
    .map(Number) as [number, number, number];
  const rooms = Number.isFinite(from) && Number.isFinite(to) && to >= from ? to - from + 1 : 0;
  const seats = rooms * (capacity || 0);
  const listRate = rates.data?.find((r) => r.seaterCapacity === capacity && r.monthlyRent !== null);

  useEffect(() => {
    if (!open) return;
    form.setValue('monthlyRent', listRate?.monthlyRent != null ? String(listRate.monthlyRent) : '');
    form.setValue(
      'securityDeposit',
      listRate?.securityDeposit != null ? String(listRate.securityDeposit) : '',
    );
  }, [listRate?.monthlyRent, listRate?.securityDeposit, open, form]);

  // ROOM_NUMBER_TAKEN details: { roomNumbers: string[] }
  const taken =
    bulk.error?.code === 'ROOM_NUMBER_TAKEN' &&
    typeof bulk.error.details === 'object' &&
    bulk.error.details !== null &&
    'roomNumbers' in bulk.error.details
      ? (bulk.error.details as { roomNumbers: string[] }).roomNumbers
      : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title={t('title')}
        description={t('description')}
        closeLabel={tc('close')}
        footer={
          <>
            <Button variant="secondary" onClick={() => onOpenChange(false)}>
              {tc('cancel')}
            </Button>
            <Button type="submit" form="bulk-form" loading={bulk.isPending} disabled={rooms === 0}>
              {t('create', { rooms })}
            </Button>
          </>
        }
      >
        <form
          id="bulk-form"
          noValidate
          className="flex flex-col gap-4"
          onSubmit={form.handleSubmit((v) =>
            bulk.mutate(
              {
                floor: v.floor,
                fromNumber: v.fromNumber,
                toNumber: v.toNumber,
                seaterCapacity: v.seaterCapacity,
                hasAc: v.hasAc,
                hasAttachedBath: v.hasAttachedBath,
                monthlyRent: v.monthlyRent === '' ? undefined : Number(v.monthlyRent),
                securityDeposit: v.securityDeposit === '' ? undefined : Number(v.securityDeposit),
              },
              {
                onSuccess: (r) => {
                  toast.success(t('created', { rooms: r.data.length }));
                  onOpenChange(false);
                },
                onError: (e) => {
                  if (
                    !applyFieldErrors(e, form.setError, FIELDS) &&
                    e.code !== 'ROOM_NUMBER_TAKEN'
                  ) {
                    toast.error(errorMessage(e));
                  }
                },
              },
            ),
          )}
        >
          <div className="grid grid-cols-3 gap-3">
            <Field label={tf('floor')} error={fieldError(errors.floor)} required>
              <Input {...form.register('floor')} />
            </Field>
            <Field label={t('from')} error={fieldError(errors.fromNumber)} required>
              <Input {...form.register('fromNumber')} type="number" inputMode="numeric" numeric />
            </Field>
            <Field
              label={t('to')}
              error={
                errors.toNumber?.message === 'rangeOrder'
                  ? t('rangeOrder')
                  : fieldError(errors.toNumber)
              }
              required
            >
              <Input {...form.register('toNumber')} type="number" inputMode="numeric" numeric />
            </Field>
          </div>
          <Field label={tf('capacity')} error={fieldError(errors.seaterCapacity)} required>
            <Input
              {...form.register('seaterCapacity')}
              type="number"
              inputMode="numeric"
              min={1}
              max={12}
              numeric
            />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            {(['hasAc', 'hasAttachedBath'] as const).map((name) => (
              <Controller
                key={name}
                control={form.control}
                name={name}
                render={({ field }) => (
                  <label className="flex h-11 cursor-pointer items-center justify-between gap-3 rounded-[var(--radius-control)] border border-border px-3 text-sm">
                    {tf(name)}
                    <Switch checked={field.value} onCheckedChange={field.onChange} />
                  </label>
                )}
              />
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field
              label={tf('rent')}
              hint={listRate ? tf('rentFromList') : tf('rentNoList')}
              error={fieldError(errors.monthlyRent)}
              required
            >
              <Input {...form.register('monthlyRent')} inputMode="numeric" numeric />
            </Field>
            <Field label={tf('deposit')} error={fieldError(errors.securityDeposit)} required>
              <Input {...form.register('securityDeposit')} inputMode="numeric" numeric />
            </Field>
          </div>
          <p className="text-sm font-medium">{t('summary', { rooms, seats })}</p>
          {taken && <Alert tone="danger">{t('taken', { numbers: taken.join(', ') })}</Alert>}
          {bulk.error?.code === 'PLAN_SEAT_LIMIT' && (
            <Alert tone="warning">{errorMessage(bulk.error)}</Alert>
          )}
          <SeatCostNote addSeats={seats} />
        </form>
      </DialogContent>
    </Dialog>
  );
}
