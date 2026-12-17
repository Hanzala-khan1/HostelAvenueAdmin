'use client';

import { ArrowLeft } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { PermissionGate } from '@/components/features/residents/permission-gate';
import { ResidentForm } from '@/components/features/residents/resident-form';
import { PageHeader } from '@/components/ui/page-header';
import { useHostel } from '@/hooks/use-hostel';
import { Link } from '@/i18n/navigation';

export default function NewResidentPage() {
  const t = useTranslations('residents');
  const tc = useTranslations('common');
  const { hostelId } = useHostel();
  return (
    <PermissionGate permission="RESIDENTS_WRITE">
      <div className="mx-auto max-w-3xl">
        <PageHeader
          title={t('form.title')}
          description={t('form.subtitle')}
          back={
            <Link
              href={`/hostels/${hostelId}/residents`}
              className="inline-flex items-center gap-1 text-sm text-muted hover:text-fg"
            >
              <ArrowLeft className="size-4 rtl:rotate-180" /> {tc('back')}
            </Link>
          }
        />
        <ResidentForm />
      </div>
    </PermissionGate>
  );
}
