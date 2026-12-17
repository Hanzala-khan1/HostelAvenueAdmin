'use client';

import { BillingPage } from '@/components/features/billing/billing-page';
import { PermissionGate } from '@/components/features/residents/permission-gate';

export default function Page() {
  return (
    <PermissionGate permission="BILLING_READ">
      <BillingPage />
    </PermissionGate>
  );
}
