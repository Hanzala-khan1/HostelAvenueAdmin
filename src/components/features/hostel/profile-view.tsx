'use client';

import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';

import { ErrorState } from '@/components/layout/states';
import { Card, CardBody } from '@/components/ui/card';
import { PageHeader } from '@/components/ui/page-header';
import { PageSkeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from '@/components/ui/toaster';
import { useErrorMessage } from '@/hooks/use-error-message';
import { useHostel, useHostelDetail, useUpdateHostel, useWriteAccess } from '@/hooks/use-hostel';
import { usePathname, useRouter } from '@/i18n/navigation';
import type { HostelResponse } from '@/lib/api/types';
import { applyFieldErrors } from '@/lib/forms';

import { FacilitiesForm } from './facilities-form';
import {
  HOSTEL_DETAIL_FIELDS,
  HostelDetailsForm,
  detailsFromHostel,
  useHostelDetailsForm,
} from './hostel-details-form';
import { LocationPicker } from './location-picker';
import { PhotoManager } from './photo-manager';

const TABS = ['details', 'location', 'facilities', 'photos'] as const;
type Tab = (typeof TABS)[number];

function DetailsTab({ hostel }: { hostel: HostelResponse }) {
  const t = useTranslations('hostel.profile');
  const tc = useTranslations('common');
  const errorMessage = useErrorMessage();
  const write = useWriteAccess('HOSTEL_PROFILE_WRITE');
  const update = useUpdateHostel(hostel.id);
  const form = useHostelDetailsForm(detailsFromHostel(hostel));
  return (
    <HostelDetailsForm
      form={form}
      pending={update.isPending}
      disabled={write.disabled}
      submitLabel={tc('saveChanges')}
      onSubmit={(v) =>
        update.mutate(
          {
            name: v.name,
            genderType: v.genderType,
            cityId: v.cityId,
            areaId: v.areaId,
            address: v.address,
            description: v.description || null,
            contactPhone: v.contactPhone,
            whatsappNumber: v.whatsappNumber || null,
          },
          {
            onSuccess: (h) => {
              form.reset(detailsFromHostel(h));
              toast.success(t('saved'));
            },
            onError: (e) => {
              if (!applyFieldErrors(e, form.setError, HOSTEL_DETAIL_FIELDS))
                toast.error(errorMessage(e));
            },
          },
        )
      }
    />
  );
}

/** Settings → hostel profile (FR-6 details, FR-7 location, FR-8 facilities, FR-9 photos). */
export function ProfileView() {
  const t = useTranslations('hostel.profile');
  const tc = useTranslations('common');
  const { hostelId } = useHostel();
  const detail = useHostelDetail(hostelId);
  const write = useWriteAccess('HOSTEL_PROFILE_WRITE');
  const search = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const requested = search.get('tab');
  const tab: Tab = TABS.includes(requested as Tab) ? (requested as Tab) : 'details';

  const header = <PageHeader title={t('title')} description={t('subtitle')} />;
  if (detail.isPending) return <PageSkeleton />;
  if (detail.isError) {
    return (
      <>
        {header}
        <ErrorState error={detail.error} onRetry={() => void detail.refetch()} />
      </>
    );
  }
  const hostel = detail.data;

  return (
    <>
      {header}
      <Tabs
        value={tab}
        onValueChange={(v) => router.replace(`${pathname}?tab=${v}`, { scroll: false })}
      >
        <TabsList>
          {TABS.map((k) => (
            <TabsTrigger key={k} value={k}>
              {t(`tabs.${k}`)}
            </TabsTrigger>
          ))}
        </TabsList>
        <Card>
          <CardBody>
            <TabsContent value="details">
              <DetailsTab key={hostel.updatedAt} hostel={hostel} />
            </TabsContent>
            <TabsContent value="location">
              <LocationPicker hostel={hostel} />
            </TabsContent>
            <TabsContent value="facilities">
              <FacilitiesForm hostel={hostel} />
            </TabsContent>
            <TabsContent value="photos">
              <PhotoManager
                hostelId={hostelId}
                scope={{ kind: 'hostel' }}
                canWrite={!write.disabled}
                disabledReason={write.reason ? tc(write.reason) : undefined}
              />
            </TabsContent>
          </CardBody>
        </Card>
      </Tabs>
    </>
  );
}
