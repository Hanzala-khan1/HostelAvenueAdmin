'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Input, Textarea } from '@/components/ui/input';
import { SheetContent, Sheet } from '@/components/ui/sheet';
import { toast } from '@/components/ui/toaster';
import { useErrorMessage } from '@/hooks/use-error-message';
import { useFieldError } from '@/hooks/use-field-error';
import { useHostel } from '@/hooks/use-hostel';
import { useAddNotice, useTransfer, useUpdateResident, type Resident } from '@/hooks/use-residents';
import { formatDate, todayIso } from '@/lib/format';
import { applyFieldErrors } from '@/lib/forms';
import { phoneField } from '@/lib/validation/common';

import { amountRule, parseAmount } from '../billing/shared';
import { SeatPicker, type PickerSeat } from './seat-picker';
import { CNIC_PATTERN, maskCnic } from './shared';

// --- Leave notice (FR-33) -----------------------------------------------------------------

const noticeSchema = z
  .object({ noticeDate: z.string().min(1, 'required'), leaveDate: z.string().min(1, 'required') })
  .refine((v) => v.leaveDate >= v.noticeDate, { path: ['leaveDate'], message: 'leaveAfterNotice' });

export function NoticeDialog({
  open,
  onOpenChange,
  resident,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  resident: Resident;
}) {
  const t = useTranslations('residents');
  const tv = useTranslations('residents.validation');
  const tc = useTranslations('common');
  const baseError = useFieldError();
  const { hostelId } = useHostel();
  const add = useAddNotice(hostelId, resident.id);
  const form = useForm<z.infer<typeof noticeSchema>>({
    resolver: zodResolver(noticeSchema),
    defaultValues: { noticeDate: todayIso(), leaveDate: '' },
  });
  const { errors } = form.formState;
  const err = (e: Parameters<typeof baseError>[0]) =>
    e?.message === 'leaveAfterNotice' ? tv('leaveAfterNotice') : baseError(e);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title={t('notice.title')}
        description={t('notice.description', { name: resident.fullName })}
        closeLabel={tc('close')}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => onOpenChange(false)}>
              {tc('cancel')}
            </Button>
            <Button type="submit" form="notice-form" loading={add.isPending}>
              {t('notice.save')}
            </Button>
          </>
        }
      >
        <form
          id="notice-form"
          noValidate
          className="flex flex-col gap-4"
          onSubmit={form.handleSubmit((v) =>
            add.mutate(v, {
              onSuccess: () => {
                toast.success(t('notice.saved'));
                onOpenChange(false);
              },
              // Other errors: global toast (mutation is not silent).
              onError: (e) => applyFieldErrors(e, form.setError, ['noticeDate', 'leaveDate']),
            }),
          )}
        >
          <Field label={t('notice.noticeDate')} error={err(errors.noticeDate)} required>
            <Input type="date" numeric {...form.register('noticeDate')} />
          </Field>
          <Field
            label={t('notice.leaveDate')}
            hint={t('notice.leaveHint')}
            error={err(errors.leaveDate)}
            required
          >
            <Input type="date" numeric {...form.register('leaveDate')} />
          </Field>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// --- Transfer (FR-32) ---------------------------------------------------------------------

export function TransferDialog({
  open,
  onOpenChange,
  resident,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  resident: Resident;
}) {
  const t = useTranslations('residents');
  const tc = useTranslations('common');
  const { hostelId } = useHostel();
  const transfer = useTransfer(hostelId, resident.id);
  const [target, setTarget] = useState<PickerSeat | null>(null);
  const from = `${resident.seat.roomNumber}-${resident.seat.label}`;

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) setTarget(null);
        onOpenChange(o);
      }}
    >
      <DialogContent
        size="lg"
        title={t('transfer.title')}
        description={
          target
            ? t('transfer.confirm', {
                name: resident.fullName,
                from,
                to: `${target.roomNumber}-${target.label}`,
              })
            : t('transfer.description', { name: resident.fullName, from })
        }
        closeLabel={tc('close')}
        footer={
          <>
            <Button variant="secondary" onClick={() => onOpenChange(false)}>
              {tc('cancel')}
            </Button>
            <Button
              disabled={!target}
              loading={transfer.isPending}
              onClick={() =>
                target &&
                transfer.mutate(
                  { seatId: target.id },
                  {
                    onSuccess: () => {
                      toast.success(t('transfer.done'));
                      setTarget(null);
                      onOpenChange(false);
                    },
                  },
                )
              }
            >
              {t('transfer.submit')}
            </Button>
          </>
        }
      >
        <SeatPicker
          hostelId={hostelId}
          value={target?.id ?? null}
          onChange={setTarget}
          excludeSeatId={resident.seat.id}
        />
      </DialogContent>
    </Dialog>
  );
}

// --- Edit (FR-29 fields, FR-31 rent) -----------------------------------------------------

const editSchema = z.object({
  fullName: z.string().trim().min(1, 'required').max(120, 'maxLength'),
  fatherName: z.string().trim().min(1, 'required').max(120, 'maxLength'),
  cnic: z.string().regex(CNIC_PATTERN, 'cnic').or(z.literal('')),
  phone: phoneField,
  permanentAddress: z.string().trim().min(1, 'required').max(300, 'maxLength'),
  emergencyContactName: z.string().trim().min(1, 'required').max(120, 'maxLength'),
  emergencyContactPhone: phoneField,
  emergencyContactRelation: z.string().trim().max(60, 'maxLength'),
  expectedCheckoutDate: z.string(),
  monthlyRent: z.string().refine((v) => amountRule(v), 'number'),
});
type EditValues = z.infer<typeof editSchema>;

export function EditResidentSheet({
  open,
  onOpenChange,
  resident,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  resident: Resident;
}) {
  const t = useTranslations('residents');
  const tv = useTranslations('residents.validation');
  const tc = useTranslations('common');
  const locale = useLocale();
  const baseError = useFieldError();
  const errorMessage = useErrorMessage();
  const { hostelId, can } = useHostel();
  const update = useUpdateResident(hostelId, resident.id);
  const live = resident.status !== 'CHECKED_OUT';
  const canRent = can('BILLING_WRITE') && live;
  const form = useForm<EditValues>({
    resolver: zodResolver(editSchema),
    values: {
      fullName: resident.fullName,
      fatherName: resident.fatherName,
      cnic: '',
      phone: resident.phone,
      permanentAddress: resident.permanentAddress,
      emergencyContactName: resident.emergencyContactName,
      emergencyContactPhone: resident.emergencyContactPhone,
      emergencyContactRelation: resident.emergencyContactRelation ?? '',
      expectedCheckoutDate: resident.expectedCheckoutDate ?? '',
      monthlyRent: String(resident.monthlyRent),
    },
  });
  const { errors, dirtyFields } = form.formState;
  const err = (e: Parameters<typeof baseError>[0]) =>
    e?.message === 'cnic' ? tv('cnic') : baseError(e);

  const onSubmit = form.handleSubmit((v) => {
    // Send only what changed (the API audits changed field names).
    const body: Record<string, unknown> = {};
    for (const key of Object.keys(dirtyFields) as (keyof EditValues)[]) {
      if (key === 'monthlyRent') body.monthlyRent = parseAmount(v.monthlyRent);
      else if (key === 'expectedCheckoutDate' || key === 'emergencyContactRelation')
        body[key] = v[key] || null;
      else if (key === 'cnic') {
        if (v.cnic) body.cnic = v.cnic;
      } else body[key] = v[key];
    }
    if (Object.keys(body).length === 0) {
      onOpenChange(false);
      return;
    }
    update.mutate(body, {
      onSuccess: () => {
        toast.success(tc('saved'));
        onOpenChange(false);
      },
      onError: (e) => {
        if (!applyFieldErrors(e, form.setError, Object.keys(editSchema.shape)))
          toast.error(errorMessage(e));
      },
    });
  });

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        title={t('edit.title')}
        description={resident.fullName}
        closeLabel={tc('close')}
        footer={
          <>
            <Button variant="secondary" onClick={() => onOpenChange(false)}>
              {tc('cancel')}
            </Button>
            <Button type="submit" form="edit-resident" loading={update.isPending}>
              {tc('saveChanges')}
            </Button>
          </>
        }
      >
        <form id="edit-resident" noValidate onSubmit={onSubmit} className="flex flex-col gap-4 p-5">
          <Field label={t('fields.fullName')} error={err(errors.fullName)} required>
            <Input {...form.register('fullName')} />
          </Field>
          <Field label={t('fields.fatherName')} error={err(errors.fatherName)} required>
            <Input {...form.register('fatherName')} />
          </Field>
          <Field
            label={t('edit.newCnic')}
            hint={t('edit.newCnicHint', { masked: resident.cnicMasked })}
            error={err(errors.cnic)}
          >
            <Input
              numeric
              inputMode="numeric"
              placeholder="#####-#######-#"
              {...form.register('cnic', {
                onChange: (e) => form.setValue('cnic', maskCnic(e.target.value)),
              })}
            />
          </Field>
          <Field label={tc('phone')} error={err(errors.phone)} required>
            <Input numeric inputMode="tel" {...form.register('phone')} />
          </Field>
          <Field label={t('fields.permanentAddress')} error={err(errors.permanentAddress)} required>
            <Textarea rows={2} {...form.register('permanentAddress')} />
          </Field>
          <Field
            label={t('fields.emergencyContactName')}
            error={err(errors.emergencyContactName)}
            required
          >
            <Input {...form.register('emergencyContactName')} />
          </Field>
          <Field
            label={t('fields.emergencyContactPhone')}
            error={err(errors.emergencyContactPhone)}
            required
          >
            <Input numeric inputMode="tel" {...form.register('emergencyContactPhone')} />
          </Field>
          <Field
            label={t('fields.emergencyContactRelation')}
            error={err(errors.emergencyContactRelation)}
          >
            <Input {...form.register('emergencyContactRelation')} />
          </Field>
          {live && (
            <Field
              label={t('fields.expectedCheckoutDate')}
              hint={
                resident.notice
                  ? t('edit.noticeSetsDate', {
                      date: formatDate(resident.notice.leaveDate, locale),
                    })
                  : undefined
              }
              error={err(errors.expectedCheckoutDate)}
            >
              <Input type="date" numeric {...form.register('expectedCheckoutDate')} />
            </Field>
          )}
          {canRent && (
            <Field
              label={t('fields.monthlyRent')}
              hint={t('edit.rentHint')}
              error={err(errors.monthlyRent)}
              required
            >
              <Input numeric inputMode="numeric" {...form.register('monthlyRent')} />
            </Field>
          )}
        </form>
      </SheetContent>
    </Sheet>
  );
}
