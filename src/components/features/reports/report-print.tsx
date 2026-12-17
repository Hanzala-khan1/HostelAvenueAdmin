'use client';

import { ArrowLeft, Printer } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';

import { ErrorState } from '@/components/layout/states';
import { Button } from '@/components/ui/button';
import { PageSkeleton } from '@/components/ui/skeleton';
import { useIncomeReport, useOccupancyReport, type IncomeRange } from '@/hooks/use-reports';
import { Link } from '@/i18n/navigation';
import { ApiError } from '@/lib/api/errors';
import { formatDateTime } from '@/lib/format';

import { IncomeView, formatMonth } from './income-view';
import { OccupancyView } from './occupancy-view';

function Header({
  title,
  hostel,
  sub,
  at,
}: {
  title: string;
  hostel: string;
  sub?: string;
  at: string;
}) {
  const t = useTranslations('reports');
  const tc = useTranslations('common');
  const locale = useLocale();
  return (
    <header className="mb-6 flex items-start justify-between gap-4 border-b border-border pb-4">
      <div>
        <p className="text-xs font-semibold tracking-wide text-primary-text">{tc('appName')}</p>
        <h1 className="mt-1 text-xl font-semibold">{title}</h1>
        <p className="text-sm text-muted">
          {hostel}
          {sub ? ` · ${sub}` : ''}
        </p>
      </div>
      <p className="text-2xs text-muted">
        {t('generatedAt', { date: formatDateTime(at, locale) })}
      </p>
    </header>
  );
}

function Toolbar({ hostelId }: { hostelId: string }) {
  const t = useTranslations('reports');
  return (
    <div className="no-print mb-6 flex flex-wrap justify-between gap-2">
      <Button variant="ghost" asChild>
        <Link href={`/hostels/${hostelId}/reports`}>
          <ArrowLeft className="rtl:rotate-180" /> {t('print.back')}
        </Link>
      </Button>
      <Button onClick={() => window.print()}>
        <Printer /> {t('print.print')}
      </Button>
    </div>
  );
}

/** FR-55 PDF: print layout of the same JSON report → browser "Save as PDF". */
export function ReportPrint({ hostelId, report }: { hostelId: string; report: string }) {
  const t = useTranslations('reports');
  const locale = useLocale();
  const params = useSearchParams();
  const range: IncomeRange = {
    from: params.get('from') ?? undefined,
    to: params.get('to') ?? undefined,
  };
  const isIncome = report === 'income';
  const known = report === 'income' || report === 'occupancy';
  const occupancy = useOccupancyReport(hostelId, known && !isIncome);
  const income = useIncomeReport(hostelId, range, isIncome);
  const q = isIncome ? income : occupancy;

  if (!known) {
    return (
      <ErrorState
        error={new ApiError({ status: 404, code: 'NOT_FOUND', message: 'Unknown report' })}
        homeHref={`/hostels/${hostelId}/reports`}
      />
    );
  }
  if (q.isPending) return <PageSkeleton />;
  if (q.isError)
    return (
      <ErrorState
        error={q.error}
        onRetry={() => void q.refetch()}
        homeHref={`/hostels/${hostelId}/reports`}
      />
    );

  return (
    <>
      <Toolbar hostelId={hostelId} />
      {isIncome && income.data ? (
        <>
          <Header
            title={t('income.title')}
            hostel={income.data.hostel.name}
            sub={`${formatMonth(income.data.from, locale)} – ${formatMonth(income.data.to, locale)}`}
            at={income.data.generatedAt}
          />
          <IncomeView report={income.data} print />
        </>
      ) : occupancy.data ? (
        <>
          <Header
            title={t('occupancy.title')}
            hostel={occupancy.data.hostel.name}
            at={occupancy.data.generatedAt}
          />
          <OccupancyView report={occupancy.data} print />
        </>
      ) : null}
    </>
  );
}
