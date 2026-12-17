'use client';

import { use } from 'react';

import { ReceiptView } from '@/components/features/billing/receipt-view';

export default function ReceiptPage({
  params,
}: {
  params: Promise<{ hostelId: string; paymentId: string }>;
}) {
  const { hostelId, paymentId } = use(params);
  return <ReceiptView hostelId={hostelId} paymentId={paymentId} />;
}
