'use client';

import { ArrowLeft } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { use } from 'react';

import { CheckoutWizard } from '@/components/features/residents/checkout-wizard';
import { PermissionGate } from '@/components/features/residents/permission-gate';
import { PageHeader } from '@/components/ui/page-header';
import { useHostel } from '@/hooks/use-hostel';
import { Link } from '@/i18n/navigation';

export default function CheckoutPage({ params }: { params: Promise<{ stayId: string }> }) {
  const { stayId } = use(params);
  const t = useTranslations('residents.checkout');
  const tc = useTranslations('common');
  const { hostelId } = useHostel();
  return (
    <PermissionGate permission="RESIDENTS_WRITE">
      <div className="mx-auto max-w-3xl">
        <PageHeader
          title={t('title')}
          description={t('subtitle')}
          back={
            <Link
              href={`/hostels/${hostelId}/residents/${stayId}`}
              className="inline-flex items-center gap-1 text-sm text-muted hover:text-fg"
            >
              <ArrowLeft className="size-4 rtl:rotate-180" /> {tc('back')}
            </Link>
          }
        />
        <CheckoutWizard stayId={stayId} />
      </div>
    </PermissionGate>
  );
}
