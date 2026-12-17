'use client';

import { Suspense, use } from 'react';

import { ReportPrint } from '@/components/features/reports/report-print';
import { PageSkeleton } from '@/components/ui/skeleton';

export default function Page({
  params,
}: {
  params: Promise<{ hostelId: string; report: string }>;
}) {
  const { hostelId, report } = use(params);
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ReportPrint hostelId={hostelId} report={report} />
    </Suspense>
  );
}
