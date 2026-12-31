## First-time merchant (`RISK_FIRST_TIME_MERCHANT`)

This flag is informational. A first payment to a new merchant is allowed when nothing else is wrong, so it needs **no** extra operator consent.

`SESSION_GATE_SKIPPED_NO_SESSION` on human-direct is **expected** (session gate skipped, status pass). It is not the deny reason. Do not create a session to "fix" it.

### When the flag appears in a denial

The flag never denies a payment on its own. When `evaluate_spend_policy`, prepare or the merchant returns a denial that lists it, another reason code is the cause (for example `RISK_ELEVATED_VELOCITY`).

1. STOP, even on a payRequest. A pay request is not consent to retry past a refusal.
2. Show the operator **all** the reason codes. Do not ask them to "accept" the merchant: that does not resolve the refusal.
3. Do **not** sign a denied decision, and do not replay the same payment header.
4. **Never** retry a compliance denial: tell the operator to contact SohoPay support. It is one when the message says it was blocked for compliance reasons, or a reason code is `PREQUAL_SANCTIONS_*`, `PREQUAL_AML_*`, `PREQUAL_WALLET_SCREENING_FAILED`, `PREQUAL_DENYLIST_BLOCKED` or `PREQUAL_GEO_BLOCKED`.
5. For any other cause, retry only if the operator resolves it and asks. Which key to use depends on what returned the denial:

| Denied by | How to retry |
|-----------|--------------|
| `prepare_x402_payment` (403) | Same order, **same** idempotency key. The 403 is not cached |
| `evaluate_spend_policy` | **New** idempotency key. The decision is cached for 300s, so the old key returns the old DENY |
| The merchant, after you sent a payment header | Request the merchant URL again **without** a payment header, then pay the challenge it returns with a **new** idempotency key. Preparing the denied order again can rebuild the same header: if the new header matches the denied one, do not send it; tell the operator |
