# Booking Payment Flow

A backend-focused extract of a real-world SaaS system designed to reduce no-shows using upfront payments.

---

## Problem

In many booking-based businesses, customers don't show up.

This project models a solution:
require a payment before confirming the booking.

---

## Flow

create booking → validate → generate payment → receive webhook → confirm

---

## What this project demonstrates

- backend validation before confirmation
- explicit booking states (pending / confirmed / expired / cancelled)
- overlap protection (no double bookings)
- duplicate request prevention (dedupe window)
- payment flow selection (`mercadopago`, `demo`, `none`)
- webhook signature verification (security)
- edge case handling:
  - late payments
  - expired bookings
  - invalid amounts / currency

---

## Key backend decisions

- booking is never confirmed before payment validation
- state transitions are explicit and controlled
- payment is verified using webhook signatures
- business rules are centralized (`paymentRules.ts`)

---

## Structure

```
src/
  core/          → payment rules and flow decisions
  booking/       → booking creation, status, and recovery logic
  webhooks/      → payment verification
  integrations/  → external payment provider
```

---

## Why this matters

This is not a CRUD app.

It focuses on:
- consistency
- real-world failure cases
- safe state transitions

---

## Tests

The project includes tests for:
- payment decision rules
- webhook signature verification
- booking creation logic

---

## Notes

This is a curated extract of a larger system, focused on backend logic and decision-making.
