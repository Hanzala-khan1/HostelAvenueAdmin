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
import { Select } from '@/components/ui/select';
import { toast } from '@/components/ui/toaster';
import { useSavePackage, type AdminPackage } from '@/hooks/use-admin';
import { useErrorMessage } from '@/hooks/use-error-message';
import { useFieldError } from '@/hooks/use-field-error';
import { applyFieldErrors } from '@/lib/forms';

const schema = z.object({
  prepayMonths: z
    .string()
    .refine((v) => /^\d+$/.test(v) && Number(v) >= 2 && Number(v) <= 36, 'number'),
  discountType: z.enum(['PERCENT', 'FREE_MONTHS']),
  discountValue: z.string().refine((v) => /^\d+$/.test(v) && Number(v) >= 1, 'positive'),
  isActive: z.boolean(),
});
type Values = z.infer<typeof schema>;

/** Create / edit a prepay discount package (FR-72, FR-99). `undefined` = closed, `null` = new. */
export function PackageDialog({
  pkg,
  onClose,
}: {
  pkg: AdminPackage | null | undefined;
  onClose: () => void;
}) {
  const t = useTranslations('admin.plans');
  const tc = useTranslations('common');
  const fieldError = useFieldError();
  const errorMessage = useErrorMessage();
  const save = useSavePackage();
  const form = useForm<Values>({ resolver: zodResolver(schema) });
  const { errors } = form.formState;
  const type = form.watch('discountType');

  useEffect(() => {
    if (pkg === undefined) return;
    save.reset();
    form.reset({
      prepayMonths: pkg ? String(pkg.prepayMonths) : '6',
      discountType: pkg?.discountType ?? 'PERCENT',
      discountValue: pkg ? String(pkg.discountValue) : '',
      isActive: pkg?.isActive ?? true,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pkg]);

  const onSubmit = form.handleSubmit((v) => {
    const body = {
      prepayMonths: Number(v.prepayMonths),
      discountType: v.discountType,
      discountValue: Number(v.discountValue),
      isActive: v.isActive,
    };
    save.mutate(pkg ? { id: pkg.id, body } : { body }, {
      onSuccess: () => {
        toast.success(t('packageSaved'));
        onClose();
      },
      onError: (e) =>
        applyFieldErrors(e, form.setError, ['prepayMonths', 'discountType', 'discountValue']),
    });
  });

  return (
    <Dialog open={pkg !== undefined} onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        size="sm"
        title={pkg ? t('packageEditTitle') : t('packageCreateTitle')}
        closeLabel={tc('close')}
        footer={
          <>
            <Button variant="secondary" onClick={onClose}>
              {tc('cancel')}
            </Button>
            <Button type="submit" form="package-form" loading={save.isPending}>
              {tc('save')}
            </Button>
          </>
        }
      >
        <form id="package-form" noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
          {save.error && !save.error.fieldErrors.length && (
            <Alert tone="danger">{errorMessage(save.error)}</Alert>
          )}
          <Field
            label={t('prepayMonths')}
            hint="2–36"
            error={fieldError(errors.prepayMonths)}
            required
          >
            <Input {...form.register('prepayMonths')} numeric inputMode="numeric" />
          </Field>
          <Field label={t('discountType')} error={fieldError(errors.discountType)} required>
            <Select {...form.register('discountType')}>
              <option value="PERCENT">{t('discountTypes.PERCENT')}</option>
              <option value="FREE_MONTHS">{t('discountTypes.FREE_MONTHS')}</option>
            </Select>
          </Field>
          <Field
            label={t('discountValue')}
            hint={type === 'FREE_MONTHS' ? t('freeMonthsHint') : t('percentHint')}
            error={fieldError(errors.discountValue)}
            required
          >
            <Input {...form.register('discountValue')} numeric inputMode="numeric" />
          </Field>
          <Controller
            control={form.control}
            name="isActive"
            render={({ field }) => (
              <label className="flex items-center justify-between gap-3 rounded-[10px] border border-border p-3 text-sm font-medium">
                {field.value ? t('active') : t('inactive')}
                <Switch
                  checked={field.value ?? true}
                  onCheckedChange={field.onChange}
                  aria-label={t('active')}
                />
              </label>
            )}
          />
        </form>
      </DialogContent>
    </Dialog>
  );
}
