'use client';

import { useParams } from 'next/navigation';

import { PermissionGate } from '@/components/features/residents/permission-gate';
import { ConvertRequest } from '@/components/features/seat-requests/convert-request';

export default function AddResidentFromRequestPage() {
  const { requestId } = useParams<{ requestId: string }>();
  return (
    <PermissionGate permission="SEAT_REQUESTS_WRITE">
      <PermissionGate permission="RESIDENTS_WRITE">
        <ConvertRequest requestId={requestId} />
      </PermissionGate>
    </PermissionGate>
  );
}
