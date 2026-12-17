'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, ArrowLeft, ArrowRight, Check, FileUp } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { Controller, useForm, type FieldPath } from 'react-hook-form';
import { z } from 'zod';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardBody } from '@/components/ui/card';
import { CheckboxField } from '@/components/ui/checkbox';
import { Field } from '@/components/ui/field';
import { Input, Textarea } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { toast } from '@/components/ui/toaster';
import { useErrorMessage } from '@/hooks/use-error-message';
import { useFieldError } from '@/hooks/use-field-error';
import { useHostel } from '@/hooks/use-hostel';
import { lookupCnic, useCreateResident, useUploadCnicDoc } from '@/hooks/use-residents';
import { useConvertSeatRequest } from '@/hooks/use-seat-requests';
import { useRouter } from '@/i18n/navigation';
import type { ApiError } from '@/lib/api/errors';
import type { HostelSeatRequest, Schema } from '@/lib/api/types';
import { formatDate, formatMoney, formatPhone, todayIso } from '@/lib/format';
import { applyFieldErrors } from '@/lib/forms';
import { cn } from '@/lib/utils/cn';
import { phoneField } from '@/lib/validation/common';

import { MethodOptions, amountRule, parseAmount } from '../billing/shared';
import { SeatPicker, type PickerSeat } from './seat-picker';
import { CNIC_PATTERN, maskCnic } from './shared';

const text = (max: number) => z.string().trim().min(1, 'required').max(max, 'maxLength');
const optionalAmount = z.string().refine((v) => v.trim() === '' || amountRule(v), 'number');

const schema = z
  .object({
    fullName: text(120),
    fatherName: text(120),
    cnic: z.string().regex(CNIC_PATTERN, 'cnic'),
    phone: phoneField,
    permanentAddress: text(300),
    emergencyContactName: text(120),
    emergencyContactPhone: phoneField,
    emergencyContactRelation: z.string().trim().max(60, 'maxLength'),
    seatId: z.string().min(1, 'seatRequired'),
    checkInDate: z.string().min(1, 'required'),
    expectedCheckoutDate: z.string(),
    monthlyRent: optionalAmount,
    securityDepositAmount: optionalAmount,
    depositNow: z.boolean(),
    depositAmount: optionalAmount,
    depositMethod: z.enum(['CASH', 'EASYPAISA', 'JAZZCASH', 'BANK_TRANSFER']),
    consentConfirmed: z.boolean().refine((v) => v, 'consentRequired'),
  })
  .refine((v) => !v.depositNow || parseAmount(v.depositAmount) !== undefined, {
    path: ['depositAmount'],
    message: 'required',
  });
type Values = z.infer<typeof schema>;

const STEPS: {
  key: 'personal' | 'emergency' | 'stay' | 'documents';
  fields: FieldPath<Values>[];
}[] = [
  { key: 'personal', fields: ['fullName', 'fatherName', 'cnic', 'phone', 'permanentAddress'] },
  {
    key: 'emergency',
    fields: ['emergencyContactName', 'emergencyContactPhone', 'emergencyContactRelation'],
  },
  {
    key: 'stay',
    fields: [
      'seatId',
      'checkInDate',
      'expectedCheckoutDate',
      'monthlyRent',
      'securityDepositAmount',
      'depositAmount',
    ],
  },
  { key: 'documents', fields: ['consentConfirmed'] },
];

const SERVER_FIELDS = [
  'fullName',
  'fatherName',
  'cnic',
  'phone',
  'permanentAddress',
  'emergencyContactName',
  'emergencyContactPhone',
  'emergencyContactRelation',
  'seatId',
  'checkInDate',
  'expectedCheckoutDate',
  'monthlyRent',
  'securityDepositAmount',
] as const;

/**
 * FR-29 / FR-31 / FR-32 / FR-30: multi-step add-resident form.
 * With `fromRequest` (FR-101 "Add as resident"): pre-filled from the accepted seat request, the seat
 * is fixed, and it saves through `POST …/seat-requests/:id/convert`.
 */
export function ResidentForm({ fromRequest }: { fromRequest?: HostelSeatRequest } = {}) {
  const t = useTranslations('residents');
  const tc = useTranslations('common');
  const tv = useTranslations('residents.validation');
  const ts = useTranslations('seatRequests');
  const locale = useLocale();
  const baseFieldError = useFieldError();
  const errorMessage = useErrorMessage();
  const router = useRouter();
  const { hostelId, can } = useHostel();
  const create = useCreateResident(hostelId);
  const convert = useConvertSeatRequest(hostelId, fromRequest?.id ?? '');
  const prefill = fromRequest?.residentPrefill ?? null;
  const upload = useUploadCnicDoc(hostelId);
  const preselected = useSearchParams().get('seatId');

  const [step, setStep] = useState(0);
  const [seat, setSeat] = useState<PickerSeat | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [liveStay, setLiveStay] = useState<Schema<'CnicLookupResponseDto'>['liveStay']>(null);
  const [checking, setChecking] = useState(false);

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      fullName: prefill?.fullName ?? '',
      fatherName: '',
      cnic: '',
      phone: prefill ? formatPhone(prefill.phone) : '',
      permanentAddress: '',
      emergencyContactName: '',
      emergencyContactPhone: '',
      emergencyContactRelation: '',
      seatId: prefill?.seatId ?? preselected ?? '',
      checkInDate: prefill?.checkInDate ?? todayIso(),
      expectedCheckoutDate: '',
      monthlyRent: '',
      securityDepositAmount: '',
      depositNow: false,
      depositAmount: '',
      depositMethod: 'CASH',
      consentConfirmed: false,
    },
  });
  const { errors } = form.formState;
  const depositNow = form.watch('depositNow');
  const seatId = form.watch('seatId');

  // Resident-specific validation keys first, then the shared ones.
  const fieldError = (e: Parameters<typeof baseFieldError>[0]) =>
    e?.message && e.type !== 'server' && tv.has(e.message as Parameters<typeof tv>[0])
      ? tv(e.message as Parameters<typeof tv>[0])
      : baseFieldError(e);

  async function next() {
    const ok = await form.trigger(STEPS[step]!.fields);
    if (!ok) return;
    if (step === 0) {
      // Warn about a live stay with the same CNIC in this hostel (API answers 409 on save too).
      setChecking(true);
      try {
        const res = await lookupCnic(hostelId, form.getValues('cnic'));
        setLiveStay(res.liveStay);
        if (res.liveStay) return;
      } catch {
        setLiveStay(null);
      } finally {
        setChecking(false);
      }
    }
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  }

  function pickSeat(s: PickerSeat) {
    setSeat(s);
    form.setValue('seatId', s.id, { shouldValidate: true });
    // Pre-fill from the seat (FR-31); the owner may change them for this resident.
    form.setValue('monthlyRent', String(s.monthlyRent));
    form.setValue('securityDepositAmount', String(s.securityDeposit));
  }

  const onSubmit = form.handleSubmit((v) => {
    // Shared by add-resident and convert (FR-101); only a normal create sends the picked seat.
    const body: Schema<'ConvertSeatRequestDto'> = {
      fullName: v.fullName,
      fatherName: v.fatherName,
      cnic: v.cnic,
      phone: v.phone,
      permanentAddress: v.permanentAddress,
      emergencyContactName: v.emergencyContactName,
      emergencyContactPhone: v.emergencyContactPhone,
      emergencyContactRelation: v.emergencyContactRelation || undefined,
      checkInDate: v.checkInDate,
      expectedCheckoutDate: v.expectedCheckoutDate || undefined,
      monthlyRent: parseAmount(v.monthlyRent),
      securityDepositAmount: parseAmount(v.securityDepositAmount),
      depositCollected:
        v.depositNow && parseAmount(v.depositAmount)
          ? { amount: parseAmount(v.depositAmount)!, method: v.depositMethod }
          : undefined,
      consentConfirmed: v.consentConfirmed,
    };
    const handlers = {
      onSuccess: async (resident: Schema<'ResidentResponseDto'>) => {
        toast.success(t('added', { name: resident.fullName }));
        if (file) {
          try {
            await upload.mutateAsync({ stayId: resident.id, file });
          } catch (e) {
            toast.error(t('cnicDoc.uploadFailed'), { description: errorMessage(e) });
          }
        }
        router.replace(`/hostels/${hostelId}/residents/${resident.id}`);
      },
      onError: (e: ApiError) => {
        if (applyFieldErrors(e, form.setError, SERVER_FIELDS)) {
          const first = e.fieldErrors[0]?.path;
          const idx = STEPS.findIndex((s) => s.fields.includes(first as FieldPath<Values>));
          if (idx >= 0) setStep(idx);
          return;
        }
        if (e.code === 'SEAT_OCCUPIED' && !fromRequest) {
          form.setValue('seatId', '');
          setSeat(null);
          setStep(2);
        }
        if (e.code === 'CNIC_ALREADY_ACTIVE') setStep(0);
        toast.error(errorMessage(e));
      },
    };
    if (fromRequest) convert.mutate(body, handlers);
    else create.mutate({ ...body, seatId: v.seatId, checkInDate: v.checkInDate }, handlers);
  });

  const stepKey = STEPS[step]!.key;
  const last = step === STEPS.length - 1;

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      {/* Stepper */}
      <ol className="flex items-center gap-2" aria-label={t('form.steps')}>
        {STEPS.map((s, i) => (
          <li key={s.key} className="flex min-w-0 flex-1 items-center gap-2">
            <span
              aria-current={i === step ? 'step' : undefined}
              className={cn(
                'num grid size-7 shrink-0 place-items-center rounded-full border text-xs font-semibold transition-colors duration-200',
                i < step && 'border-primary bg-primary text-primary-fg',
                i === step && 'border-primary bg-primary-soft text-primary-text',
                i > step && 'border-border text-muted',
              )}
            >
              {i < step ? <Check className="size-3.5" /> : i + 1}
            </span>
            <span
              className={cn(
                'hidden truncate text-xs sm:block',
                i === step ? 'font-semibold text-fg' : 'text-muted',
              )}
            >
              {t(`form.step.${s.key}`)}
            </span>
            {i < STEPS.length - 1 && <span aria-hidden className="h-px flex-1 bg-border" />}
          </li>
        ))}
      </ol>

      <Card>
        <CardBody className="flex flex-col gap-4">
          <h2 className="text-base font-semibold">{t(`form.step.${stepKey}`)}</h2>

          {stepKey === 'personal' && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t('fields.fullName')} error={fieldError(errors.fullName)} required>
                <Input {...form.register('fullName')} autoComplete="off" />
              </Field>
              <Field label={t('fields.fatherName')} error={fieldError(errors.fatherName)} required>
                <Input {...form.register('fatherName')} autoComplete="off" />
              </Field>
              <Controller
                control={form.control}
                name="cnic"
                render={({ field }) => (
                  <Field
                    label={t('fields.cnic')}
                    hint="#####-#######-#"
                    error={fieldError(errors.cnic)}
                    required
                  >
                    <Input
                      numeric
                      inputMode="numeric"
                      placeholder="35202-1234567-1"
                      value={field.value}
                      onBlur={field.onBlur}
                      onChange={(e) => {
                        setLiveStay(null);
                        field.onChange(maskCnic(e.target.value));
                      }}
                    />
                  </Field>
                )}
              />
              <Field label={tc('phone')} error={fieldError(errors.phone)} required>
                <Input
                  {...form.register('phone')}
                  numeric
                  inputMode="tel"
                  placeholder="03001234567"
                />
              </Field>
              <Field
                label={t('fields.permanentAddress')}
                error={fieldError(errors.permanentAddress)}
                required
                className="sm:col-span-2"
              >
                <Textarea {...form.register('permanentAddress')} rows={2} />
              </Field>
              {liveStay && (
                <Alert tone="warning" title={t('form.cnicLive')} className="sm:col-span-2">
                  {t('form.cnicLiveBody', {
                    name: liveStay.fullName,
                    seat: `${liveStay.roomNumber}-${liveStay.seatLabel}`,
                    date: formatDate(liveStay.checkInDate, locale),
                  })}
                </Alert>
              )}
            </div>
          )}

          {stepKey === 'emergency' && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label={t('fields.emergencyContactName')}
                error={fieldError(errors.emergencyContactName)}
                required
              >
                <Input {...form.register('emergencyContactName')} />
              </Field>
              <Field
                label={t('fields.emergencyContactPhone')}
                error={fieldError(errors.emergencyContactPhone)}
                required
              >
                <Input
                  {...form.register('emergencyContactPhone')}
                  numeric
                  inputMode="tel"
                  placeholder="03001234567"
                />
              </Field>
              <Field
                label={t('fields.emergencyContactRelation')}
                error={fieldError(errors.emergencyContactRelation)}
              >
                <Input
                  {...form.register('emergencyContactRelation')}
                  placeholder={t('fields.relationPlaceholder')}
                />
              </Field>
            </div>
          )}

          {stepKey === 'stay' && (
            <div className="flex flex-col gap-5">
              <div>
                <p className="mb-2 text-sm font-medium">
                  {t('fields.seat')} <span className="text-danger-text">*</span>
                </p>
                {seat && (
                  <p className="mb-3 text-sm text-muted">
                    {t('form.selectedSeat')}{' '}
                    <span className="num font-semibold text-fg">
                      {seat.roomNumber}-{seat.label}
                    </span>
                  </p>
                )}
                {fromRequest ? (
                  <p className="text-sm text-muted">
                    {ts('fixedSeat')}:{' '}
                    <span className="num font-semibold text-fg">
                      {fromRequest.seat.roomNumber}-{fromRequest.seat.label}
                    </span>
                  </p>
                ) : (
                  <>
                    {!seat && seatId && (
                      <p className="mb-3 text-sm text-muted">{t('form.seatPreselected')}</p>
                    )}
                    <SeatPicker hostelId={hostelId} value={seatId || null} onChange={pickSeat} />
                  </>
                )}
                {errors.seatId && (
                  <p role="alert" className="mt-2 text-2xs font-medium text-danger-text">
                    {fieldError(errors.seatId)}
                  </p>
                )}
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  label={t('fields.checkInDate')}
                  error={fieldError(errors.checkInDate)}
                  required
                >
                  <Input type="date" numeric {...form.register('checkInDate')} />
                </Field>
                <Field
                  label={t('fields.expectedCheckoutDate')}
                  error={fieldError(errors.expectedCheckoutDate)}
                >
                  <Input type="date" numeric {...form.register('expectedCheckoutDate')} />
                </Field>
                <Field
                  label={t('fields.monthlyRent')}
                  hint={
                    seat ? t('form.fromSeat', { amount: formatMoney(seat.monthlyRent) }) : undefined
                  }
                  error={fieldError(errors.monthlyRent)}
                >
                  <Input numeric inputMode="numeric" {...form.register('monthlyRent')} />
                </Field>
                <Field
                  label={t('fields.securityDeposit')}
                  hint={
                    seat
                      ? t('form.fromSeat', { amount: formatMoney(seat.securityDeposit) })
                      : undefined
                  }
                  error={fieldError(errors.securityDepositAmount)}
                >
                  <Input numeric inputMode="numeric" {...form.register('securityDepositAmount')} />
                </Field>
              </div>
              {can('BILLING_WRITE') && (
                <div className="flex flex-col gap-3 rounded-[var(--radius-control)] border border-border p-3">
                  <Controller
                    control={form.control}
                    name="depositNow"
                    render={({ field }) => (
                      <CheckboxField
                        checked={field.value}
                        onCheckedChange={(c) => field.onChange(c === true)}
                        label={t('form.depositNow')}
                        description={t('form.depositNowHint')}
                      />
                    )}
                  />
                  {depositNow && (
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field label={tc('amount')} error={fieldError(errors.depositAmount)} required>
                        <Input numeric inputMode="numeric" {...form.register('depositAmount')} />
                      </Field>
                      <Field label={t('fields.method')}>
                        <Select {...form.register('depositMethod')}>
                          <MethodOptions />
                        </Select>
                      </Field>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {stepKey === 'documents' && (
            <div className="flex flex-col gap-4">
              <div>
                <p className="mb-1 text-sm font-medium">{t('cnicDoc.title')}</p>
                <p className="mb-2 text-2xs text-muted">{t('cnicDoc.hint')}</p>
                <label className="flex cursor-pointer items-center gap-3 rounded-[var(--radius-control)] border border-dashed border-border-strong p-4 text-sm transition-colors hover:bg-surface-2">
                  <FileUp className="size-5 text-muted" aria-hidden />
                  <span className="min-w-0 flex-1 truncate">
                    {file ? file.name : t('cnicDoc.choose')}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,application/pdf"
                    className="sr-only"
                    onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                  />
                </label>
              </div>
              <Controller
                control={form.control}
                name="consentConfirmed"
                render={({ field }) => (
                  <CheckboxField
                    checked={field.value}
                    onCheckedChange={(c) => field.onChange(c === true)}
                    label={t('form.consent')}
                    description={t('form.consentHint')}
                    error={fieldError(errors.consentConfirmed)}
                  />
                )}
              />
            </div>
          )}
        </CardBody>
      </Card>

      <div className="flex items-center justify-between gap-2">
        <Button variant="secondary" disabled={step === 0} onClick={() => setStep((s) => s - 1)}>
          <ArrowLeft className="rtl:rotate-180" /> {tc('previous')}
        </Button>
        {last ? (
          <Button type="submit" loading={create.isPending || convert.isPending || upload.isPending}>
            <Check /> {t('form.save')}
          </Button>
        ) : (
          <Button
            onClick={() => void next()}
            loading={checking}
            disabled={step === 0 && Boolean(liveStay)}
          >
            {tc('next')} <ArrowRight className="rtl:rotate-180" />
          </Button>
        )}
      </div>
      {step === 0 && liveStay && (
        <p className="flex items-center gap-1.5 text-2xs text-warning-text">
          <AlertTriangle className="size-3.5" /> {t('form.cnicLiveBlock')}
        </p>
      )}
    </form>
  );
}
