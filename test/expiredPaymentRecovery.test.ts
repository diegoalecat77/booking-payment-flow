import test from 'node:test';
import assert from 'node:assert/strict';
import { getExpiredAppointmentRecoveryState, getPendingPaymentIssueReason } from '../src/booking/expiredPaymentRecovery';

test('recovery allows regeneration when expired slot is still valid', () => {
  const now = new Date('2026-04-01T10:00:00.000Z');
  const result = getExpiredAppointmentRecoveryState({
    status: 'Expired',
    startAt: new Date('2026-04-01T14:00:00.000Z'),
    endAt: new Date('2026-04-01T14:30:00.000Z'),
    paymentExpiresAt: new Date('2026-04-01T09:00:00.000Z'),
    depositAmount: 1500,
    slotStillAvailable: true,
    now,
  });

  assert.equal(result.canRegeneratePayment, true);
  assert.equal(result.reason, null);
});

test('recovery blocks payment when slot is no longer available', () => {
  const now = new Date('2026-04-01T10:00:00.000Z');
  const result = getExpiredAppointmentRecoveryState({
    status: 'Expired',
    startAt: new Date('2026-04-01T14:00:00.000Z'),
    endAt: new Date('2026-04-01T14:30:00.000Z'),
    paymentExpiresAt: new Date('2026-04-01T09:00:00.000Z'),
    depositAmount: 1500,
    slotStillAvailable: false,
    now,
  });

  assert.equal(result.canRegeneratePayment, false);
  assert.equal(result.reason, 'slot_unavailable');
});

test('getPendingPaymentIssueReason finds missing payment readiness', () => {
  assert.equal(getPendingPaymentIssueReason({
    status: 'PendingPayment',
    paymentExpiresAt: new Date(Date.now() + 60_000),
    depositAmount: 1500,
    paymentLink: '',
    paymentMode: 'mercadopago',
    mpPreferenceId: null,
  }), 'missing_payment_link');
});
