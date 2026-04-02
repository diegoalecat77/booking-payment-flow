import test from 'node:test';
import assert from 'node:assert/strict';
import { createAppointmentDecision, normalizeCustomerPhone, overlapsActiveAppointment, type AppointmentSnapshot } from '../src/booking/createBooking';

test('normalizeCustomerPhone keeps only digits and validates length', () => {
  assert.equal(normalizeCustomerPhone('+54 11 5555-4444'), '541155554444');
  assert.equal(normalizeCustomerPhone('123'), null);
});

test('overlapsActiveAppointment checks active slot overlap only', () => {
  const existing: AppointmentSnapshot = {
    id: 'a1',
    status: 'PendingPayment',
    startAt: new Date('2026-04-10T10:00:00.000Z'),
    endAt: new Date('2026-04-10T10:30:00.000Z'),
    createdAt: new Date('2026-04-10T09:00:00.000Z'),
  };
  assert.equal(overlapsActiveAppointment({ startAt: new Date('2026-04-10T10:15:00.000Z'), endAt: new Date('2026-04-10T10:45:00.000Z') }, existing), true);
});

test('createAppointmentDecision reuses recent duplicate appointment', () => {
  const now = new Date('2026-04-01T10:00:00.000Z');
  const duplicate: AppointmentSnapshot = {
    id: 'dup_1',
    status: 'PendingPayment',
    startAt: new Date('2026-04-02T14:00:00.000Z'),
    endAt: new Date('2026-04-02T14:30:00.000Z'),
    createdAt: new Date('2026-04-01T09:59:30.000Z'),
    serviceName: 'Haircut',
    customerPhone: '+54 11 5555-4444',
  };

  const decision = createAppointmentDecision({
    now,
    dedupeWindowSeconds: 120,
    existingAppointments: [duplicate],
    input: {
      clientName: 'Diego',
      customerPhone: '541155554444',
      serviceName: 'Haircut',
      professionalName: 'Ana',
      startAt: new Date('2026-04-02T14:00:00.000Z'),
      durationMinutes: 30,
      depositAmount: 1500,
      paymentExpiresAt: new Date('2026-04-02T13:00:00.000Z'),
      demoPaymentsEnabled: true,
    },
  });

  assert.deepEqual(decision, { kind: 'reused_duplicate', duplicateId: 'dup_1' });
});

test('createAppointmentDecision rejects overlapping active appointments', () => {
  const existing: AppointmentSnapshot = {
    id: 'busy_1',
    status: 'Confirmed',
    startAt: new Date('2026-04-02T14:00:00.000Z'),
    endAt: new Date('2026-04-02T14:30:00.000Z'),
    createdAt: new Date('2026-04-01T08:00:00.000Z'),
  };

  assert.throws(() => createAppointmentDecision({
    existingAppointments: [existing],
    input: {
      startAt: new Date('2026-04-02T14:10:00.000Z'),
      durationMinutes: 30,
      depositAmount: 1500,
      paymentExpiresAt: new Date('2026-04-02T13:00:00.000Z'),
      demoPaymentsEnabled: true,
    },
  }), /APPOINTMENT_TIME_OVERLAP/);
});

test('createAppointmentDecision selects demo payment mode when demo is enabled', () => {
  const decision = createAppointmentDecision({
    input: {
      clientName: 'Diego',
      customerPhone: '+54 11 5555-4444',
      serviceName: 'Haircut',
      professionalName: 'Ana',
      startAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      durationMinutes: 30,
      depositAmount: 1500,
      paymentExpiresAt: new Date(Date.now() + 23 * 60 * 60 * 1000),
      demoPaymentsEnabled: true,
    },
  });

  assert.equal(decision.kind, 'create');
  if (decision.kind === 'create') {
    assert.equal(decision.plan.paymentMode, 'demo');
    assert.equal(decision.plan.customerPhoneNormalized, '541155554444');
  }
});
