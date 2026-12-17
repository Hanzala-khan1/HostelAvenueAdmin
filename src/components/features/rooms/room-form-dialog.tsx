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
import { Input, Textarea } from '@/components/ui/input';
import { toast } from '@/components/ui/toaster';
import { useErrorMessage } from '@/hooks/use-error-message';
import { useFieldError } from '@/hooks/use-field-error';
import { useHostel } from '@/hooks/use-hostel';
import { useCreateRoom, useRoomRates, useUpdateRoom } from '@/hooks/use-rooms';
import type { RoomResponse } from '@/lib/api/types';
import { applyFieldErrors } from '@/lib/forms';

import { SeatCostNote } from './seat-cost-note';

const optionalAmount = z
  .string()
  .trim()
  .refine((v) => v === '' || /^\d+$/.test(v), 'number');

const schema = z.object({
  floor: z.string().trim().min(1, 'required').max(20, 'maxLength'),
  roomNumber: z.string().trim().min(1, 'required').max(20, 'maxLength'),
  seaterCapacity: z.coerce.number<string>().int('number').min(1, 'positive').max(12, 'number'),
  hasAc: z.boolean(),
  hasAttachedBath: z.boolean(),
  notes: z.string().trim().max(300, 'maxLength'),
  monthlyRent: optionalAmount,
  securityDeposit: optionalAmount,
});
type Values = z.input<typeof schema>;
type Parsed = z.output<typeof schema>;
const FIELDS = [
  'floor',
  'roomNumber',
  'seaterCapacity',
  'notes',
  'monthlyRent',
  'securityDeposit',
] as const;

/** FR-15 create (rent pre-filled from the rent list, FR-102) and room edit. */
export function RoomFormDialog({
  open,
  onOpenChange,
  room,
  defaultFloor,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Edit when set. */
  room?: RoomResponse;
  defaultFloor?: string;
}) {
  const t = useTranslations('rooms.form');
  const tc = useTranslations('common');
  const fieldError = useFieldError();
  const errorMessage = useErrorMessage();
  const { hostelId } = useHostel();
  const rates = useRoomRates(hostelId);
  const create = useCreateRoom(hostelId);
  const update = useUpdateRoom(hostelId);
  const editing = room !== undefined;
  const mutation = editing ? update : create;

  const form = useForm<Values, unknown, Parsed>({ resolver: zodResolver(schema) });
  const { errors } = form.formState;

  useEffect(() => {
    if (!open) return;
    create.reset();
    update.reset();
    form.reset({
      floor: room?.floor ?? defaultFloor ?? '',
      roomNumber: room?.roomNumber ?? '',
      seaterCapacity: String(room?.seaterCapacity ?? 3),
      hasAc: room?.hasAc ?? false,
      hasAttachedBath: room?.hasAttachedBath ?? false,
      notes: room?.notes ?? '',
      monthlyRent: '',
      securityDeposit: '',
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reset only when the dialog opens
  }, [open, room?.id]);

  const capacity = Number(form.watch('seaterCapacity')) || 0;
  const listRate = rates.data?.find((r) => r.seaterCapacity === capacity && r.monthlyRent !== null);

  // Pre-fill rent / deposit from the rent list when the capacity changes (create only).
  useEffect(() => {
    if (editing || !open) return;
    form.setValue('monthlyRent', listRate?.monthlyRent != null ? String(listRate.monthlyRent) : '');
    form.setValue(
      'securityDeposit',
      listRate?.securityDeposit != null ? String(listRate.securityDeposit) : '',
    );
  }, [listRate?.monthlyRent, listRate?.securityDeposit, editing, open, form]);

  const addedSeats = editing ? Math.max(capacity - room.seaterCapacity, 0) : capacity;

  const onSubmit = form.handleSubmit((v) => {
    const common = {
      floor: v.floor,
      roomNumber: v.roomNumber,
      seaterCapacity: v.seaterCapacity,
      hasAc: v.hasAc,
      hasAttachedBath: v.hasAttachedBath,
    };
    const onError = (e: unknown) => {
      if (!applyFieldErrors(e, form.setError, FIELDS)) toast.error(errorMessage(e));
    };
    if (editing) {
      update.mutate(
        { roomId: room.id, body: { ...common, notes: v.notes || null } },
        { onSuccess: () => (toast.success(t('saved')), onOpenChange(false)), onError },
      );
    } else {
      create.mutate(
        {
          ...common,
          notes: v.notes || undefined,
          monthlyRent: v.monthlyRent === '' ? undefined : Number(v.monthlyRent),
          securityDeposit: v.securityDeposit === '' ? undefined : Number(v.securityDeposit),
        },
        { onSuccess: () => (toast.success(t('created')), onOpenChange(false)), onError },
      );
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title={editing ? t('titleEdit', { number: room.roomNumber }) : t('titleCreate')}
        description={editing ? t('editHint') : t('createHint')}
        closeLabel={tc('close')}
        footer={
          <>
            <Button variant="secondary" onClick={() => onOpenChange(false)}>
              {tc('cancel')}
            </Button>
            <Button type="submit" form="room-form" loading={mutation.isPending}>
              {editing ? tc('saveChanges') : t('create')}
            </Button>
          </>
        }
      >
        <form id="room-form" noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3">
            <Field
              label={t('floor')}
              hint={t('floorHint')}
              error={fieldError(errors.floor)}
              required
            >
              <Input {...form.register('floor')} />
            </Field>
            <Field label={t('roomNumber')} error={fieldError(errors.roomNumber)} required>
              <Input {...form.register('roomNumber')} numeric />
            </Field>
          </div>
          <Field
            label={t('capacity')}
            hint={editing ? t('capacityEditHint') : t('capacityHint')}
            error={fieldError(errors.seaterCapacity)}
            required
          >
            <Input
              {...form.register('seaterCapacity')}
              type="number"
              inputMode="numeric"
              min={editing ? room.seaterCapacity : 1}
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
                    {t(name)}
                    <Switch checked={field.value} onCheckedChange={field.onChange} />
                  </label>
                )}
              />
            ))}
          </div>
          {!editing && (
            <div className="grid grid-cols-2 gap-3">
              <Field
                label={t('rent')}
                hint={listRate ? t('rentFromList') : t('rentNoList')}
                error={fieldError(errors.monthlyRent)}
                required
              >
                <Input
                  {...form.register('monthlyRent')}
                  inputMode="numeric"
                  numeric
                  placeholder="15000"
                />
              </Field>
              <Field label={t('deposit')} error={fieldError(errors.securityDeposit)} required>
                <Input
                  {...form.register('securityDeposit')}
                  inputMode="numeric"
                  numeric
                  placeholder="15000"
                />
              </Field>
            </div>
          )}
          <Field label={t('notes')} hint={t('notesHint')} error={fieldError(errors.notes)}>
            <Textarea {...form.register('notes')} rows={2} />
          </Field>
          {mutation.error?.code === 'PLAN_SEAT_LIMIT' && (
            <Alert tone="warning">{errorMessage(mutation.error)}</Alert>
          )}
          <SeatCostNote addSeats={addedSeats} />
        </form>
      </DialogContent>
    </Dialog>
  );
}
