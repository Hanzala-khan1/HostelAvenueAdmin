'use client';

import { use } from 'react';

import { HostelReview } from '@/components/features/admin/hostel-review';

/** FR-76: review a hostel — approve / reject / remove / restore, support mode (FR-51). */
export default function AdminHostelPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <HostelReview id={id} />;
}
