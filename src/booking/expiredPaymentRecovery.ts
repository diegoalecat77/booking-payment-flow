import type { AppointmentStatusValue } from '../core/paymentRules';

export function getExpiredAppointmentRecoveryState(params: {
  status: AppointmentStatusValue;
  startAt: Date;
  endAt: Date;
  paymentExpiresAt: Date;
  depositAmount: number;
  slotStillAvailable: boolean;
  now?: Date;
}): {
  canRegeneratePayment: boolean;
  reason: 'not_expired' | 'already_started' | 'slot_unavailable' | 'no_deposit_required' | null;
} {
  const now = params.now ?? new Date();

  if (params.status !== 'Expired') return { canRegeneratePayment: false, reason: 'not_expired' };
  if (params.depositAmount <= 0) return { canRegeneratePayment: false, reason: 'no_deposit_required' };
  if (params.startAt.getTime() <= now.getTime()) return { canRegeneratePayment: false, reason: 'already_started' };
  if (!params.slotStillAvailable) return { canRegeneratePayment: false, reason: 'slot_unavailable' };

  return { canRegeneratePayment: true, reason: null };
}

export function getPendingPaymentIssueReason(params: {
  status: AppointmentStatusValue;
  paymentExpiresAt: Date;
  depositAmount: number;
  paymentLink?: string | null;
  paymentMode?: string | null;
  mpPreferenceId?: string | null;
  now?: Date;
}): 'not_pending' | 'expired' | 'missing_payment_link' | 'missing_preference' | null {
  const now = params.now ?? new Date();

  if (params.status !== 'PendingPayment') return 'not_pending';
  if (params.paymentExpiresAt.getTime() <= now.getTime()) return 'expired';
  if (params.depositAmount <= 0) return null;

  const paymentLink = String(params.paymentLink ?? '').trim();
  if (!paymentLink) return 'missing_payment_link';

  if (String(params.paymentMode ?? '').trim().toLowerCase() === 'mercadopago' && !params.mpPreferenceId) {
    return 'missing_preference';
  }

  return null;
}
