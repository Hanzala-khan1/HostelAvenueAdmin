'use client';

import { ResidentsList } from '@/components/features/residents/residents-list';
import { PermissionGate } from '@/components/features/residents/permission-gate';

export default function ResidentsPage() {
  return (
    <PermissionGate permission="RESIDENTS_READ">
      <ResidentsList />
    </PermissionGate>
  );
}
