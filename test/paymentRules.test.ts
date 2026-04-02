import test from 'node:test';
import assert from 'node:assert/strict';
import { decideAppointmentPayment, shouldExpirePendingAppointment, validateCreateAppointmentInput } from '../src/core/paymentRules';

test('validateCreateAppointmentInput rejects expired payment window', () => {
  assert.throws(() => validateCreateAppointmentInput({
    startAt: new Date(Date.now() + 60_000),
    endAt: new Date(Date.now() + 120_000),
    paymentExpiresAt: new Date(Date.now() - 1_000),
    durationMinutes: 15,
  }));
});

test('validateCreateAppointmentInput rejects expiry after appointment start', () => {
  assert.throws(() => validateCreateAppointmentInput({
    startAt: new Date(Date.now() + 60_000),
    endAt: new Date(Date.now() + 120_000),
    paymentExpiresAt: new Date(Date.now() + 120_000),
    durationMinutes: 15,
  }));
});

test('shouldExpirePendingAppointment only expires pending due appointments', () => {
  assert.equal(shouldExpirePendingAppointment({ status: 'PendingPayment', paymentExpiresAt: new Date(Date.now() - 1_000), now: new Date() }), true);
  assert.equal(shouldExpirePendingAppointment({ status: 'Confirmed', paymentExpiresAt: new Date(Date.now() - 1_000), now: new Date() }), false);
});

test('decideAppointmentPayment confirms only approved, matching and payable', () => {
  const decision = decideAppointmentPayment({ appointmentStatus: 'PendingPayment', approved: true, paymentExpired: false, currency: 'ARS', amountCents: 1500, expectedAmountCents: 1500 });
  assert.deepEqual(decision, { outcome: 'confirm' });
});

test('decideAppointmentPayment catches mismatch and non-payable states', () => {
  assert.deepEqual(decideAppointmentPayment({ appointmentStatus: 'Cancelled', approved: true, paymentExpired: false, currency: 'ARS', amountCents: 1500, expectedAmountCents: 1500 }), { outcome: 'ignore_non_payable', flag: 'payment_on_cancelled' });
  assert.deepEqual(decideAppointmentPayment({ appointmentStatus: 'PendingPayment', approved: true, paymentExpired: false, currency: 'USD', amountCents: 1500, expectedAmountCents: 1500 }), { outcome: 'currency_mismatch' });
  assert.deepEqual(decideAppointmentPayment({ appointmentStatus: 'PendingPayment', approved: true, paymentExpired: true, currency: 'ARS', amountCents: 1500, expectedAmountCents: 1500 }), { outcome: 'late_after_expiry' });
});
