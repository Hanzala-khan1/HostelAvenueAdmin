'use client';

import { use } from 'react';

import { PermissionGate } from '@/components/features/residents/permission-gate';
import { ResidentDetail } from '@/components/features/residents/resident-detail';

export default function ResidentPage({ params }: { params: Promise<{ stayId: string }> }) {
  const { stayId } = use(params);
  return (
    <PermissionGate permission="RESIDENTS_READ">
      <ResidentDetail stayId={stayId} />
    </PermissionGate>
  );
}
