# Architecture Overview

## Core Idea

A booking is only confirmed after a valid payment.

---

## Booking States

- PendingPayment
- Confirmed
- Expired
- Cancelled

---

## Flow

1. Create booking
2. Validate input
3. Check overlap and duplicates
4. Generate payment link
5. Wait for payment webhook
6. Validate payment
7. Transition state

---

## Payment Decision

Handled in `paymentRules.ts`.

Rules include:
- ignore payments for expired bookings
- reject mismatched amount or currency
- detect late payments
- confirm only valid payments

---

## Overlap Protection

Prevents two bookings in the same time slot.

---

## Duplicate Protection

Avoids repeated booking creation within a time window.

---

## Webhook Verification

Payment provider sends a webhook.

The system:
- verifies signature (HMAC)
- ensures authenticity
- processes the payment safely

---

## Edge Cases Covered

- late payment after expiration
- payment on cancelled booking
- incorrect payment amount
- incorrect currency
- duplicate booking requests

---

## Design Principles

- explicit states
- backend validation first
- no trust in client
- deterministic decisions


---

## Module Layout

- `src/core/` → payment rules and payment flow decisions
- `src/booking/` → booking creation, status, and recovery logic
- `src/webhooks/` → Mercado Pago webhook verification
- `src/integrations/` → external payment provider payload building
