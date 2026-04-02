import { randomBytes, randomInt } from 'crypto';
import { validateCreateAppointmentInput } from '../core/paymentRules';
import { resolvePaymentFlowMode, type PaymentFlowMode } from '../core/paymentFlow';

export type AppointmentSnapshot = {
  id: string;
  status: 'PendingPayment' | 'Confirmed' | 'Expired' | 'Cancelled';
  startAt: Date;
  endAt: Date;
  createdAt: Date;
  serviceName?: string | null;
  customerPhone?: string | null;
};

export type CreateAppointmentInput = {
  clientName?: string | null;
  customerPhone?: string | null;
  serviceName?: string | null;
  professionalName?: string | null;
  startAt: Date;
  durationMinutes: number;
  depositAmount: number;
  paymentExpiresAt: Date;
  mpConnected?: boolean | null;
  demoPaymentsEnabled?: boolean | null;
};

export type CreateAppointmentPlan = {
  verificationCode: string;
  managementToken: string;
  startAt: Date;
  endAt: Date;
  durationMinutes: number;
  status: 'PendingPayment';
  depositAmount: number;
  paymentExpiresAt: Date;
  clientName: string | null;
  customerPhoneNormalized: string | null;
  serviceName: string | null;
  professionalName: string | null;
  paymentMode: PaymentFlowMode;
};

export type CreateAppointmentDecision =
  | { kind: 'reused_duplicate'; duplicateId: string }
  | { kind: 'create'; plan: CreateAppointmentPlan };

export function calculateEndAt(startAt: Date, durationMinutes: number): Date {
  return new Date(startAt.getTime() + durationMinutes * 60 * 1000);
}

export function normalizeCustomerPhone(raw: string | null | undefined): string | null {
  const digits = String(raw ?? '').replace(/\D+/g, '');
  if (!digits) return null;
  if (digits.length < 8 || digits.length > 15) return null;
  return digits;
}

export function overlapsActiveAppointment(candidate: { startAt: Date; endAt: Date }, existing: AppointmentSnapshot): boolean {
  if (!['PendingPayment', 'Confirmed'].includes(existing.status)) return false;
  return candidate.startAt.getTime() < existing.endAt.getTime() && candidate.endAt.getTime() > existing.startAt.getTime();
}

export function isRecentDuplicateAppointment(params: {
  startAt: Date;
  customerPhone?: string | null;
  serviceName?: string | null;
  createdAfter: Date;
  existing: AppointmentSnapshot;
}): boolean {
  const expectedPhone = normalizeCustomerPhone(params.customerPhone);
  const existingPhone = normalizeCustomerPhone(params.existing.customerPhone);
  const expectedService = String(params.serviceName ?? '').trim().toLowerCase();
  const existingService = String(params.existing.serviceName ?? '').trim().toLowerCase();

  if (!['PendingPayment', 'Confirmed'].includes(params.existing.status)) return false;
  if (!expectedPhone || !existingPhone || expectedPhone !== existingPhone) return false;
  if (!expectedService || !existingService || expectedService !== existingService) return false;
  if (params.existing.createdAt.getTime() < params.createdAfter.getTime()) return false;
  return params.existing.startAt.getTime() === params.startAt.getTime();
}

export function createAppointmentDecision(params: {
  input: CreateAppointmentInput;
  existingAppointments?: AppointmentSnapshot[];
  now?: Date;
  dedupeWindowSeconds?: number;
}): CreateAppointmentDecision {
  const now = params.now ?? new Date();
  const existingAppointments = params.existingAppointments ?? [];
  const endAt = calculateEndAt(params.input.startAt, params.input.durationMinutes);

  validateCreateAppointmentInput({
    startAt: params.input.startAt,
    endAt,
    paymentExpiresAt: params.input.paymentExpiresAt,
    durationMinutes: params.input.durationMinutes,
  });

  const dedupeWindowSeconds = Math.max(0, Math.floor(params.dedupeWindowSeconds ?? 0));
  if (dedupeWindowSeconds > 0) {
    const createdAfter = new Date(now.getTime() - dedupeWindowSeconds * 1000);
    const duplicate = existingAppointments.find((existing) => isRecentDuplicateAppointment({
      startAt: params.input.startAt,
      customerPhone: params.input.customerPhone,
      serviceName: params.input.serviceName,
      createdAfter,
      existing,
    }));
    if (duplicate) {
      return { kind: 'reused_duplicate', duplicateId: duplicate.id };
    }
  }

  const overlap = existingAppointments.find((existing) => overlapsActiveAppointment({ startAt: params.input.startAt, endAt }, existing));
  if (overlap) throw new Error('APPOINTMENT_TIME_OVERLAP');

  const paymentMode = params.input.depositAmount > 0
    ? resolvePaymentFlowMode({
        mpConnected: params.input.mpConnected === true,
        demoPaymentsEnabled: params.input.demoPaymentsEnabled === true,
      })
    : 'none';

  return {
    kind: 'create',
    plan: {
      verificationCode: randomCode(10),
      managementToken: randomManagementToken(),
      startAt: params.input.startAt,
      endAt,
      durationMinutes: params.input.durationMinutes,
      status: 'PendingPayment',
      depositAmount: params.input.depositAmount,
      paymentExpiresAt: params.input.paymentExpiresAt,
      clientName: cleanOptional(params.input.clientName),
      customerPhoneNormalized: normalizeCustomerPhone(params.input.customerPhone),
      serviceName: cleanOptional(params.input.serviceName),
      professionalName: cleanOptional(params.input.professionalName),
      paymentMode,
    },
  };
}

function cleanOptional(value: string | null | undefined): string | null {
  const clean = String(value ?? '').trim();
  return clean || null;
}

function randomCode(len: number): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < len; i++) out += alphabet[randomInt(alphabet.length)];
  return out;
}

function randomManagementToken(): string {
  return randomBytes(24).toString('hex');
}
