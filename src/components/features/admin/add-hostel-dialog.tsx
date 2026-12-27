'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useLocale, useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Input, Textarea } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { toast } from '@/components/ui/toaster';
import { useCreateHostelForOwner, usePublicAreas, usePublicCities } from '@/hooks/use-admin';
import { useErrorMessage } from '@/hooks/use-error-message';
import { useFieldError } from '@/hooks/use-field-error';
import { useRouter } from '@/i18n/navigation';
import { applyFieldErrors } from '@/lib/forms';
import { phoneField } from '@/lib/validation/common';

import { localName } from './helpers';

const optionalPhone = z
  .string()
  .trim()
  .refine((v) => v === '' || phoneField.safeParse(v).success, 'phone');

const schema = z.object({
  name: z.string().trim().min(2, 'required').max(120, 'maxLength'),
  genderType: z.enum(['BOYS', 'GIRLS']),
  cityId: z.string().min(1, 'required'),
  areaId: z.string().min(1, 'required'),
  address: z.string().trim().min(1, 'required').max(300, 'maxLength'),
  contactPhone: phoneField,
  whatsappNumber: optionalPhone,
  description: z.string().trim().max(2000, 'maxLength'),
});
type Values = z.infer<typeof schema>;
const FIELDS = [
  'name',
  'genderType',
  'cityId',
  'areaId',
  'address',
  'contactPhone',
  'whatsappNumber',
  'description',
];

/** POST /admin/owners/:ownerId/hostels — Draft hostel with a trial for this owner (FR-76, FR-51). */
export function AddHostelDialog({
  owner,
  onClose,
}: {
  owner: { id: string; name: string; phone: string } | null;
  onClose: () => void;
}) {
  const t = useTranslations('admin.addHostel');
  const th = useTranslations('admin.hostels');
  const tc = useTranslations('common');
  const locale = useLocale();
  const router = useRouter();
  const fieldError = useFieldError();
  const errorMessage = useErrorMessage();
  const create = useCreateHostelForOwner();
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      genderType: 'BOYS',
      cityId: '',
      areaId: '',
      address: '',
      contactPhone: '',
      whatsappNumber: '',
      description: '',
    },
  });
  const { errors } = form.formState;
  const cityId = form.watch('cityId');
  const cities = usePublicCities();
  const areas = usePublicAreas(cityId || undefined);

  function close() {
    form.reset();
    create.reset();
    onClose();
  }

  const onSubmit = form.handleSubmit((v) => {
    if (!owner) return;
    create.mutate(
      {
        ownerId: owner.id,
        body: {
          name: v.name,
          genderType: v.genderType,
          cityId: v.cityId,
          areaId: v.areaId,
          address: v.address,
          contactPhone: v.contactPhone,
          whatsappNumber: v.whatsappNumber || undefined,
          description: v.description || undefined,
        },
      },
      {
        onSuccess: (h) => {
          toast.success(t('created'));
          close();
          router.push(`/admin/hostels/${h.id}`);
        },
        onError: (e) => applyFieldErrors(e, form.setError, FIELDS),
      },
    );
  });

  return (
    <Dialog open={owner !== null} onOpenChange={(o) => !o && close()}>
      <DialogContent
        size="lg"
        title={t('title', { name: owner?.name ?? '' })}
        description={t('body')}
        closeLabel={tc('close')}
        footer={
          <>
            <Button variant="secondary" onClick={close}>
              {tc('cancel')}
            </Button>
            <Button type="submit" form="add-hostel" loading={create.isPending}>
              {t('submit')}
            </Button>
          </>
        }
      >
        <form id="add-hostel" noValidate onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
          {create.error && !create.error.fieldErrors.length && (
            <Alert tone="danger" className="sm:col-span-2">
              {errorMessage(create.error)}
            </Alert>
          )}
          <Field
            label={t('name')}
            error={fieldError(errors.name)}
            required
            className="sm:col-span-2"
          >
            <Input {...form.register('name')} />
          </Field>
          <Field label={t('genderType')} error={fieldError(errors.genderType)} required>
            <Select {...form.register('genderType')}>
              <option value="BOYS">{th('genders.BOYS')}</option>
              <option value="GIRLS">{th('genders.GIRLS')}</option>
            </Select>
          </Field>
          <Field label={t('city')} error={fieldError(errors.cityId)} required>
            <Select {...form.register('cityId', { onChange: () => form.setValue('areaId', '') })}>
              <option value="">{t('pickCity')}</option>
              {cities.data?.map((c) => (
                <option key={c.id} value={c.id}>
                  {localName(c, locale)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t('area')} error={fieldError(errors.areaId)} required>
            <Select {...form.register('areaId')} disabled={!cityId}>
              <option value="">{areas.data?.length === 0 ? t('noAreas') : t('pickArea')}</option>
              {areas.data?.map((a) => (
                <option key={a.id} value={a.id}>
                  {localName(a, locale)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t('address')} error={fieldError(errors.address)} required>
            <Input {...form.register('address')} />
          </Field>
          <Field label={t('contactPhone')} error={fieldError(errors.contactPhone)} required>
            <Input
              {...form.register('contactPhone')}
              numeric
              inputMode="tel"
              placeholder={owner?.phone ? undefined : '03001234567'}
            />
          </Field>
          <Field label={t('whatsapp')} error={fieldError(errors.whatsappNumber)}>
            <Input {...form.register('whatsappNumber')} numeric inputMode="tel" />
          </Field>
          <Field
            label={t('description')}
            error={fieldError(errors.description)}
            className="sm:col-span-2"
          >
            <Textarea {...form.register('description')} />
          </Field>
        </form>
      </DialogContent>
    </Dialog>
  );
}
