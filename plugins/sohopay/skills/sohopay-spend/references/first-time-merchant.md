## First-time merchant (`RISK_FIRST_TIME_MERCHANT`)

This flag is informational. A first payment to a new merchant is allowed when nothing else is wrong, so it needs **no** extra operator consent.

`SESSION_GATE_SKIPPED_NO_SESSION` on human-direct is **expected** (session gate skipped, status pass). It is not the deny reason. Do not create a session to "fix" it.

### When the flag appears in a denial

The flag never denies a payment on its own. When `evaluate_spend_policy`, prepare or the merchant returns a denial that lists it, another reason code is the cause (for example `RISK_ELEVATED_VELOCITY`).

1. STOP, even on a payRequest. A pay request is not consent to retry past a refusal.
2. Show the operator **all** the reason codes. Do not ask them to "accept" the merchant: that does not resolve the refusal.
3. Do **not** sign a denied decision, and do not replay the same payment header.
4. **Never** retry a compliance denial: tell the operator to contact SohoPay support. For any other cause, retry only if the operator resolves it and asks. For a prepare-route 403, reuse the **same** order and the **same** idempotency key.
