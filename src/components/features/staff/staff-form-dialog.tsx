'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { useTranslations } from 'next-intl';
import { z } from 'zod';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { CheckboxField } from '@/components/ui/checkbox';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { toast } from '@/components/ui/toaster';
import { useErrorMessage } from '@/hooks/use-error-message';
import { useFieldError } from '@/hooks/use-field-error';
import {
  useCreateStaff,
  useUpdateStaff,
  type StaffCreated,
  type StaffMember,
} from '@/hooks/use-staff';
import { Link } from '@/i18n/navigation';
import { isApiError } from '@/lib/api/errors';
import type { Permission } from '@/lib/api/types';
import { applyFieldErrors } from '@/lib/forms';
import { newPasswordField, phoneField, requiredText } from '@/lib/validation/common';

import { PERMISSION_GROUPS, PRESETS } from './permissions';

const permissionsField = z.array(z.string()).min(1, 'permissionsRequired');
const createSchema = z.object({
  name: requiredText(120),
  phone: phoneField,
  password: newPasswordField,
  title: requiredText(60),
  permissions: permissionsField,
});
const editSchema = createSchema.pick({ title: true, permissions: true });
type CreateValues = z.infer<typeof createSchema>;

function randomPassword(): string {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  return Array.from(bytes, (b) => chars[b % chars.length]).join('');
}

export function StaffFormDialog({
  hostelId,
  open,
  onOpenChange,
  editing,
  onCreated,
}: {
  hostelId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** null = create */
  editing: StaffMember | null;
  onCreated: (result: StaffCreated, password: string) => void;
}) {
  const t = useTranslations('staff');
  const tc = useTranslations('common');
  const fieldError = useFieldError();
  const errorMessage = useErrorMessage();
  const create = useCreateStaff(hostelId);
  const update = useUpdateStaff(hostelId);
  const isEdit = editing !== null;

  const form = useForm<CreateValues>({
    resolver: zodResolver(isEdit ? (editSchema as unknown as typeof createSchema) : createSchema),
    values: isEdit
      ? {
          name: editing.name,
          phone: editing.phone,
          password: '',
          title: editing.title,
          permissions: editing.permissions,
        }
      : {
          name: '',
          phone: '',
          password: randomPassword(),
          title: t('form.presetWarden'),
          permissions: PRESETS.warden,
        },
  });
  const { errors } = form.formState;
  const limitError = isApiError(create.error, 'PLAN_STAFF_LIMIT') ? create.error : null;
  const otherError =
    create.error && !limitError && create.error.fieldErrors.length === 0 ? create.error : null;

  const permissionsError = errors.permissions?.message ? t('form.permissionsRequired') : undefined;

  const onSubmit = form.handleSubmit((v) => {
    const permissions = v.permissions as Permission[];
    if (isEdit) {
      update.mutate(
        { id: editing.id, body: { title: v.title, permissions } },
        {
          onSuccess: () => {
            toast.success(t('saved'));
            onOpenChange(false);
          },
        },
      );
      return;
    }
    create.mutate(
      { name: v.name, phone: v.phone, password: v.password, title: v.title, permissions },
      {
        onSuccess: (result) => {
          onOpenChange(false);
          onCreated(result, v.password);
        },
        onError: (e) => applyFieldErrors(e, form.setError, ['name', 'phone', 'password', 'title']),
      },
    );
  });

  const maxStaff =
    limitError &&
    typeof limitError.details === 'object' &&
    limitError.details !== null &&
    'max' in limitError.details
      ? Number((limitError.details as { max: unknown }).max)
      : 0;

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) create.reset();
        onOpenChange(o);
      }}
    >
      <DialogContent
        size="lg"
        title={isEdit ? t('form.editTitle', { name: editing.name }) : t('form.createTitle')}
        closeLabel={tc('close')}
        footer={
          <>
            <Button variant="secondary" onClick={() => onOpenChange(false)}>
              {tc('cancel')}
            </Button>
            <Button type="submit" form="staff-form" loading={create.isPending || update.isPending}>
              {isEdit ? t('form.save') : t('form.create')}
            </Button>
          </>
        }
      >
        <form id="staff-form" noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
          {limitError && (
            <Alert
              tone="warning"
              title={t('limitTitle')}
              action={
                <Link
                  href={`/hostels/${hostelId}/subscription`}
                  className="font-semibold underline"
                >
                  {t('upgrade')}
                </Link>
              }
            >
              {t('limitBody', { max: maxStaff })}
            </Alert>
          )}
          {otherError && <Alert tone="danger">{errorMessage(otherError)}</Alert>}
          {!isEdit && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t('form.name')} error={fieldError(errors.name)} required>
                <Input {...form.register('name')} autoComplete="off" />
              </Field>
              <Field label={t('form.phone')} error={fieldError(errors.phone)} required>
                <Input
                  {...form.register('phone')}
                  numeric
                  inputMode="tel"
                  placeholder="03001234567"
                />
              </Field>
              <Field
                label={t('form.password')}
                hint={t('form.passwordHint')}
                error={fieldError(errors.password)}
                required
                className="sm:col-span-2"
              >
                <div className="flex gap-2">
                  <Input
                    {...form.register('password')}
                    numeric
                    autoComplete="off"
                    className="flex-1"
                  />
                  <Button
                    variant="secondary"
                    onClick={() =>
                      form.setValue('password', randomPassword(), { shouldValidate: true })
                    }
                  >
                    {t('form.generate')}
                  </Button>
                </div>
              </Field>
            </div>
          )}
          <Field label={t('form.role')} error={fieldError(errors.title)} required>
            <Input {...form.register('title')} placeholder={t('form.rolePlaceholder')} />
          </Field>
          <fieldset className="flex flex-col gap-3">
            <legend className="mb-2 text-sm font-medium">{t('form.permissions')}</legend>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-2xs text-muted">{t('form.presets')}:</span>
              {(['warden', 'manager'] as const).map((p) => (
                <Button
                  key={p}
                  size="sm"
                  variant="soft"
                  onClick={() => {
                    form.setValue('permissions', PRESETS[p], { shouldValidate: true });
                    if (!isEdit || !form.getValues('title')) {
                      form.setValue(
                        'title',
                        p === 'warden' ? t('form.presetWarden') : t('form.presetManager'),
                      );
                    }
                  }}
                >
                  {p === 'warden' ? t('form.presetWarden') : t('form.presetManager')}
                </Button>
              ))}
            </div>
            <Controller
              control={form.control}
              name="permissions"
              render={({ field }) => (
                <div className="grid gap-3 sm:grid-cols-2">
                  {PERMISSION_GROUPS.map((group) => (
                    <div
                      key={group[0]}
                      className="flex flex-col gap-2.5 rounded-[var(--radius-control)] border border-border p-3"
                    >
                      {group.map((perm) => (
                        <CheckboxField
                          key={perm}
                          label={t(`permissions.${perm}`)}
                          checked={field.value.includes(perm)}
                          onCheckedChange={(c) =>
                            field.onChange(
                              c === true
                                ? [...field.value, perm]
                                : field.value.filter((p) => p !== perm),
                            )
                          }
                        />
                      ))}
                    </div>
                  ))}
                </div>
              )}
            />
            {permissionsError && (
              <p role="alert" className="text-2xs font-medium text-danger-text">
                {permissionsError}
              </p>
            )}
          </fieldset>
        </form>
      </DialogContent>
    </Dialog>
  );
}
