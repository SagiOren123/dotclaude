# A worked plan, at the expected level of specificity

The point of this example is the *grain*: exact file paths, a stated reason per step, explicit dependencies, and a risk level that names what could actually go wrong rather than labelling everything "medium."

```markdown
# Implementation Plan: Stripe Subscription Billing

## Overview
Add subscription billing with free/pro/enterprise tiers. Users upgrade via
Stripe Checkout, and webhook events keep subscription status in sync.

## Architecture Changes
- New table: `subscriptions` (user_id, stripe_customer_id, stripe_subscription_id, status, tier)
- New route: `app/api/checkout/route.ts` — creates a Stripe Checkout session
- New route: `app/api/webhooks/stripe/route.ts` — handles Stripe events
- New middleware: gate features by subscription tier

## Implementation Steps

### Phase 1: Database & webhook (2 files)
1. **Create subscription migration** (File: migrations/004_subscriptions.sql)
   - Action: CREATE TABLE subscriptions with RLS policies
   - Why: Store billing state server-side, never trust the client
   - Dependencies: None
   - Risk: Low

2. **Create Stripe webhook handler** (File: src/app/api/webhooks/stripe/route.ts)
   - Action: Handle checkout.session.completed, customer.subscription.updated/deleted
   - Why: Keep subscription status in sync with Stripe
   - Dependencies: Step 1
   - Risk: High — webhook signature verification is the part most likely to be gotten wrong

### Phase 2: Checkout flow (2 files)
3. **Create checkout API route** (File: src/app/api/checkout/route.ts)
   - Action: Create Checkout session with price_id and success/cancel URLs
   - Why: Server-side session creation prevents price tampering
   - Dependencies: Step 1
   - Risk: Medium — must validate the user is authenticated

4. **Build pricing page** (File: src/components/PricingTable.tsx)
   - Action: Display tiers with feature comparison and upgrade buttons
   - Dependencies: Step 3
   - Risk: Low

## Testing Strategy
- Unit: webhook event parsing, tier-checking logic
- Integration: checkout session creation, webhook processing
- E2E: full upgrade flow in Stripe test mode

## Risks & Mitigations
- **Risk**: webhook events arrive out of order — Mitigation: use event timestamps, idempotent updates
- **Risk**: user upgrades but webhook fails — Mitigation: poll Stripe as fallback, show a "processing" state

## Success Criteria
- [ ] User can upgrade Free → Pro via Checkout
- [ ] Webhook correctly syncs subscription status
- [ ] Free users cannot access Pro features
```

## What makes it specific enough

- **Every step names a file.** "Update the API layer" is not a step; `src/app/api/checkout/route.ts` is.
- **Risk is where the work actually is.** Step 2 is High because signature verification is the thing people get wrong — not because webhooks feel scary.
- **Phases are independently mergeable.** Phase 1 lands and is useful (billing state is tracked) before Phase 2 exists.
- **The Risks section names failures the happy path hides** — out-of-order events, a webhook that never arrives.
