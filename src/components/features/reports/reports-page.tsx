'use client';

import { FileSpreadsheet, Printer } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { useState, type FormEvent } from 'react';

import { ErrorState, NoAccess } from '@/components/layout/states';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { FilterBar, PageHeader } from '@/components/ui/page-header';
import { PageSkeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useHostel } from '@/hooks/use-hostel';
import {
  useDownloadReport,
  useIncomeReport,
  useOccupancyReport,
  type IncomeRange,
  type ReportKind,
} from '@/hooks/use-reports';
import { Link, usePathname, useRouter } from '@/i18n/navigation';
import { downloadBlob, formatDateTime } from '@/lib/format';

import { IncomeView } from './income-view';
import { OccupancyView } from './occupancy-view';

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

function rangeFrom(params: URLSearchParams): IncomeRange {
  const from = params.get('from') ?? '';
  const to = params.get('to') ?? '';
  return { from: MONTH.test(from) ? from : undefined, to: MONTH.test(to) ? to : undefined };
}

function Generated({ at }: { at: string }) {
  const t = useTranslations('reports');
  const locale = useLocale();
  return (
    <p className="text-2xs text-muted">{t('generatedAt', { date: formatDateTime(at, locale) })}</p>
  );
}

function OccupancyTab({ hostelId }: { hostelId: string }) {
  const report = useOccupancyReport(hostelId);
  if (report.isPending) return <PageSkeleton rows={4} />;
  if (report.isError)
    return <ErrorState error={report.error} onRetry={() => void report.refetch()} />;
  return (
    <div className="flex flex-col gap-2">
      <Generated at={report.data.generatedAt} />
      <OccupancyView report={report.data} />
    </div>
  );
}

function IncomeTab({ hostelId, range }: { hostelId: string; range: IncomeRange }) {
  const report = useIncomeReport(hostelId, range);
  if (report.isPending) return <PageSkeleton rows={4} />;
  if (report.isError)
    return <ErrorState error={report.error} onRetry={() => void report.refetch()} />;
  return (
    <div className="flex flex-col gap-2">
      <Generated at={report.data.generatedAt} />
      <IncomeView report={report.data} />
    </div>
  );
}

/** FR-52 / FR-53 / FR-55 — tab and month range live in the URL. */
export function ReportsPage() {
  const t = useTranslations('reports');
  const tc = useTranslations('common');
  const locale = useLocale();
  const { hostelId, can } = useHostel();
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const download = useDownloadReport(hostelId);

  const tab: ReportKind = params.get('tab') === 'income' ? 'income' : 'occupancy';
  const range = rangeFrom(params);
  const [from, setFrom] = useState(range.from ?? '');
  const [to, setTo] = useState(range.to ?? '');

  if (!can('REPORTS_READ')) {
    return (
      <NoAccess
        title={tc('notFoundTitle')}
        body={tc('noPermission')}
        homeLabel={tc('goHome')}
        homeHref={`/hostels/${hostelId}`}
      />
    );
  }

  function setQuery(next: Record<string, string | undefined>) {
    const q = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(next)) {
      if (v) q.set(k, v);
      else q.delete(k);
    }
    router.replace(`${pathname}?${q.toString()}`, { scroll: false });
  }

  function applyRange(e: FormEvent) {
    e.preventDefault();
    setQuery({ from: from || undefined, to: to || undefined });
  }

  const printQuery = new URLSearchParams();
  if (tab === 'income') {
    if (range.from) printQuery.set('from', range.from);
    if (range.to) printQuery.set('to', range.to);
  }
  const printHref = `/print/${hostelId}/reports/${tab}${printQuery.size ? `?${printQuery}` : ''}`;

  return (
    <>
      <PageHeader
        title={t('title')}
        description={t('description')}
        actions={
          <>
            <Button
              variant="secondary"
              loading={download.isPending}
              onClick={() =>
                download.mutate(
                  { kind: tab, range, lang: locale === 'ur' ? 'UR' : 'EN' },
                  { onSuccess: (blob) => downloadBlob(blob, `${tab}-report.xlsx`) },
                )
              }
            >
              <FileSpreadsheet /> {t('downloadExcel')}
            </Button>
            <Button variant="secondary" asChild>
              <Link href={printHref} target="_blank">
                <Printer /> {t('printPdf')}
              </Link>
            </Button>
          </>
        }
      />

      <Tabs
        value={tab}
        onValueChange={(v) => setQuery({ tab: v === 'income' ? 'income' : undefined })}
      >
        <TabsList>
          <TabsTrigger value="occupancy">{t('tabs.occupancy')}</TabsTrigger>
          <TabsTrigger value="income">{t('tabs.income')}</TabsTrigger>
        </TabsList>
        <TabsContent value="occupancy">
          {tab === 'occupancy' && <OccupancyTab hostelId={hostelId} />}
        </TabsContent>
        <TabsContent value="income">
          {tab === 'income' && (
            <>
              <form onSubmit={applyRange}>
                <FilterBar>
                  <Field label={t('income.from')} hint={t('income.rangeHint')}>
                    <Input
                      type="month"
                      value={from}
                      onChange={(e) => setFrom(e.target.value)}
                      numeric
                    />
                  </Field>
                  <Field label={t('income.to')}>
                    <Input
                      type="month"
                      value={to}
                      onChange={(e) => setTo(e.target.value)}
                      numeric
                    />
                  </Field>
                  <Button type="submit" className="self-end">
                    {t('income.apply')}
                  </Button>
                </FilterBar>
              </form>
              <IncomeTab hostelId={hostelId} range={range} />
            </>
          )}
        </TabsContent>
      </Tabs>
    </>
  );
}
