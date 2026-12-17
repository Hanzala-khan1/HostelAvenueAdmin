import { Suspense } from 'react';

import { KpiDashboard } from '@/components/features/admin/kpi-dashboard';

/** FR-97 Super Admin KPI dashboard. */
export default function AdminHomePage() {
  return (
    <Suspense>
      <KpiDashboard />
    </Suspense>
  );
}
