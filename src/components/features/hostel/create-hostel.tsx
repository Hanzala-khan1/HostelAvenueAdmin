'use client';

import { ArrowLeft, Info } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { Alert } from '@/components/ui/alert';
import { Card, CardBody } from '@/components/ui/card';
import { PageHeader } from '@/components/ui/page-header';
import { useErrorMessage } from '@/hooks/use-error-message';
import { useCreateHostel } from '@/hooks/use-hostel';
import { Link, useRouter } from '@/i18n/navigation';
import type { MeResponse } from '@/lib/api/types';
import { applyFieldErrors } from '@/lib/forms';

import {
  HOSTEL_DETAIL_FIELDS,
  HostelDetailsForm,
  useHostelDetailsForm,
} from './hostel-details-form';

/** FR-6 create + FR-14 "Add another hostel". The API enforces the hostel limit (HOSTEL_LIMIT). */
export function CreateHostel({ me }: { me: MeResponse }) {
  const t = useTranslations('hostel.create');
  const tc = useTranslations('common');
  const errorMessage = useErrorMessage();
  const router = useRouter();
  const create = useCreateHostel();
  const form = useHostelDetailsForm();
  const first = me.hostels[0];

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title={first ? t('titleAnother') : t('title')}
        description={t('subtitle')}
        back={
          first && (
            <Link
              href={`/hostels/${first.id}`}
              className="inline-flex items-center gap-1 text-sm text-muted hover:text-fg"
            >
              <ArrowLeft className="size-4 rtl:rotate-180" /> {tc('back')}
            </Link>
          )
        }
      />
      {create.error && create.error.fieldErrors.length === 0 && (
        <Alert tone="danger" className="mb-4">
          {errorMessage(create.error)}
        </Alert>
      )}
      <Card>
        <CardBody>
          <HostelDetailsForm
            form={form}
            pending={create.isPending}
            submitLabel={t('submit')}
            onSubmit={(v) =>
              create.mutate(
                {
                  name: v.name,
                  genderType: v.genderType,
                  cityId: v.cityId,
                  areaId: v.areaId,
                  address: v.address,
                  description: v.description || undefined,
                  contactPhone: v.contactPhone,
                  whatsappNumber: v.whatsappNumber || undefined,
                },
                {
                  onSuccess: (h) => router.replace(`/hostels/${h.id}`),
                  onError: (e) => applyFieldErrors(e, form.setError, HOSTEL_DETAIL_FIELDS),
                },
              )
            }
          />
        </CardBody>
      </Card>
      <p className="mt-4 flex items-start gap-2 text-xs text-muted">
        <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
        {t('trialNote')}
      </p>
    </div>
  );
}
