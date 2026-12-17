'use client';

import { PermissionGate } from '@/components/features/residents/permission-gate';
import { SeatRequestsInbox } from '@/components/features/seat-requests/seat-requests-inbox';

export default function SeatRequestsPage() {
  return (
    <PermissionGate permission="SEAT_REQUESTS_READ">
      <SeatRequestsInbox />
    </PermissionGate>
  );
}
