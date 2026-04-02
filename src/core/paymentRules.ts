import { isDurationStepAligned, MAX_DURATION_MINUTES, MIN_DURATION_MINUTES } from './duration';

export type AppointmentStatusValue = 'PendingPayment' | 'Confirmed' | 'Expired' | 'Cancelled';

export type PaymentDecision =
  | { outcome: 'ignore_non_payable'; flag: 'late_payment_received' | 'payment_on_cancelled' | null }
  | { outcome: 'already_confirmed' }
  | { outcome: 'pending' }
  | { outcome: 'late_after_expiry' }
  | { outcome: 'currency_mismatch' }
  | { outcome: 'amount_mismatch' }
  | { outcome: 'confirm' };

export function validateCreateAppointmentInput(input: {
  startAt: Date;
  endAt: Date;
  paymentExpiresAt: Date;
  durationMinutes: number;
}): void {
  if (!Number.isInteger(input.durationMinutes) || input.durationMinutes < MIN_DURATION_MINUTES) throw new Error('VALIDATION_DURATION_TOO_SHORT');
  if (input.durationMinutes > MAX_DURATION_MINUTES) throw new Error('VALIDATION_DURATION_TOO_LONG');
  if (!isDurationStepAligned(input.durationMinutes)) throw new Error('VALIDATION_DURATION_STEP');
  if (input.endAt.getTime() <= input.startAt.getTime()) throw new Error('VALIDATION_END_BEFORE_START');
  if (input.paymentExpiresAt.getTime() <= Date.now()) throw new Error('VALIDATION_PAYMENT_EXPIRES_NOT_FUTURE');
  if (input.paymentExpiresAt.getTime() >= input.startAt.getTime()) throw new Error('VALIDATION_PAYMENT_EXPIRES_AFTER_START');
}

export function shouldExpirePendingAppointment(input: { status: AppointmentStatusValue; paymentExpiresAt: Date; now?: Date }): boolean {
  const now = input.now ?? new Date();
  return input.status === 'PendingPayment' && input.paymentExpiresAt.getTime() <= now.getTime();
}

export function decideAppointmentPayment(params: {
  appointmentStatus: AppointmentStatusValue;
  approved: boolean;
  paymentExpired: boolean;
  currency: string;
  expectedCurrency?: string;
  amountCents: number;
  expectedAmountCents: number;
}): PaymentDecision {
  if (params.appointmentStatus === 'Expired') return { outcome: 'ignore_non_payable', flag: params.approved ? 'late_payment_received' : null };
  if (params.appointmentStatus === 'Cancelled') return { outcome: 'ignore_non_payable', flag: params.approved ? 'payment_on_cancelled' : null };
  if (params.appointmentStatus === 'Confirmed') return { outcome: 'already_confirmed' };
  if (!params.approved) return { outcome: 'pending' };
  if (params.paymentExpired) return { outcome: 'late_after_expiry' };
  const expectedCurrency = params.expectedCurrency ?? 'ARS';
  if (params.currency && params.currency !== expectedCurrency) return { outcome: 'currency_mismatch' };
  if (params.amountCents !== params.expectedAmountCents) return { outcome: 'amount_mismatch' };
  return { outcome: 'confirm' };
}
