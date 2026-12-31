<!-- SKILLS_BASE: set to the base URL serving these docs.
     Dev:  https://raw.githubusercontent.com/sohopay/skills/main
     Prod: https://agents.sohopay.ai/skills/v1
     SKILLS_HOST (CDN origin): https://agents.sohopay.ai
     Fetch order: local sticky → {SKILLS_BASE} → GitHub raw last-resort.
     Publish rewrites SKILLS_BASE to Prod and {SKILLS_HOST} to the origin. -->
<!-- Generated from plugins/sohopay/skills — do not hand-edit this file. Run npm run generate:hosted -->
SKILLS_BASE = https://raw.githubusercontent.com/sohopay/skills/main

# Skill: SohoPay Authorize Agent (Borrower Grant)

**Substitute SKILLS_BASE into every fetch URL below** — replace `{SKILLS_BASE}` with the value on the line above before running any `curl`.

Execute this grant in the same turn (hub flow: the borrower's approval is the one wait, see below). Do not plan. Do not fall back to `sign_transaction`. Do not ask a chat question before the grant call.

**Before:** MCP connected; workload key registered; borrower token includes `credit:facility:accept` (not before approval: an agent on the `get_context` status form has no borrower token and needs none, see "Before approval" below). Wallet proof is **not** required for a within-threshold grant. **Primary trigger:** onboarding, immediately after `register_agent_workload_key` (`{SKILLS_BASE}/borrower-onboard.md`). `prepare_x402_payment` → `AGENT_AUTHORIZATION_REQUIRED` is recovery only (onboard was skipped).

**Global failure rule:** If any fetch fails (non-2xx status, HTML content, or empty body), STOP. Do not improvise. Report the exact failed URL to the operator.

**What the borrower reads.** Call this their spending permission for this assistant, with its limits in dollars ("up to $1.00 per payment, $5.00 per day, for 7 days"), approved or waiting for their approval. Do not write grant, DRAFT, ACTIVE, challenge or an id in chat. Wording: the "Talking to the person" reference in `{SKILLS_BASE}/setup.md`.

**Two response shapes.** The shape of the `authorize_agent` response decides the flow, and `status: "DRAFT"` alone selects the hub flow. No `status` (onboarding hub off) → the challenge flow below. `status: "DRAFT"` (onboarding hub on) → the hub flow under it. Never mix them: a DRAFT has no `consent_url` and no `challenge_id`.

Challenge flow, consent link: open the `consent_url` returned by the challenge **verbatim** (`…/agent/authorize#<challenge_id>`) — never rebuild it from `typed_data`. Details: [references/consent-page.md](#hosted-reference-consent-page). Staging `https://staging.hub.sohopay.ai/agent/authorize`. Production `https://hub.sohopay.ai/agent/authorize`.

Onboarding defaults (no pending merchant): `max_per_payment=1000000` (1 USDC), `daily_limit=5000000` (5 USDC), `valid_until` ~7 days, omit `allowed_merchant_ids`. These are inside the passkey-only browser thresholds. On pay-time recovery, cover the pending payment; terms above the browser thresholds require an EOA signature in addition to passkey step-up.

**A2A transfers:** when the operator needs `{SKILLS_BASE}/a2a-transfer.md`, pass `allow_a2a_transfers: true` on the challenge so the grant binds `a2a_enabled`. Merchant purchases and A2A transfers share the same agent budget (`max_per_payment` / `daily_limit` / lifetime) — there is no separate A2A counter.

Need `credit:facility:accept` on the borrower token. If it is missing, call `request_borrower_token` with that scope before the challenge. Do **not** ask before that token call.

**Terms of an ACTIVE grant cannot be changed on the setup page yet (setup page on).** Before you call `authorize_agent`, if you already know the step is `DONE` (an earlier `get_context`) and the borrower asks for different terms or limits, do not call it: the hub would return a `DRAFT` with nothing for them to approve. Say the current limits stay in force, give no link, and end the turn. Remove this rule once borrowers can change an ACTIVE grant's limits on the setup page.

**Before approval (status form).** When `get_context` returns the status form (`borrower_id`, `operational_agent_id`, `step`, `hub.open_url`, `reauthorize`, `next_actions`), there is no borrower token and none is needed: do **not** call `request_borrower_token` (it is refused) and call `authorize_agent` straight after `register_agent_workload_key` succeeds. Pass `operational_agent_id` and `borrower_id` exactly as the status form gives them. A null or absent `operational_agent_id` means there is nothing to propose for yet: call `get_context` again after the key is registered, and if it is still null stop and report it. Never guess it. The response is the hub flow's `status: "DRAFT"`.

```text
1. authorize_agent (operational_agent_id, terms, fresh idempotency_key)
2. (challenge flow) Open the response's consent_url now, verbatim. Page POSTs complete and auto-returns to the harness — do not wait for a JSON paste
3. (challenge flow) get_agent_authorization every 5s for up to 2 minutes (24 attempts). Do not remint the challenge. Do not end the turn after only opening the page
4. Stop on ACTIVE, EXPIRED, or 120s. Timeout still PENDING → tell the operator to finish consent; do not invent a passkey assertion or signature
5. Onboarding: no prepare. Pay-time recovery: after ACTIVE, prepare_x402_payment SAME order / SAME payment idempotency_key
6. VOUCHER_ISSUED → continue sohopay-x402. Do not re-GET the merchant
```

**Hub flow (`status: "DRAFT"`).** The response is `{ status: "DRAFT", draft_id, version, summary: { template_version, sentence }, message }`. There is no `consent_url` and no `challenge_id`: the response carries no link, so do not build one from it, and do **not** poll `get_agent_authorization` (it needs a `challenge_id`).

```text
1. Relay summary.sentence to the borrower
2. get_context: read the step (`hub.step`, or top-level `step` in the status form) before you describe `hub.open_url`. When it is `VERIFY_IDENTITY`, the link is the identity check, not this grant: relay it only as the identity check, per `{SKILLS_BASE}/borrower-onboard.md` "Identity verification", and never call it grant approval. At `GRANT`, relay a non-null hub.open_url with the key fingerprint (below): the borrower reviews and approves the grant in the SohoPay setup page. If it reads `DONE` right after your proposal and a grant was already ACTIVE before it, there is nothing to approve: say the current limits stay in force, give no link, and end the turn. If no grant was ACTIVE before your proposal, `DONE` means the borrower already approved it: continue as at step 4. At any other step, give a link only where `{SKILLS_BASE}/borrower-onboard.md` "Returning from the setup page" gives one for that step. To relay is to print it and open it in the browser when you can, per "Browser consent and handoff pages" in `{SKILLS_BASE}/setup.md`. Never invent a link
   hub.open_url null = no step needs the borrower's grant approval right now (for example EVALUATING or WAITING_FOR_AGENT_KEY): relay no link. A null link while the step is `VERIFY_IDENTITY`: when `get_context` includes the identity-under-review `message`, relay it verbatim and give no link; otherwise the identity check is not ready, so say so, give no link, and follow `{SKILLS_BASE}/borrower-onboard.md` "Identity verification"
3. On the portal approval page, wait first ("Portal approval page" below). Otherwise, if `get_context` lists `CLAIM_HANDLE`, claim a handle the borrower confirms first (`{SKILLS_BASE}/borrower-onboard.md` step 6), then end the turn. This is the one grant step that waits for the borrower's chat reply: they say they approved
4. After they say so in their own words, get_context once. ACTIVE = hub.step DONE. Not DONE yet: tell the borrower, check again on their next message — no tight loop
   The setup page's line "continue my SohoPay setup" is not "I approved": get_context, and if the step is still GRANT relay hub.open_url again without proposing again. Until the grant is ACTIVE get_context may return the status form, where the step is the top-level `step` and there is no hub.step. If the step read DONE right after your proposal and a grant was already ACTIVE before it, the new terms are not in force, whatever the borrower says: the current limits still apply
5. Onboarding: no prepare. Pay-time recovery: after ACTIVE, prepare_x402_payment SAME order / SAME payment idempotency_key
```

**Key fingerprint.** Whenever you relay `hub.open_url` as the grant approval, show the first 8 characters of the `jkt` you sent to `register_agent_workload_key`, exactly as written (case matters): "Key fingerprint: `<first 8 characters>`. If the approval page shows a key fingerprint, approve only if it matches this one." The approval page shows the same 8 characters, so the borrower can check that the approval is for this assistant's key. It is the one part of an id you write in chat. The `jkt` is the one the signer returned when you generated the key (`{SKILLS_BASE}/borrower-onboard.md#hosted-reference-workload-key`, step 1). Take it only from this conversation: if you have no `jkt` here, leave the line out. The line helps only when the page shows a fingerprint: if the page shows none (the setup page shows none on a first approval), that is not a mismatch and not a check passed, so do not tell the borrower the key was verified. Never make one up, and never run a signer command just to get it.

`DONE` does **not** by itself confirm new terms: an ACTIVE grant always reads `DONE`. Rely on new terms over an earlier ACTIVE grant only when the step read `GRANT` after your proposal and reads `DONE` either after the borrower says they approved or during the portal approval page wait below.

**Portal approval page: wait and continue in the same turn.** This applies when the step is `GRANT` and `hub.open_url` starts with exactly `https://borrower.sohopay.ai/agent/approve#` or `https://staging.borrower.sohopay.ai/agent/approve#`. That link stays the same across `get_context` calls, so checking does not replace it. It overrides "end the turn" and "wait for their reply" in steps 3 and 4 and everywhere another skill describes the hub-mode grant.

```text
1. Print the link with the key fingerprint and open it in the borrower's default browser (once). No local browser: print it only, and still wait
2. Say you are waiting for their approval. Do not ask them to reply
3. get_context every 5s for up to 15 minutes, until the step is DONE (top-level step in the status form, hub.step otherwise). Do not call authorize_agent again while waiting
4. DONE = ACTIVE: continue the flow you were in (claim a handle if CLAIM_HANDLE is listed, then the next step)
```

Stop waiting early in two cases only. The step is `AGENT_REMOVED`: say this assistant was removed and give no link. Or the step is `GRANT` and `hub.open_url` is null (no proposal is waiting): say the approval did not go through, and do not propose again unless they ask. A response with no step is neither case: for `reauthorize: true` or a sign-in refusal do as below, and for an error or a missing `hub` block keep checking. A closed or ignored page changes nothing in `get_context`, so only the 15 minutes ends that wait.

If `get_context` returns `reauthorize: true` or is refused for sign-in, run the MCP sign-in again per `{SKILLS_BASE}/mcp-connect.md`, then `get_context` once. If it still answers in the status form with `REGISTER_AGENT_WORKLOAD_KEY` listed, register the key as `{SKILLS_BASE}/borrower-onboard.md` step 2 says and call `get_context` again. Do not call `authorize_agent`: this is the same, already approved agent being tied to the new sign-in. Claim a handle and report the credit limit only from the full form: the status form lists no `CLAIM_HANDLE` and has no credit fields, so their absence there means nothing.

After 15 minutes, say the approval is still waiting, give the link again, and end the turn. A setup page link (`hub.sohopay.ai` or `staging.hub.sohopay.ai`) is **not** covered: keep the steps above and do not poll.

Hub-mode errors (no consent URL fallback, ever):

| Error | Action |
|-------|--------|
| `503 HUB_TERMS_UNAVAILABLE` | Nothing was saved. Tell the borrower the grant step is temporarily unavailable. Call `authorize_agent` again later with a fresh `idempotency_key` |
| `409 HUB_GRANT_DRAFT_FROZEN` | The borrower is mid-approval. Tell them, check `get_context`, do not retry in a loop. To change terms they must decline the pending draft in the setup page first |
| `409 HUB_AGENT_REMOVED` | Tell the borrower. Do not retry |
| `409 HUB_GRANT_DRAFT_CONFLICT` | Concurrent write. One retry is reasonable; do not loop. Still failing: tell the borrower and check `get_context` |
| `403 HUB_TERMS_AGENT_NOT_OWNED` | Wrong or foreign `operational_agent_id` / `borrower_id`. Re-check both from `register_borrower` / `get_context` (before approval: the status form's `operational_agent_id` and `borrower_id`). Nothing to tell the borrower |

Challenge and submit are separate writes — new idempotency_key for submit fallback only. Continue `{SKILLS_BASE}/x402-credit-pay.md` only after a pay-time recovery.

---

## Hosted references (load only when the skill says to)

Native Agent Skills read these from `references/` on demand. This hosted export inlines them so `curl -fsSL` bootstrap still works.

<a id="hosted-reference-consent-page"></a>

### Hosted reference: consent-page.md

## Consent page (preferred borrower UX)

This page applies to the challenge flow only (the `authorize_agent` response has no `status`). When the response is `status: "DRAFT"` (onboarding hub on) there is no `consent_url` and no `challenge_id`: use the hub flow in `{SKILLS_BASE}/authorize-agent.md` and skip this page.

General browser rules (models, `#` fragments, polling, Hermes close-tab): see the "Browser consent and handoff pages" reference in `{SKILLS_BASE}/setup.md`.

Do **not** paste raw EIP-712 typed data into chat as the primary path. Open the SohoPay consent page so the borrower can review limits and complete passkey step-up. A wallet is optional for within-threshold grants; larger grants also require an EOA signature.

| Environment | Consent base (live) |
|-------------|---------------------|
| Staging | `https://staging.hub.sohopay.ai/agent/authorize` |
| Production | `https://hub.sohopay.ai/agent/authorize` |

The path may start with `/legacy` (`/legacy/agent/authorize`) when the setup page is off for the borrower. That link is valid too: open what the backend returned.

**Use `consent_url` from the challenge response — do not build the link yourself.**

The `authorize_agent` challenge response includes `consent_url`:

```text
https://staging.hub.sohopay.ai/agent/authorize#<challenge_id>
```

Open it **verbatim**. The fragment is only the challenge UUID; the page loads the typed data from SohoPay (`GET /api/v1/auth/agent-authorizations/<challenge_id>`), so the link is short (~80 chars) and safe for any browser tool or URL cap. Never re-encode `typed_data` into the URL — a hand-typed or truncated payload would make the borrower sign something the backend rejects (`AGENT_AUTHORIZATION_SIGNATURE_INVALID`).

If your browser tool cannot open URLs, print `consent_url` for the operator to open on their phone or desktop browser. Do not set `window.location.hash` from a console; do not retype the typed data.

**Page contract:**

- `#<challenge_id>` (preferred) — page fetches the pending challenge. Unknown id → **Invalid link**; expired or already completed → **Expired**.
- Legacy `#{base64url(JSON{ challenge_id, typed_data, expires_at? })}` is still accepted for older agents but is not the path to use.
- `typed_data.primaryType` is `AgentAuthorizationGrant`.
- Empty / missing hash → **Invalid authorization link** (expected without a challenge).
- The page starts a principal-bound `AGENT_AUTHORIZATION` session with passkey step-up. Within-threshold terms can complete without a wallet. Above threshold, the page also collects the EOA signature.
- After consent → the page POSTs completion to SohoPay (`POST /api/v1/auth/agent-authorizations/complete`). If complete returns a safe harness `redirect_uri`, the page auto-navigates (same as MCP login approve). If missing or unsafe, it stays on **Grant active**. Never put `redirect_uri` in the hash.
- The grant becomes ACTIVE in the backend. **Do not wait for the operator to paste JSON.** The agent still polls `get_agent_authorization` until ACTIVE.

**Preferred completion:** poll `get_agent_authorization` with this `challenge_id` every **5 seconds** for **2 minutes** (max 24 attempts). Do not poll `authorizations/current`. Do not remint the challenge while polling. After ACTIVE on pay-time recovery, retry `prepare_x402_payment` with the **same** order / **same** payment `idempotency_key`. During onboard do not invent a dummy prepare. Do not re-GET the merchant. Do not mint a new payment idempotency key.

**Fallback only** for an EOA-backed grant if the page cannot submit the wallet signature (shows an error, or the operator has no in-page success): they may copy:

```json
{
  "challenge_id": "…",
  "wallet_address": "0x…",
  "signature": "0x…"
}
```

Then call `authorize_agent` with `challenge_id` + `wallet_address` + `signature` and a **new** submit-phase `idempotency_key`.

