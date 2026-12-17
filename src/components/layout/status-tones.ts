import type { BadgeTone } from '@/components/ui/badge';
import type { HostelStatus, SubscriptionStatus } from '@/lib/api/types';

// Display mapping only (colour per API status value).

export function hostelStatusTone(status: HostelStatus): BadgeTone {
  return (
    { DRAFT: 'neutral', PENDING_APPROVAL: 'warning', ACTIVE: 'success', REMOVED: 'danger' } as const
  )[status];
}

export function subscriptionStatusTone(status: SubscriptionStatus): BadgeTone {
  return (
    {
      TRIAL: 'primary',
      ACTIVE: 'success',
      PAST_DUE: 'warning',
      READ_ONLY: 'danger',
      CANCELLED: 'neutral',
    } as const
  )[status];
}
