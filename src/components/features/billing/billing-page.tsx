'use client';

import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';

import { PageHeader } from '@/components/ui/page-header';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { usePathname, useRouter } from '@/i18n/navigation';

import { DepositsTab } from './deposits-tab';
import { DuesTab } from './dues-tab';
import { InvoicesTab } from './invoices-tab';

const TABS = ['invoices', 'dues', 'deposits'] as const;
type Tab = (typeof TABS)[number];

/** Billing (Module 6): tabs kept in the URL (`?tab=`). */
export function BillingPage() {
  const t = useTranslations('billing');
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const raw = params.get('tab');
  const tab: Tab = (TABS as readonly string[]).includes(raw ?? '') ? (raw as Tab) : 'invoices';

  return (
    <>
      <PageHeader title={t('title')} description={t('subtitle')} />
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
        <TabsContent value="invoices">
          <InvoicesTab />
        </TabsContent>
        <TabsContent value="dues">
          <DuesTab />
        </TabsContent>
        <TabsContent value="deposits">
          <DepositsTab />
        </TabsContent>
      </Tabs>
    </>
  );
}
