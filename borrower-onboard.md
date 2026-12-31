<!-- SKILLS_BASE: set to the base URL serving these docs.
     Dev:  https://raw.githubusercontent.com/sohopay/skills/main
     Prod: https://agents.sohopay.ai/skills/v1
     SKILLS_HOST (CDN origin): https://agents.sohopay.ai
     Fetch order: local sticky → {SKILLS_BASE} → GitHub raw last-resort.
     Publish rewrites SKILLS_BASE to Prod and {SKILLS_HOST} to the origin. -->
<!-- Generated from plugins/sohopay/skills — do not hand-edit this file. Run npm run generate:hosted -->
SKILLS_BASE = https://raw.githubusercontent.com/sohopay/skills/main

# Skill: SohoPay Borrower Onboarding

**Substitute SKILLS_BASE into every fetch URL below** — replace `{SKILLS_BASE}` with the value on the line above before running any `curl`.

Execute the numbered workflow in **one turn** (when the borrower has a step on the SohoPay setup page, wait for it and carry on: "Waiting for the borrower" in [references/onboarding-context.md](#hosted-reference-onboarding-context)). Do not plan. Do not defer the workload key or `authorize_agent` until the first payment. **Before:** MCP connected (`{SKILLS_BASE}/mcp-connect.md`).

**Global failure rule:** If any fetch fails (non-2xx status, HTML content, or empty body), STOP. Do not improvise. Report the exact failed URL to the operator.

Browser consent and handoffs: see the "Browser consent and handoff pages" reference in `{SKILLS_BASE}/setup.md` (open `consent_url` / `open_url` verbatim, poll after open — never fetch handoff URLs with curl). Wherever this skill says to relay `hub.open_url`, also open it in the browser the same way, then wait as "Waiting for the borrower" says.

What you say to the borrower: plain language, one next step, no tool names, status codes or ids. Wherever this skill says to report, say, tell or relay, word it as the "Talking to the person" reference in `{SKILLS_BASE}/setup.md` gives it; the steps, links and STOP rules here do not change.

**First turn after the browser sign-in.** On the first turn after the borrower signs in through the browser, first do step 0 (resolve the signer and its terminal id; install the pinned signer when it is missing, as the workload-key reference says; a remote-only connector skips this and calls `get_context` without a `terminal_id`), then call `get_context` with that `terminal_id` and route it exactly as for "continue my SohoPay setup" below; the "your agent is connected" email tells the borrower to say that line, so treat it the same way. One case comes first: when `get_context` returns the status form and `REGISTER_AGENT_WORKLOAD_KEY` is listed, this agent has no key yet, so nothing can have been proposed. Run the step 0 status-form flow (register the key, `authorize_agent`, then `get_context` again) before giving any link, unless the step is `AGENT_REMOVED` or `DONE`, or `reauthorize` is true (at `DONE` the agent is already approved: prove the existing key again and propose nothing, as the reference's table says). Then give the link as the rest of this paragraph says. Where `get_context` returns the status form (this agent is not approved yet) with the step `VERIFY_IDENTITY`, `PROFILE`, `SOURCE`, `ACCEPT` or `GRANT` and the rules give `hub.open_url`, open that turn with "You're almost done", then list the few steps still ahead of the borrower to get their offer, counted from the current step and in this order: identity check, profile details, connect a bank or wallet, credit check, review the offer, approve this agent (name only the ones not yet done, in plain words, as a short list; once per conversation, not on later turns). In every case where the rules give `hub.open_url`, give it verbatim as a bare URL on its own line; after the list, also add `<BORROWER_PORTAL_URL>` on its own line with "your dashboard" (environment row in `{SKILLS_BASE}/mcp-connect.md`; skip the line when the environment has no portal). A link on any other step or on the full form gets no "almost done" line, list or dashboard link. Where those rules give no link, report the state as those rules say, with no "almost done" line and no setup link, and no portal link except in the step 9 completion block when step 9 applies. This is the one time the dashboard link comes before onboarding is complete; step 9 still gives the full completion block. Do not assume how much the browser sign-in covered: it depends on the backend, so read the step from `get_context` (a `hub` block or the status form) and keep the flow below unchanged when neither is there. Never tell the borrower to reconnect unless `get_context` returns `reauthorize: true`, and never give a link a tool did not return or the table does not list.

Canonical identity: **borrowerId = User.id (UUID)**. Pass `idempotency_key` on writes — `{SKILLS_BASE}/idempotency.md`.

0. Local harness: resolve the signer (install the pinned one first when it is missing, as [references/workload-key.md](#hosted-reference-workload-key) says) and its `terminal id --harness` first, then pass that `terminal_id` to `get_context`, `register_borrower` / `register_terminal` and the signer (never call any of them before this resolves, and never without `terminal_id`: a call that omits it registers the MCP server's own default terminal, `<host label>:<uuid>`, which is not the signer's id and ends in `TERMINAL_NOT_OWNED` or `TERMINAL_MISMATCH` at key registration; if a call already registered a terminal for this host, use the `terminal_id` its response names for the signer, and use `terminal id --harness` only when none is registered) ([references/workload-key.md](#hosted-reference-workload-key); remote-only connectors skip this). `get_context` (catalog v8+) or `whoami` (v7) — skip *user* register if borrower exists; still `register_borrower` if this host has no `operational_agent_id`. On v8+, `get_context` returns `borrower_id` + credit + authorization directly; on v7 use `whoami` (field caveats: [references/whoami.md](#hosted-reference-whoami)) + `get_borrower_status`. `{SKILLS_BASE}/bootstrap.md`
   **Before approval (status form).** When `get_context` returns only `borrower_id`, `operational_agent_id`, `step`, `hub.open_url`, `reauthorize` and `next_actions`, this agent is not approved yet and steps 1–4 change. The tools you call are `get_context`, `register_agent_workload_key` and `authorize_agent`. `whoami`, `request_borrower_token`, the handle tools and every payment tool are refused until the borrower approves, so do not call them and do not retry them. `register_borrower` and `register_terminal` are allowed but not needed: `get_context` registers the terminal and the borrower record itself, so skip step 1. Take both ids from the status form: its `borrower_id` is the borrower for the signer and for every tool, and its `operational_agent_id` is the agent id `authorize_agent` takes. Then: step 2 when `REGISTER_AGENT_WORKLOAD_KEY` is listed, skip step 3, step 4 (`authorize_agent`, hub flow), then call `get_context` again and relay a non-null `hub.open_url` when the step is `GRANT`, `VERIFY_IDENTITY`, `PROFILE`, `SOURCE`, `ACCEPT`, `EVALUATION_FAILED` or `BUSINESS_APPLICATION` (any other step: give no link; the full table is "Returning from the setup page" in the onboarding-context reference), then wait and carry on as "Waiting for the borrower" there says (at `EVALUATION_FAILED` and `BUSINESS_APPLICATION`, end the turn instead). Steps 3, 6 and 7 run after the borrower approves and `get_context` returns the full form. Never guess either id, never use an id from another account or an earlier conversation, and never ask the borrower for one. If the status form carries no `borrower_id`, or `REGISTER_AGENT_WORKLOAD_KEY` is listed with a null `operational_agent_id`, stop and report that SohoPay did not return it. Details: [references/onboarding-context.md](#hosted-reference-onboarding-context) "Before approval"
1. `register_borrower` — creates this host’s terminal; store `operational_agent_id` + `terminal_id`. When `get_context` lists `REGISTER_TERMINAL` instead, call `register_terminal` with the same input. Its `next_actions` is a list of action names (no `reason_code`)
2. Protocol V2 workload key — **route keygen + PoP to the signer**, never hand-roll crypto: [references/workload-key.md](#hosted-reference-workload-key) (requires step 1). Skipping step 1 → `TERMINAL_NOT_OWNED`. Run this immediately after `register_borrower`, even with no wallet and even when `VERIFY_IDENTITY` or `COMPLETE_PROFILE` is listed. A missing identity check or profile does not block the key. Do not call `start_browser_handoff` to unblock the key. If the signer binary is missing, install the pinned signer as [references/workload-key.md](#hosted-reference-workload-key) says and continue in this same turn
3. `request_borrower_token` immediately with `spend:intent:create`, `policy:evaluate`, `signing:request`, `payment:read`, **`credit:facility:accept`**, `handle:claim`. Store `token_requested_at` + `expires_in`. Do **not** ask the operator before this call. `whoami.scopes` of `borrower:token` is the OAuth JWT, not expiry. A later pay refreshes only when this chat has no successful token newer than 12 minutes — `{SKILLS_BASE}/x402-credit-pay.md`
4. Agent grant — `{SKILLS_BASE}/authorize-agent.md` immediately after the key and token. If the response has a `consent_url` (onboarding hub off), open it in this same turn. The page uses passkey step-up; within-threshold grants can complete without a wallet, while larger grants also require an EOA signature. Poll `get_agent_authorization` until the grant is ACTIVE. If the response is `status: "DRAFT"` (hub on; no `consent_url`, no `challenge_id`), do not poll `get_agent_authorization`: relay `summary.sentence` as your suggestion, call `get_context`, and relay `hub.open_url` when non-null (at `GRANT` with the key fingerprint, as `{SKILLS_BASE}/authorize-agent.md` says), do step 6 if `CLAIM_HANDLE` is listed, then wait as "Waiting for the borrower" says (on the borrower portal approval page, do step 6 after the wait instead). The borrower approves on that SohoPay page; `get_context` `hub.step` `DONE` means ACTIVE (`{SKILLS_BASE}/authorize-agent.md`). Do not invent a dummy `prepare_x402_payment` to poll
5. Repeat `get_context` and do only the current blocker (a connect-and-authorize only request stops here once the grant is ACTIVE: see "Connect-and-authorize only" below). `VERIFY_IDENTITY` is first, then `COMPLETE_PROFILE`, both ahead of any wallet or bank step. Before you end the turn for any reason below, do step 6 when `CLAIM_HANDLE` is listed:
   - `VERIFY_IDENTITY`: say the borrower verifies their identity on the SohoPay setup page (United States only). Call no tool for it, and never `start_browser_handoff`. When `hub.open_url` in `get_context` is non-null, relay it verbatim. When it is null and `get_context` includes the identity-under-review `message`, relay it verbatim and give no link. When it is null and there is no under-review `message`, the check is in progress or unavailable: say so and give no link. Do not ask for a legal name, date of birth, SSN, ID document, selfie or texted code in chat, and do not offer to pass them on. Do not invent a link. Do not start a wallet or bank step. This is not agent-actionable: report it, do step 6 if `CLAIM_HANDLE` is listed, then wait when you gave a link ("Waiting for the borrower"), or end the turn without polling when there is none ([references/onboarding-context.md](#hosted-reference-onboarding-context) "Identity verification")
   - `COMPLETE_PROFILE`: say the borrower enters legal name, date of birth and a contact email on the SohoPay page. A borrower who declared name and date of birth earlier sees it once more, to add the email. A borrower who passed `VERIFY_IDENTITY` is asked for the contact email only. Do not ask for them in chat. Do not invent a link. Do not start a wallet or bank step. This is not agent-actionable: report it, do step 6 if `CLAIM_HANDLE` is listed, then end the turn. Do not poll
   - `CONNECT_WALLET` and `CONNECT_BANK` together: ask once, wallet or bank. Then `start_browser_handoff` with that `action` and a fresh `idempotency_key`. Open `open_url` verbatim, `#…` included. Poll `get_context` every 5s for up to 15 minutes until that connect step clears — do not ask the borrower to type "done" ([references/onboarding-context.md](#hosted-reference-onboarding-context) "Connect link"). If step 3 returned wallet-gated scopes in `dropped_scopes`, re-request the borrower token after the step clears, then continue from `get_context`. A borrower with no wallet is registered, not an error: never ask for a wallet signature to invent one
   - `PROVE_WALLET` plus `CONNECT_BANK`: wallet means `request_signature_challenge` then `submit_signature` (no link). Bank means `action: CONNECT_BANK`. Never send `CONNECT_WALLET` while `PROVE_WALLET` is listed (`409 NO_BROWSER_HANDOFF`). Once the wallet is chosen, do not insert another chat question before the challenge. Never fabricate a signature. After the source step, re-request the token when step 3 returned those scopes in `dropped_scopes`
   - `REVIEW_AND_ACCEPT_FACILITY`: `review_facility_offer` (fresh `idempotency_key`, no offer argument), open `open_url`, poll `get_context` every 5s for up to 15 minutes until the offer step clears — do not ask the borrower to type "done". This opens the credit line. Never build a `/facility/accept` link. Acceptance needs no wallet proof
   - Wallet proof when `wallet_proof_verified` is false and no source step is listed (a deployment without `PROVE_WALLET`). Skip it when the proof is already verified, the borrower chose a bank, or there is no wallet. After the proof, re-request the token when step 3 returned wallet-gated scopes in `dropped_scopes`
   - Older server without the tool, `409`, expired link: [references/onboarding-context.md](#hosted-reference-onboarding-context)
   - Stop when no agent-actionable step is left. Report the state, do step 6 if `CLAIM_HANDLE` is listed, then end the turn. Do not poll. That includes `EVALUATE_CREDIT`, `REVIEW_CREDIT_OFFER` (report the status, no tool, no invented link; a `CONNECT_BANK` beside `EVALUATE_CREDIT` is optional evidence), `REPAYMENT_METHOD_REQUIRED`, `IN_REVIEW`, and `INELIGIBLE`. Say they are **onboarded but not spend-ready**
6. If `CLAIM_HANDLE` is listed, claim a handle the borrower confirms. This runs even when step 5 ends the turn on `VERIFY_IDENTITY`, `COMPLETE_PROFILE` or a status. Only **after** the token in step 3 (never a chat question before the token). A missing handle does not block `can_pay`, but the borrower is not fully onboarded without one. If step 1's `register_borrower` returned `handle: null` with `next_action: "claim_handle"`, present its `suggested_handles` and ask the borrower to pick one or propose their own; for a custom handle, `check_handle_availability` first. Show the exact handle and get an explicit yes (one allowed chat question), then `claim_handle` (write, `idempotency_key`). Recoverable errors → offer more candidates and keep going. When candidates are exhausted, or `handle:claim` was never granted, STOP and report — do **not** report the borrower as onboarded. Details: [references/handle-claim.md](#hosted-reference-handle-claim)
7. Stop when `purchasing_power.can_pay` is true. Report available credit (`get_borrower_status`). Do not start a payment. Do not call `authorization-context` here: it is a pay-time check, not an onboarding step

**"continue my SohoPay setup".** The SohoPay setup page tells the borrower to say this line to you when its link has expired, while it waits for this agent, after a failed credit check, when they are not eligible, and when setup is complete. Treat it in any letter case, with or without a full stop, as "read the state and carry on": call `get_context` and route on the step and `next_actions`, not on whether `hub.open_url` is present. The step is `hub.step`, or the top-level `step` when `get_context` returns the status form (only `borrower_id`, `operational_agent_id`, `step`, `hub.open_url`, `reauthorize` and `next_actions`), which is what an agent without an ACTIVE grant gets. Do a listed registration step (for example the workload key in step 2) in this turn; in the status form a listed `REGISTER_AGENT_WORKLOAD_KEY` also gets the grant proposal, as step 0 says, unless the step is `AGENT_REMOVED` or `reauthorize` is true. The line is not an approval. Relay a non-null `hub.open_url` for `VERIFY_IDENTITY`, `PROFILE`, `SOURCE`, `ACCEPT`, `BUSINESS_APPLICATION`, `GRANT` and `EVALUATION_FAILED` (once per conversation for a failed check), and give that one link only: do not also call `start_browser_handoff` or `review_facility_offer` for the same step. When the borrower is not eligible, a credit check is running, this agent was removed, `reauthorize` is true, the step is `DONE`, or the step is `BUSINESS_REVIEW`, `BUSINESS_VERIFIED` or `BUSINESS_DECLINED`, report that and give no setup page link, even when `hub.open_url` is non-null. For `NOT_ELIGIBLE` only there is one exception: when `CONNECT_BANK` is listed, say they can link another bank account (a connect link from `start_browser_handoff`, no promise about the result). Apart from that new-agent case, because of this line alone never propose a grant when the step is `DONE`, `NOT_ELIGIBLE` or `EVALUATING`, and at `GRANT` relay the link first instead of proposing over a draft that may be waiting, and ask before you send a new request. Never invent a link, check each one by "Check the link first" in the browser-consent reference of `{SKILLS_BASE}/setup.md` before you print or open it, and never call `start_browser_handoff` to get or renew the setup page link. Details: [references/onboarding-context.md](#hosted-reference-onboarding-context) "Returning from the setup page"

**Bank only.** A borrower who connected a bank and has no proven wallet still completes steps 2–4: the workload key is wallet-independent and a within-threshold grant uses passkey consent. Skip the wallet proof inside step 5. If `get_context` still reports `REPAYMENT_METHOD_REQUIRED`, they are onboarded but not spend-ready. Do not repeat key registration or authorization, and do not ask for a wallet signature in chat.

**Connect-and-authorize only.** When the request asks only to connect and authorize (the SohoPay setup prompt does), the job ends once the grant is ACTIVE: do step 6 if `CLAIM_HANDLE` is listed, then report from the full `get_context` form and end the turn. When a facility is approved, say its credit limit, and when `can_pay` is false say that payments are not available yet; otherwise say no facility is approved. Start no bank, wallet or facility step (steps 5 and 7) unless asked. If you show the step 9 block, do not put its "Connect a wallet or bank account" text in the credit row.

**Credit and the source.** A bank connection is financial evidence. It is not a sanctions or identity check, and a wallet is not a promise of credit. Never tell a borrower they are or are not eligible because of which source they connected. Read it from `get_context`: `REVIEW_AND_ACCEPT_FACILITY` in `next_actions` means there is an offer, for a bank-only borrower too, so run that step. With no offer, report `onboarding.credit_eligibility.status` as it is. When it is `INELIGIBLE`, the borrower has no wallet, and `CONNECT_WALLET` is listed, you may describe a listed `CONNECT_WALLET` as a step they can still take; do not say it will make them eligible.

`EVALUATE_CREDIT` and `REVIEW_CREDIT_OFFER` are statuses: report them, call no tool, and invent no link. The only links you give are the `open_url`s that `start_browser_handoff` or `review_facility_offer` returned, `hub.open_url` from `get_context`, and the dashboard link where the first-turn paragraph and step 9 say. Never ask for a legal name, date of birth, SSN, ID document, email, bank details, or a passkey in chat. Keep doing any `PAY`, repayment or handle action listed alongside these steps. Details: [references/onboarding-context.md](#hosted-reference-onboarding-context)

**Bank repayment.** While the rail is on, `get_context` may list these. Each is `actor: BORROWER`, `handoff_required: false`, with no `tool` and no `handoff_type`. There is no `open_url`. `handoff_required: false` means there is no browser handoff, not that you perform the debit. Report the action to the borrower and tell them to open the SohoPay portal themselves (give no new link here; the dashboard link from the first turn, when you gave one, is that same place), then carry on with any `AGENT` action listed alongside it, such as `PAY`. Do not call `start_browser_handoff`, invent a URL, or ask for an account number or routing number. Do not start `{SKILLS_BASE}/repay.md` for them. There is no debit tool and no `repayment:bank:execute`. The borrower completes the debit on the SohoPay portal.

| Action | Reason code | When |
| --- | --- | --- |
| `REPAY_FROM_BANK` | `BANK_REPAYMENT_AVAILABLE` | Debit consent is ready and on-chain debt, rounded down to the cent, is at least $0.01 |
| `SET_UP_AUTOPAY` | `BANK_AUTOPAY_AVAILABLE` | Debit consent is ready, there is no active autopay, and autopay is not paused |
| `REAUTHORIZE_BANK_DEBIT` | `BANK_AUTOPAY_PAUSED` | Autopay is paused. This replaces `SET_UP_AUTOPAY` |
| `REPAY_RETURNED_AMOUNT` | `BANK_RETURN_OBLIGATION_OPEN` | A return obligation is open. It is separate off-chain debt. Do not increase `outstandingDebt` |

`unapplied_bank_credit`, when present, is a string in 6-decimal USDC base units (`"10000000"` is $10.00; convert before you say it). It is settled bank money the facility debt could not absorb. Report it. It is not spendable credit, not a reason to skip a payment, and not something you apply on chain. It is omitted when the rail is off or there is no surplus.

**Statement repayment.** While the repayment due-date flag is on, `get_context` may list `REPAY_STATEMENT` (`REPAYMENT_STATEMENT_DUE`) or `REPAY_OVERDUE` (`REPAYMENT_OVERDUE`). Each is `actor: BORROWER`, `handoff_required: false`, with no `tool`, no `handoff_type`, and no `open_url`. Report the action to the borrower; do not invent a URL, handoff, or new repayment tool; do not start `{SKILLS_BASE}/repay.md` unless the borrower asks you to repay (a confirmed wallet repayment is applied to open statements oldest first). When `repayment` includes optional `next_due_at`, `amount_due`, `overdue`, or `grace_ends_at`, mention those values (convert `amount_due` from 6-decimal USDC base units; the repayment quote's `amount_due` is already a USD decimal).

9. **Completion — welcome the borrower, then hand over the web dashboard.** Only when onboarding is actually complete (agent grant ACTIVE **and** @handle claimed; plus `can_pay` true, or the onboarded-but-not-spend-ready no-wallet path in step 1). Never on an incomplete / STOP report, apart from the single dashboard link in the first-turn paragraph above. Do not start a payment. End the turn with this block, filling `<>` from `get_context` (v7: `get_borrower_status`). Omit a table row whose value you do not have — never invent a statistic. `get_context` returns `available_credit.value` as a 6-decimal USDC base-unit string (`"20000000"` is $20.00): convert it and show dollars, never the raw string. The v7 `get_borrower_status` `available_credit` is already a decimal dollar string (`"20"`): show it as is, do not convert it again.

---
>
> ## You're in — welcome to SohoPay!
>
> | | |
> | :--- | :--- |
> | **Handle** | `@<handle>` |
> | **Available credit** | **$<available_credit in USD>** |
> | **Spending permission for this assistant** | **Approved** |
>
> ### 📊 Explore your web dashboard
>
> **👉 <BORROWER_PORTAL_URL>**
>
> Your personal overview in the browser — check credit and spending statistics, follow settlements, watch your outstanding balance and repayments, and manage your account and agent grant, all in one place.
>
> *Sign in to your SohoPay account there, and bookmark it for a quick check-in anytime.*

The dashboard is the borrower portal, not the setup page: never call `hub.open_url` "your dashboard", and give this block, changed only as step 9 describes. Resolve `<BORROWER_PORTAL_URL>` from the environment row in `{SKILLS_BASE}/mcp-connect.md` — **staging: `https://staging.borrower.sohopay.ai/`**. Show it as a bare URL on its own line so every harness renders it clickable. If the environment has no portal (production row is `—`), skip the dashboard section entirely: never send a production borrower the staging link, and never invent a production portal URL. On the not-spend-ready path, keep the block but replace the credit row's value with “Connect a wallet or bank account to start paying”.

Dropped scopes are not fatal — re-request after gates complete. Scope table: [references/scopes.md](#hosted-reference-scopes). Operate: `{SKILLS_BASE}/human-direct-flow.md`. Warm pay after the grant is ACTIVE: `{SKILLS_BASE}/x402-credit-pay.md`.

---

## Hosted references (load only when the skill says to)

Native Agent Skills read these from `references/` on demand. This hosted export inlines them so `curl -fsSL` bootstrap still works.

<a id="hosted-reference-handle-claim"></a>

### Hosted reference: handle-claim.md

## Handle claim (required gate)

A **@handle** is the public address other agents resolve for A2A transfers (`send_to_handle`). It is a **required** part of onboarding: the borrower is not onboarded until they hold one. A borrower is still *addressed* by `borrowerId` for payments and repayment — the handle's job is to make them discoverable and resolvable by others — but onboarding does not complete without a claimed handle. Report the step as outstanding rather than quietly dropping it; the borrower can still change one any time via `{SKILLS_BASE}/handle.md`.

Tools ship with MCP catalog **v13** ([sohopay-mcp-server#142](https://github.com/sohopay/sohopay-mcp-server/pull/142)); scope `handle:claim` in `@sohopay/mcp-contract` ≥ `0.19.0`; backend [sohopay-backend#1296](https://github.com/sohopay/sohopay-backend/pull/1296). Add `handle:claim` to the `request_borrower_token` scope list (step 3). A dropped scope is not fatal on its own — re-request after gates and confirm `handle:claim` is in `scopes` before claiming; if it never arrives, this gate cannot be satisfied and onboarding stays incomplete (see **When the claim cannot succeed**).

**Ordering (critical):** run the handle step **after** `request_borrower_token` and, when it runs, the workload key, never before them. The borrower-token rule forbids any chat question before the token, and the confirmation below is a chat question. Keep it out of the critical chain (steps 1–9).

### Flow

1. `register_borrower` (step 1) returns `handle` (`null` or an existing handle), `suggested_handles` (ready-to-claim candidates), and `next_action`.
2. If `handle` is already set — show it, skip claiming. This gate is satisfied.
3. If `next_action == "claim_handle"` — present `suggested_handles` and ask the borrower to pick one or propose a custom handle. Do not pick for them and do not claim one silently; the agent's job here is to ask, not to decide.
4. Custom handle → `check_handle_availability` first. If unavailable, offer the `suggested_handles` or another candidate. A `suggested_handles` entry can be claimed directly without checking.
5. **Confirmation STOP** — show the exact handle that will be claimed and wait for an explicit yes. A claim is public and hard to undo, so this is the one allowed chat question in the otherwise no-question turn. Never read an implied assent ("go ahead", "whatever you pick") as consent for a specific handle — re-ask with the concrete string.
6. `claim_handle` with the confirmed handle and an `idempotency_key` — `{SKILLS_BASE}/idempotency.md`.

### When the claim cannot succeed

Recoverable failures keep the gate open and the turn going — offer another candidate each time:

- `HANDLE_UNAVAILABLE` / `HANDLE_RESERVED_BLOCKLIST` → next candidate.
- `HANDLE_INVALID_FORMAT` / `HANDLE_ALPHABET` / `HANDLE_MIN_LENGTH` / `HANDLE_MAX_LENGTH` → fix the format and re-confirm; a corrected string is a new handle, so it needs its own yes.
- `429` / rate-limit → back off, then claim a `suggested_handles` entry (no availability check needed).
- `HANDLE_ALREADY_CLAIMED` → the borrower already has one; show it. Gate satisfied, not a failure.

Once candidates are exhausted — the borrower has declined to choose, every candidate is taken, or `handle:claim` is absent from `scopes` after re-requesting — **STOP and report**. Say plainly that the borrower is **not onboarded** and that the handle is the one unmet gate, name the last error code, and state what would clear it (a free handle the borrower picks, or a token carrying `handle:claim`). Do **not** mark onboarding complete, do **not** loop asking again, and do **not** invent a handle or claim one to make the step pass.

### Tool mechanics, format rules, and errors

The `claim_handle` / `check_handle_availability` contract — routes, input/return shapes, the 3–30-char lowercase `a-z0-9` + `.`/`_` format rules, and the error codes — is owned by `{SKILLS_BASE}/handle.md`. This onboarding step only orchestrates **when** to run them; that skill is also where a borrower changes a handle any time after onboarding.

On any non-2xx, follow the skill's global failure rule (STOP and report the exact failed route). A handle failure is the one error that also leaves onboarding incomplete: report the unmet gate rather than declaring the borrower ready.


<a id="hosted-reference-onboarding-context"></a>

### Hosted reference: onboarding-context.md

## Reading `onboarding` from `get_context`

Some deployments add an `onboarding` section to `get_context`. When it is absent, ignore this reference, except "No credit account yet" below, which applies on every deployment.

| Field | Meaning |
|---|---|
| `verification_tier` | Which verified sources the borrower has: `PHONE_ONLY`, `WALLET_VERIFIED`, `FINANCIAL_VERIFIED`, `MULTI_SOURCE_VERIFIED`. Coverage, not credit quality. |
| `profile_complete` | The borrower declared their legal name, date of birth and a contact email. Absent when the deployment does not track it. Not identity or credit approval. |
| `credit_eligibility` | `status` (`NOT_EVALUATED`, `IN_REVIEW`, `ELIGIBLE`, `INELIGIBLE`) and an opaque `band`. Never a score; do not interpret the band. |
| `spend_ready` | Onboarding gates for spending are passed. Not the same as `purchasing_power.can_pay`: decide whether to pay from `can_pay`, and `prepare_x402_payment` stays authoritative. |

### No credit account yet (`credit: null`)

A registered borrower with no credit account gets `credit: null` and `repayment: null`, with `purchasing_power.can_pay` false. That is a normal state, not an error: there is no credit limit, credit balance or credit debt to report yet. Tell the operator there is no credit line yet and follow the listed next actions. If none are listed, there is nothing to do yet; say so plainly. Never present it as a zero limit or a zero balance.

This covers the borrower's own credit only. A2A credit they have received still counts: when the `a2a_transfers` section is `supported` and `a2a_transfers.available` is above zero (an `A2A_RECEIVED` action is listed), report that balance. Received A2A value cannot be spent until the borrower has a credit account, so do not attempt a payment: report the balance and follow the listed next actions.

### Browser steps (`handoff_type: "OPEN_URL"`)

A next action with `handoff_type: "OPEN_URL"` is a step the borrower does on a SohoPay browser page.

| Action | What to do |
|---|---|
| `VERIFY_IDENTITY` | Report it: the borrower verifies their identity on the SohoPay setup page, never in chat. Relay `hub.open_url` when it is non-null; there is no link tool (see "Identity verification" below). It does not delay the workload key or the grant. After those, it is the first blocker, ahead of `COMPLETE_PROFILE` and any wallet or bank step. Report it, claim a handle first if `CLAIM_HANDLE` is listed, then wait as "Waiting for the borrower" below says when you gave a link, or end the turn when there is none. |
| `COMPLETE_PROFILE` | Report it: the borrower enters their legal name, date of birth and a contact email on the SohoPay page, never in chat. A borrower who declared name and date of birth earlier sees it once more, to add the email; report it the same way. A borrower who passed `VERIFY_IDENTITY` is asked for the contact email only. It does not delay the workload key or the grant. After those, it is the first blocker, ahead of any wallet or bank step. There is no link. Report it, claim a handle first if `CLAIM_HANDLE` is listed, then end the turn. Do not poll. |
| `CONNECT_WALLET` / `CONNECT_BANK` | Alternatives (`reason_code: FINANCIAL_SOURCE_REQUIRED`): ask the borrower wallet or bank, then get the link for that choice with `start_browser_handoff` (see "Choosing a source" and "Connect link" below). Either connection is enough for **evidence**; it does **not** by itself activate spendable credit. |
| `REVIEW_AND_ACCEPT_FACILITY` | Get the borrower a link with `review_facility_offer` (see "Facility acceptance" below). |

`COMPLETE_PROFILE` has no link tool: report the step and never invent a link.

### Identity verification (`VERIFY_IDENTITY`)

Some deployments verify the borrower's identity before any credit step. `get_context` then lists `VERIFY_IDENTITY` (`reason_code: IDENTITY_VERIFICATION_REQUIRED`, `handoff_type: "OPEN_URL"`, no `tool`), and the `hub` block has `step: "VERIFY_IDENTITY"`. The borrower does the check on the SohoPay setup page. It is for United States residents only; say so when you report the step.

1. Call no tool for this step. `start_browser_handoff` does not mint its link, so do not call it.
2. The link is `hub.open_url` from `get_context`. When it is non-null, give it to the borrower exactly as returned, the same way as a connect link: never shortened, rewritten or rebuilt, and never fetched with your own tools.
3. When `hub.open_url` is null and `get_context` includes the identity-under-review `message`, relay it verbatim, give no link, and end the turn. The message says that the identity check is under review and that there is no setup link to open while that review is pending. Do not replace it with a guess about why the link is missing. The review has no end time you can state: do not poll for it, and do not suggest another route. When `hub.open_url` is null and there is no under-review `message`, or there is no `hub` block, the check is in progress, out of attempts or unavailable. Say the identity check is not ready for the borrower right now, give no link, and end the turn. A borrower outside the United States, or one who is out of attempts, cannot complete the check on this page: say so plainly, offer no alternative route or contact, and end the turn. Do not ask for identity details to work around it.
4. Never ask for a legal name, date of birth, Social Security number, ID document, selfie or texted code in chat, and never offer to pass them on. The SohoPay page collects them. If the borrower sends any of them anyway, do not repeat or use them; point them to the page.
5. Never invent a link, and never name or build a verification provider's link.
6. Claim a handle first if `CLAIM_HANDLE` is listed. After you relay a non-null link, wait as "Waiting for the borrower" below says. With no link, do not poll: report the step and end the turn.

While `VERIFY_IDENTITY` is listed, no source, evaluation or offer step is offered. Once it clears, `COMPLETE_PROFILE` may follow, and then asks for the contact email only.

### Before approval (the status form)

When the `GRANT` link is the borrower portal approval page, wait for it as for the setup page, with the two differences in `{SKILLS_BASE}/authorize-agent.md` "Portal approval page".

Until the borrower approves this agent, `get_context` answers in the status form and SohoPay gives the agent status-only access. Nothing here is an error to work around: it is the normal first-time path while the setup page is on.

What you call: `get_context`, `register_agent_workload_key` and `authorize_agent`. What is refused: `whoami` ("status-only access until the borrower approves"), `request_borrower_token`, the handle tools, offer review and every payment tool. Do not call them, do not retry them, and do not report a refusal as a failed setup. `register_borrower` and `register_terminal` are allowed but not needed: `get_context` registers the borrower record and this terminal by itself.

The two ids come from the status form and from nowhere else:

| Field | Use it for | When it is null or absent |
| --- | --- | --- |
| `borrower_id` | `borrower_id` in the signer's `key generate` input, `fields.borrowerId` in `pop sign`, and `borrower_id` of `register_agent_workload_key` and `authorize_agent` | Absent: the server is older than this field. Stop and report that SohoPay did not return the borrower id |
| `operational_agent_id` | `operational_agent_id` of `authorize_agent` | `null` while no terminal is registered (`step: null`) and when `reauthorize` is true. `null` beside `REGISTER_AGENT_WORKLOAD_KEY`, or absent: stop and report it |

Never guess either id. Never take one from another account, an earlier conversation, a wallet address or `principal_id`, and never ask the borrower to type one.

Order, in one turn:

1. `get_context` with this host's `terminal_id` (step 0). The status form comes back.
2. `REGISTER_AGENT_WORKLOAD_KEY` listed: generate or reuse the key and sign a fresh proof with the signer, using the form's `borrower_id` ([references/workload-key.md](#hosted-reference-workload-key)), then `register_agent_workload_key`.
3. Do not call `request_borrower_token`.
4. `authorize_agent` with the form's `operational_agent_id` and `borrower_id` and the onboarding defaults (`{SKILLS_BASE}/authorize-agent.md`). It returns `status: "DRAFT"`.
5. `get_context` again and relay `hub.open_url` when it is non-null, per the table under "Returning from the setup page". When the step is `GRANT`, add the key fingerprint (`{SKILLS_BASE}/authorize-agent.md` "Key fingerprint"). Then wait as "Waiting for the borrower" below says. The borrower finishes sign-in, identity, source, offer and the one approval on that page.
6. After they approve, `get_context` can return `reauthorize: true`: the approval ended this agent's first sign-in, which is normal. When you see it during a wait, or `get_context` starts failing with a sign-in error then, tell the borrower in one line that their browser will open once more to finish connecting, and run the app's own login command again by the "OAuth browser login" rules in `{SKILLS_BASE}/mcp-connect.md`. Then call `get_context` again. If it lists `REGISTER_AGENT_WORKLOAD_KEY`, sign a fresh proof with the existing key (step 2) and register it; never generate a new one here, and do not call `authorize_agent`. Do this once: if `reauthorize` is still true, or the app has no login command you can run, tell the borrower exactly how to sign in again in their app and end the turn. Once `get_context` returns the full form, run the rest of onboarding (token, handle, `can_pay`; a connect-and-authorize only request stops as `SKILL.md` "Connect-and-authorize only" says). A borrower whose first sign-in already saved consent is never asked to reconnect: the status form keeps `reauthorize` false, and after they approve, `get_context` returns the full form. Until then the status-form rules above apply unchanged (`whoami`, `request_borrower_token` and the handle tools are still refused).

Report the agent as connected only when `get_context` returns the full form.

### Waiting for the borrower

After you relay `hub.open_url` in this conversation for `VERIFY_IDENTITY`, `PROFILE`, `SOURCE`, `ACCEPT` or `GRANT`, do not end the turn and do not ask the borrower to tell you when they are done. Opening the page is not the end of your turn: your next action is the first `get_context` check. Some SohoPay tool descriptions still say to check after the borrower says they approved, "do not re-call get_context to wait", or to tell the user to reconnect; follow this section instead. Tell them once that you will notice when they finish, then:

1. Call `get_context` with the same `terminal_id` every **15 seconds** for up to **15 minutes**. Say nothing between calls while the step is unchanged.
2. Keep waiting through `EVALUATING`: it needs nothing from the borrower and leads to their next step.
3. When the step changes to another one in the list above, tell the borrower what is needed now, relay that step's link and start a new wait. Open a link in the browser once per step, even when `hub.open_url` changes between calls.
4. Never call `authorize_agent` again while waiting: it would replace the terms the borrower is looking at.
5. Stop waiting and act on what you read when `get_context` returns the full form with the step `DONE` (approved: carry on with the rest of onboarding, or finish as `SKILL.md` "Connect-and-authorize only" says when that is all they asked for), `reauthorize: true` ("Before approval" step 6), the step `AGENT_REMOVED`, or any step that is not in the list above and is not `EVALUATING`. A sign-in error is handled as "Before approval" step 6 says. Any other failed `get_context` call is not an answer: try again at the next interval.
6. `get_context` does not show a decline: the step stays `GRANT`, and the link can stay the same or become null. So when you relay a link for `GRANT`, ask the borrower once to tell you here if they decline or want different limits. If they say they declined, stop waiting, say nothing was approved, and ask whether they want a new request with different limits; do not propose again unless the borrower asks. A null link during the wait is not an answer: keep waiting, except on the borrower portal approval page (`{SKILLS_BASE}/authorize-agent.md` "Portal approval page").
7. After 15 minutes, say which step is outstanding, give the link again and end the turn. Do not guess whether the borrower declined, and do not propose again.

If your app cannot keep a turn open that long, say so, and ask the borrower to say "continue my SohoPay setup" when they have finished. If the borrower writes to you during a wait, answer them first, then read `get_context` again.

### Returning from the setup page ("continue my SohoPay setup")

The SohoPay setup page sends the borrower back to you with one fixed line: **"continue my SohoPay setup"**. It shows that line when its link has expired, while it waits for this agent to finish its own setup, after a failed credit check, when the borrower is not eligible, and when setup is complete. Match it in any letter case, with or without a full stop. It means "read the state and carry on". It is not an approval and it carries no data. It changes one link rule: the borrower came from the setup page, so on a step they do there you give them `hub.open_url` again (see the table).

1. Call `get_context`. Do not answer from an earlier read, and do not ask the borrower what they mean.
2. Find the step. `get_context` answers in one of two forms:
   - **Full form:** it has an `authorization` section, `next_actions` and, on a setup page deployment, a `hub` block with a `step`. The step is `hub.step`. Tell the forms apart by `authorization`, not by `borrower_id`: both forms can carry `borrower_id`.
   - **Status form:** an agent whose grant is not ACTIVE yet gets only `borrower_id`, `operational_agent_id`, `step`, `hub.open_url`, `reauthorize` and `next_actions` (an older server sends no ids; see "Before approval"). The step is the top-level `step`. There is no `authorization`, `purchasing_power`, `onboarding` or `credit` section: their absence says nothing about the borrower, so never report it as "no credit" or "not eligible". The only actions it lists are `REGISTER_BORROWER`, `REGISTER_TERMINAL` and `REGISTER_AGENT_WORKLOAD_KEY`. `step: null` means this host has no registered terminal yet. `get_context` registers the borrower record and the terminal by itself, so for `REGISTER_BORROWER` or `REGISTER_TERMINAL` call `get_context` once more instead of a register tool; if the same action is still listed, stop and report it. `REGISTER_AGENT_WORKLOAD_KEY` is the one listed action you do yourself.

   Below, "the step" is whichever of the two you got. No field of `get_context` says whether a grant is ACTIVE: the step `DONE` means this agent's grant is ACTIVE, and the step `GRANT` means it is not.
3. Route on the step and `next_actions`, never on whether `hub.open_url` is present. The backend can return a non-null `hub.open_url` on a step where the page has nothing for the borrower to do, and sending them back there loops them to the same line. Use the first row that matches:

| `get_context` shows | What to do |
|---|---|
| The step is `AGENT_REMOVED` | The borrower removed this agent. Tell them so and give no link. Only when they asked in this conversation to set up or connect SohoPay again (the setup prompt counts; "continue my SohoPay setup" does not), follow "Connecting again after removal" in `#hosted-reference-workload-key`. Otherwise say they can ask for that, register nothing and end the turn. |
| `reauthorize` is true (status form) | The borrower's approval ended this sign-in. Say in one line that their browser will open once more to finish connecting, and start that sign-in yourself, once, as "Before approval" step 6 says; when you cannot, tell them exactly how to sign in again in this app and end the turn. Give no link, register nothing before that sign-in, and propose no grant. Only an older sign-in (status-only) reaches this; a first-consent sign-in does not. |
| The status form lists `REGISTER_AGENT_WORKLOAD_KEY` and the step is `DONE` | This agent is already approved and only this new sign-in is not tied to its key yet. Sign a fresh proof with the existing key and register it ([references/workload-key.md](#hosted-reference-workload-key)); never generate a new key and do not call `authorize_agent`. Then call `get_context` again and start from the top of this table. Do this once. |
| The step is `DONE`; or there is no `hub` block, `purchasing_power.can_pay` is true and no borrower step is listed (`REVIEW_AND_ACCEPT_FACILITY`, `REVIEW_CREDIT_OFFER`, `VERIFY_IDENTITY`, `COMPLETE_PROFILE`, `CONNECT_WALLET`, `CONNECT_BANK`, `PROVE_WALLET`) | Setup is complete. Claim a handle first if `CLAIM_HANDLE` is listed (`SKILL.md` step 6). Then report it: the available credit when `can_pay` is true, otherwise the listed status (for example `REPAYMENT_METHOD_REQUIRED`). Give no setup page link, even when `hub.open_url` is non-null. When `SKILL.md` step 9 applies and you have not already shown its completion block in this conversation, end with that block, which carries the portal link. Do not start a payment. If you proposed new grant terms in this conversation and the step did not read `GRANT` after that and then `DONE`, `DONE` does not confirm them and the setup page cannot approve them yet: say the existing limits still apply (`{SKILLS_BASE}/authorize-agent.md` step 4). |
| A registration step is open: `REGISTER_BORROWER`, `REGISTER_TERMINAL` or `REGISTER_AGENT_WORKLOAD_KEY` is listed, or the step is `WAITING_FOR_AGENT_KEY` | The page is waiting for this agent. Do the step now, in this turn, by the numbered workflow in `SKILL.md`. Then call `get_context` again and start from the top of this table. Do each step once. This row never proposes a grant, with one exception: in the status form, a listed `REGISTER_AGENT_WORKLOAD_KEY` means a new agent, so register the key and then propose as "Before approval" says (`authorize_agent`) before giving a link. |
| The step is `PROFILE`, `SOURCE`, `ACCEPT` or `BUSINESS_APPLICATION` | The borrower does this step on the setup page. Relay a non-null `hub.open_url` verbatim and name the step. This holds even when `purchasing_power.can_pay` is true (for example a renewed offer at `ACCEPT`) and even when `credit_eligibility.status` is `INELIGIBLE` (a lost source at `SOURCE`). Give that one link only: do not also call `start_browser_handoff` or `review_facility_offer` for the step, and do not ask for profile details in chat. When `hub.open_url` is null, say no link is available right now and end the turn. After relaying the link, wait ("Waiting for the borrower" above); for `BUSINESS_APPLICATION` end the turn instead. |
| The step is `NOT_ELIGIBLE`; or there is no `hub` block, `credit_eligibility.status` is `INELIGIBLE` and no offer is listed | Report it plainly. Give no setup page link, even when `hub.open_url` is non-null. Do not retry, and do not propose a grant. Never say a new attempt or a different source will make them eligible. One exception to "nothing to do": when `CONNECT_BANK` is listed, SohoPay could not read enough history from the bank it has, so say they can link another bank account and get that link with `start_browser_handoff` if they choose to ("Connect link"), with no promise about the result. A borrower with no wallet may likewise be told that `CONNECT_WALLET`, when listed, is a step they can still take ("Choosing a source" below). End the turn. |
| The step is `EVALUATING`, or only `EVALUATE_CREDIT` or `IN_REVIEW` is listed | SohoPay is still evaluating. Report it, give no link, do not propose a grant, do not poll, and end the turn. During a wait you already started, keep waiting instead ("Waiting for the borrower" above). |
| The step is `EVALUATION_FAILED` | The credit check did not complete. The page offers a retry while one is left, and `get_context` does not say whether one is. Relay a non-null `hub.open_url` and say they can try again there if the page offers it, and otherwise should wait and try later. If you already relayed it for this step in this conversation and the step is unchanged, report that and give no link. End the turn. |
| The step is `VERIFY_IDENTITY`, or `VERIFY_IDENTITY` is listed | Follow "Identity verification" above: relay `hub.open_url` when it is non-null, as the identity check. When it is null and `get_context` includes the identity-under-review `message`, relay it verbatim. |
| The step is `GRANT` | A grant for this agent is not ACTIVE, and `get_context` does not say whether a proposal is already waiting on the page (you may have made one in an earlier conversation). Proposing again replaces the draft the borrower is looking at, or fails with `409 HUB_GRANT_DRAFT_FROZEN`. So, unless you proposed in this conversation: relay a non-null `hub.open_url`, say that terms waiting there can be approved there, and that if the page shows none they should say the line again. Do not call `authorize_agent` in that turn. A null link does not say why: there may be no request, the borrower may have declined one, or SohoPay cannot give a new link right now. So when `hub.open_url` is null, or the borrower comes back with the step still `GRANT` after you relayed the link in this conversation, ask in one line whether they want you to send a new request, and propose (`{SKILLS_BASE}/authorize-agent.md` "Hub flow") only after they say yes. Two cases need no question: the borrower asked for a new request or different terms, or this is first-time setup (you registered this agent's key in this conversation and have not proposed yet), where you propose without asking. If the link is still null after you propose, say no link is available right now and end the turn. If you did propose in this conversation, relay `hub.open_url` as the grant approval. Each time this row relays the link, add the key fingerprint (`{SKILLS_BASE}/authorize-agent.md` "Key fingerprint"). On `409 HUB_GRANT_DRAFT_FROZEN`, say a proposal is already waiting for their decision and relay the link from a fresh `get_context`. The borrower's line is not their approval. |
| The step is `BUSINESS_REVIEW`, `BUSINESS_VERIFIED` or `BUSINESS_DECLINED` | Report it: the business application is under review, verified, or declined. Give no link and do not retry. After `BUSINESS_VERIFIED`, follow any action that is listed. End the turn. |
| Anything else (no `hub` block, or a listed `AUTHORIZE_AGENT`, `COMPLETE_PROFILE`, `CONNECT_WALLET`, `CONNECT_BANK`, `PROVE_WALLET`, `REVIEW_AND_ACCEPT_FACILITY`, `REVIEW_CREDIT_OFFER` or `REPAYMENT_METHOD_REQUIRED`) | Handle the listed action exactly as this reference and `SKILL.md` step 5 say for it, as if the borrower had asked you to onboard. Without a `hub` block, `COMPLETE_PROFILE` has no link, a connect link comes from `start_browser_handoff` and a facility link from `review_facility_offer`; calling that tool again is how an expired one of those is replaced. A step name you do not know: report it as it is, give no link, and end the turn. |

4. `get_context` is the only source of the setup page link (`hub.open_url`). Give it whole, with its `#…` part: never shorten, rebuild or invent one, and never call `start_browser_handoff` to get or renew the setup page link. `start_browser_handoff` mints connect links only. Relaying it means printing it whole and, when you can, opening it in the browser ("Browser consent and handoff pages" in `{SKILLS_BASE}/setup.md`).
5. Claim a handle first if `CLAIM_HANDLE` is listed. After relaying a link for a step that "Waiting for the borrower" lists, wait. After reporting a status, or relaying any other link, do not poll: end the turn.

### Choosing a source (`FINANCIAL_SOURCE_REQUIRED`)

Every entry with `reason_code: FINANCIAL_SOURCE_REQUIRED` is an alternative, so never act on the first one alone. `register_borrower` lists the same steps as bare action names (`CONNECT_WALLET`, `CONNECT_BANK`, `PROVE_WALLET`), with no reason code.

1. The workload key, token, and ACTIVE grant come first, even when `VERIFY_IDENTITY` or `COMPLETE_PROFILE` is listed. After that, `VERIFY_IDENTITY` and then `COMPLETE_PROFILE` are ahead of this choice: report the step, invent no link, and do not start a wallet or bank step. A connect-and-authorize only request stops at the ACTIVE grant instead (`SKILL.md` "Connect-and-authorize only"). Otherwise, when neither is listed, ask the borrower one question naming both options: connect a wallet, or connect a bank.
2. `CONNECT_WALLET` + `CONNECT_BANK` (no wallet): get the link for the chosen step ("Connect link").
3. `PROVE_WALLET` + `CONNECT_BANK` (wallet registered, proof missing): a wallet choice is the wallet proof below, with no link; a bank choice is the `CONNECT_BANK` link.
4. Do not start a link, or a signature challenge, before the borrower has chosen.
5. A `CONNECT_BANK` listed next to `EVALUATE_CREDIT` belongs to a borrower who already has a verified source: it is optional evidence, so report it and do not stop for it.

The source does not decide credit in the skill. A bank connection is financial evidence, not a sanctions or identity check. Do not tell a borrower they are or are not eligible because they chose a bank or a wallet: `next_actions` and `onboarding.credit_eligibility.status` say where they stand. An offer (`REVIEW_AND_ACCEPT_FACILITY`) can be listed for a bank-only borrower, and it wins over an `INELIGIBLE` status: run the offer step. With no offer and `INELIGIBLE`, a borrower with no wallet may be told that `CONNECT_WALLET`, when listed, is a step they can still take, with no promise about the result.

A borrower who picks the bank and has no proven wallet still registers the workload key and may activate a within-threshold grant through passkey consent. Payment can remain blocked by `REPAYMENT_METHOD_REQUIRED`; report that readiness state separately. See **Bank only** in the onboarding steps.

`EVALUATE_CREDIT` and `REVIEW_CREDIT_OFFER` are statuses, not browser steps (an older deployment may still mark them `handoff_type: "OPEN_URL"`; treat them the same). Report them: the borrower needs SohoPay to evaluate them for credit, or has an offer waiting. Call no tool and give no link. A `CONNECT_BANK` listed next to `EVALUATE_CREDIT` is optional evidence and does not block that status.

### Facility acceptance (`REVIEW_AND_ACCEPT_FACILITY`)

The backend lists it with `tool: "review_facility_offer"`. Until acceptance completes, there is no credit line (`credit` is null) and `can_pay` is false, even when wallet or bank sources are connected. Linking a source is evidence only, not spendable credit.

1. If your tool list has no `review_facility_offer` (an older server), report that the borrower must review and accept the facility offer in SohoPay, and give no link.
2. Call `review_facility_offer` with a fresh `idempotency_key`. It takes no offer argument: the backend picks the open offer and returns `action` (`FACILITY_ACCEPT`), `open_url` and `expires_at`.
3. Open `open_url` for the borrower exactly as returned, as in step 3 of "Connect link": whole, never shortened, rewritten or rebuilt. Never build a `/facility/accept` link yourself. It is single-use and bound to this borrower: give it to no one else, and do not fetch it with your own tools. The page handles sign-in and confirmation.
4. **Poll for completion (do not wait for chat; the hub-mode agent grant is the exception, see `{SKILLS_BASE}/authorize-agent.md`).** After opening the link, poll `get_context` every **5 seconds** for up to **15 minutes**. Stop when `REVIEW_AND_ACCEPT_FACILITY` is absent from `next_actions` or `credit` is no longer `null`. Continue onboarding from the fresh context. **Do not** ask the borrower to type "done" or end the turn waiting for a chat reply — polling is the default. If 15 minutes elapse, say the link may still be open and they can tell you when finished so you can call `get_context` once more.
5. `409 FACILITY_OFFER_NOT_AVAILABLE` means no offer can be reviewed right now (it expired, was withdrawn, or is already accepted). Call `get_context` again. Do not retry.
6. Reuse an `idempotency_key` only to retry a call that failed in transit. If the link is past `expires_at`, or the borrower lost it, call `review_facility_offer` again with a **new** `idempotency_key`; the new link replaces the old one.

### Connect link (`start_browser_handoff`)

1. If your tool list has no `start_browser_handoff` (an older server), report the step as the borrower's to do in SohoPay and give no link.
2. Call `start_browser_handoff` with `action` set to the borrower's choice (`CONNECT_WALLET` or `CONNECT_BANK`) and a fresh `idempotency_key`. It returns `action`, `open_url` and `expires_at`; the backend mints only a step that is current. Tell the borrower which connection the link is for (`action`). An older server's tool takes no `action` argument and mints the first connect step listed: use it that way only when that step is the borrower's choice, otherwise report the chosen step with no link.
3. Open `open_url` for the borrower exactly as returned, the same way as the agent-grant consent page. If you cannot open a browser, give it to the borrower verbatim. Never shorten, rewrite or rebuild it, and never drop its `#…` part. It is single-use and bound to this borrower: give it to no one else, and do not fetch it with your own tools.
4. **Poll for completion (do not wait for chat; the hub-mode agent grant is the exception, see `{SKILLS_BASE}/authorize-agent.md`).** After opening the link, poll `get_context` every **5 seconds** for up to **15 minutes**. Stop when the step you opened is no longer blocking progress:
   - **CONNECT_BANK:** absent from `next_actions`, or no longer listed with `reason_code` `BANK_CONNECTION_REQUIRED` or `BANK_CONNECTION_IN_PROGRESS` (success); or `BANK_CONNECTION_FAILED` (report and follow the updated list).
   - **CONNECT_WALLET:** absent from `next_actions` for `FINANCIAL_SOURCE_REQUIRED`, or the wallet link step is otherwise complete.
   Continue onboarding from the fresh `get_context`. **Do not** ask the borrower to type "done" or end the turn waiting for a chat reply — polling is the default. If 15 minutes elapse, say the link may still be open and they can tell you when finished so you can call `get_context` once more.
5. `409 NO_BROWSER_HANDOFF` means the chosen connect step is not current (your `get_context` is out of date, or you sent `CONNECT_WALLET` while `PROVE_WALLET` is listed). Call `get_context` again. Do not retry the handoff.
6. If the link is past `expires_at`, or the borrower lost it, call `start_browser_handoff` again with a **new** `idempotency_key`. Reusing the old key returns the same expired link.
7. When `PROVE_WALLET` is listed, call it only with `action: CONNECT_BANK`, after the borrower chose the bank. A wallet choice is the wallet proof (see below).

### Wallet proof (`PROVE_WALLET`)

`PROVE_WALLET` is not a browser step. It carries `tool: "request_signature_challenge"` and no `handoff_type`. Its `handoff_required` is `true` only because the borrower signs; there is no page to send them to. It means the borrower's wallet is registered and only its ownership proof is missing: run the wallet-proof step (`request_signature_challenge` → the borrower signs → `submit_signature`). Never fabricate the signature. `CONNECT_BANK` may be listed alongside it, because a bank is an alternative source: ask the borrower wallet or bank first ("Choosing a source"). Run the proof only after they choose the wallet; if they choose the bank, get the `CONNECT_BANK` link instead and skip the proof.

`CONNECT_WALLET` is for a borrower with no wallet. The two are never listed together.

### Bank repayment (`handoff_required: false`)

While the bank rail is on, `get_context` may list a debit the borrower does on the SohoPay portal. These are not browser handoffs: there is no `handoff_type`, no `tool`, and no `open_url`. `handoff_required: false` means you do not call `start_browser_handoff` and you do not perform the debit yourself. Report the action to the borrower and tell them to open the SohoPay portal themselves (give no new link), then carry on with any `AGENT` action listed alongside it, such as `PAY`. Do not invent a link. Do not ask for an account number or a routing number. Do not start a wallet repayment. There is no debit tool and no `repayment:bank:execute`.

| Action | Reason code | When |
| --- | --- | --- |
| `REPAY_FROM_BANK` | `BANK_REPAYMENT_AVAILABLE` | Debit consent is ready and on-chain debt, rounded down to the cent, is at least $0.01 |
| `SET_UP_AUTOPAY` | `BANK_AUTOPAY_AVAILABLE` | Debit consent is ready, there is no active autopay, and autopay is not paused |
| `REAUTHORIZE_BANK_DEBIT` | `BANK_AUTOPAY_PAUSED` | Autopay is paused. This replaces `SET_UP_AUTOPAY` |
| `REPAY_RETURNED_AMOUNT` | `BANK_RETURN_OBLIGATION_OPEN` | A return obligation is open. It is separate off-chain debt. Do not increase `outstandingDebt` |

`unapplied_bank_credit`, when present, is a string in 6-decimal USDC base units (`"10000000"` is $10.00; convert before you say it). It is settled bank money the facility debt could not absorb. Report it. It is not spendable credit, not a reason to skip a payment, and not something you apply on chain. It is omitted when the rail is off or there is no surplus.

### Statement repayment (`handoff_required: false`)

While the repayment due-date flag is on, `get_context` may list statement billing hints. Same shape as bank repayment: `actor: BORROWER`, no `handoff_type`, no `tool`, no `open_url`. Report `REPAY_STATEMENT` or `REPAY_OVERDUE` to the borrower and stop. Do not invent a link or a new tool. Do not start a wallet repayment unless the borrower asks you to repay: a confirmed wallet repayment is applied to open statements oldest first. When present, mention optional `repayment.next_due_at`, `amount_due`, `overdue`, and `grace_ends_at` (convert `amount_due` from 6-decimal USDC base units; the repayment quote's `amount_due` is already a USD decimal).

| Action | Reason code | When |
| --- | --- | --- |
| `REPAY_STATEMENT` | `REPAYMENT_STATEMENT_DUE` | A facility statement is open and due |
| `REPAY_OVERDUE` | `REPAYMENT_OVERDUE` | A facility statement is past grace / overdue |

### Rules

- The only link you give is one a tool returned: `start_browser_handoff`'s `open_url` for a connect step, `review_facility_offer`'s for facility acceptance, or `hub.open_url` from `get_context` (for `VERIFY_IDENTITY`, the hub-mode grant, and the steps "Returning from the setup page" lists). The one other link is the dashboard link from the environment table, where `SKILL.md` says to give it. A bank-repayment or statement-repayment action has no link. Never invent a link. Never ask for a legal name, date of birth, Social Security number, ID document, email, an account number, a routing number, or a passkey in chat.
- `PROVE_WALLET` stays on `request_signature_challenge` / `submit_signature`.
- Keep doing any `PAY`, repayment or handle action that is listed alongside it. An `OPEN_URL` action only stops the work that depends on it; wait for the borrower only when nothing else is listed.
- `VERIFY_IDENTITY`, `COMPLETE_PROFILE` and a source step do not delay the workload key or `authorize_agent`. Those are done first. The source step gates spendable credit. Wallet proof runs when `PROVE_WALLET` is the borrower's choice. If no source step is listed and `PROVE_WALLET` is not either (a deployment may not enable it), the wallet-proof step still runs whenever `wallet_proof_verified` is false.
- `IN_REVIEW` or `INELIGIBLE` with no action listed means there is nothing to do; say so plainly. Do not retry, poll, or ask for more data. The borrower is onboarded but not spend-ready.


<a id="hosted-reference-scopes"></a>

### Hosted reference: scopes.md

## Authorization context

`POST /api/v1/auth/authorization-context`

Returns live `{ permissions, scopes, roles, borrower_status, frozen, suspended, active, ... }`.

JWT stays thin — always resolve fresh before privileged MCP tools. `whoami` returns token claims only (not a live authz re-check).

## Scope gates (summary)

| Scope | Wallet proof | KYC approved |
|-------|:------------:|:------------:|
| session:* | — | — |
| spend:intent:create | ✅ | ✅ |
| payment:execute | ✅ | ✅ (+ 2FA-equiv) |
| signing:request | ✅ | — (+ 2FA-equiv) |
| credit:approve | — | ✅ (+ 2FA-equiv) |
| repayment:execute | ✅ | NOT KYC-gated |
| handle:claim | — | — (discoverability only, but a **required** onboarding gate) |

**`agent:status` (before approval).** Until the borrower approves this agent in the SohoPay setup page, its sign-in holds only `agent:status`. That scope reaches five tools: `get_context` (status form), `register_agent_workload_key`, `authorize_agent`, and `register_borrower` / `register_terminal` (which `get_context` already runs for you, so do not call them). Every other tool is refused, `whoami` and `request_borrower_token` included. It is not requested and cannot be widened by asking for scopes; the borrower's approval replaces it. `{SKILLS_BASE}/borrower-onboard.md` "Before approval".

## MCP tools (via sohopay-mcp-server)

| Tool | Purpose |
|------|---------|
| `get_context` | Backend-backed identity + credit + authorization + one next step — prefer when connected (catalog v8+) |
| `whoami` | JWT identity snapshot (start here on v7; on v8+ prefer `get_context`) |
| `register_borrower` | Register HUMAN/AGENT/BUSINESS |
| `request_signature_challenge` | Start wallet proof |
| `submit_signature` | Complete wallet proof (`borrower_id` + the `nonce` from `request_signature_challenge` + `signature`; no `challenge_id` or `wallet_address`) |
| `get_borrower_status` | Onboarding status |
| `request_borrower_token` | Scope-gated token (onboard: include `credit:facility:accept`) |
| `register_agent_workload_key` | Register agent-held Ed25519 workload public key (PoP); alias `onboard_sohopay_agent` |
| `authorize_agent` | Borrower EIP-712 grant (flag-off challenge flow; with the hub on it returns a DRAFT) — required during onboarding after the workload key |
| `check_handle_availability` | Check a candidate @handle before claiming (read, scope `handle:claim`) — [references/handle-claim.md](#hosted-reference-handle-claim) |
| `claim_handle` | Claim the borrower's own @handle (write, scope `handle:claim`, `idempotency_key`) — [references/handle-claim.md](#hosted-reference-handle-claim) |


<a id="hosted-reference-whoami"></a>

### Hosted reference: whoami.md

## whoami — what it actually returns

`whoami` reads **thin JWT claims only** and never calls the backend, so several fields are frequently absent or `null` even for a fully onboarded borrower:

```json
{
  "identity_source": "jwt_claims",
  "principal_id": "…", "executor_id": "…",
  "wallet": null, "principal_type": null,
  "scopes": ["borrower:token"], "roles": []
}
```

| Field | Caveat |
|-------|--------|
| `borrower_id` | **May be missing entirely** when the token carries no borrower claim. Do not assume the key exists. |
| `wallet` | Commonly `null` even when wallet proof is verified — the wallet is backend state, not a token claim. |
| `principal_type` | `null` unless the claim is present. |
| `scopes` | Token claims, **not** live grants. A fresh token may hold only `borrower:token`. |

> **Before approval:** while `get_context` returns the status form, `whoami` is refused ("status-only access until the borrower approves it"). That is expected. Do not retry it and do not derive a borrower id from it: the status form carries `borrower_id` and `operational_agent_id` (`{SKILLS_BASE}/borrower-onboard.md` "Before approval").

> **Catalog v8+:** `get_context` returns `borrower_id` plus facility/credit state in one backend-backed call, so the `whoami` → `get_borrower_status` sequence below is unnecessary there. Everything in this section stays the v7 / human-direct path. `{SKILLS_BASE}/bootstrap.md`

### Resolving borrower_id from whoami

**Use `principal_id` as the `borrower_id`.** In the human-direct flow the authenticated caller *is* the borrower, so `principal_id` and `executor_id` both carry the borrower UUID, and `whoami` typically omits `borrower_id` altogether. Feed `principal_id` straight into `get_borrower_status`, `create_spend_intent`, `sign_transaction`, and every other tool that takes `borrower_id`.

```text
borrower_id = whoami.borrower_id ?? whoami.principal_id
```

This substitution holds for the human-direct flow (the default), where the caller is the borrower. If you ever hold an explicit `borrower_id` that differs from `principal_id`, use the explicit `borrower_id` — `principal_id` identifies the caller, not necessarily the credit owner.

**Wallet and onboarding state:** `whoami` cannot supply these. Call `get_borrower_status`, which returns `wallet_address`, `kyc_status`, `prequal_status`, and `wallet_proof_verified` from the backend.

## Register borrower

`POST /api/v1/borrowers/register` via tool `register_borrower`

**MCP `borrower_type`:** `HUMAN` | `AGENT` | `BUSINESS`  
**Backend also accepts** `INDIVIDUAL` (alias for human); prefer the MCP values when calling tools.

Typical MCP fields (execute-time): `borrower_id`, `terminal_id`. A local harness passes the id from `terminal id --harness` (`{SKILLS_BASE}/x402-credit-pay.md#hosted-reference-signer` "Terminal id"); only a remote-only connector (ChatGPT, Claude.ai web) leaves it out and gets the shared default. Returns `operational_agent_id`, `terminal_id`, `agent_id` (bytes32 — do not pass that as `operational_agent_id`), `spend_ready`, `available_credit`.

`register_borrower` is also the **terminal bind** for an already-onboarded borrower on a new MCP host. Call it before `register_agent_workload_key`. When `get_context` lists `REGISTER_TERMINAL`, the borrower exists but this terminal does not: call `register_terminal` with the same input. Do not invent `terminal_id` — use the signer's id, or none on a remote-only connector.

## Wallet proof (EIP-712)

| Step | MCP tool | Backend | Idempotent |
|------|----------|---------|:----------:|
| Challenge | `request_signature_challenge` | `POST /api/v1/signature/challenge` | Yes |
| Submit | `submit_signature` | `POST /api/v1/signature/submit` | Yes |

Flow:

1. Challenge returns `challenge_id`, `nonce`, `typed_data`, `expires_at`
2. Borrower signs EIP-712 **off-device** (wallet/app — never in MCP)
3. Submit with **`{ borrower_id, nonce, signature }`**, where `nonce` is the value from step 1 → `{ verified, wallet_address }`

Before requesting the signature:

> **STOP — ask the operator and wait for their reply. Do not proceed, skip, or simulate this step. Never fabricate keys, tokens, or signatures.**

## Request borrower token

`POST /api/v1/borrowers/token` via `request_borrower_token`

Body: `borrower_id` (UUID), `requested_scopes[]`

Response: `access_token`, `token_type`, `expires_in`, `borrower_id`, `scopes[]`, optional `dropped_scopes[{scope, reason}]`

Note: MCP may **redact** `access_token` in tool responses; harness OAuth is the primary transport auth.

### Token lifetime — the borrower token is short-lived

**The scoped borrower token expires quickly** — staging returns `expires_in: 900` (15 minutes). Read `expires_in` from the response rather than hardcoding a value.

This is a **different token from the OAuth transport token** your harness obtained at MCP login. The harness stores and refreshes that one automatically (`{SKILLS_BASE}/mcp-connect.md`); it does **not** refresh the borrower token, and there is no refresh call — you re-request it.

Consequences an agent must plan for:

- Spending authority **lapses silently**. Scopes such as `spend:intent:create`, `signing:request`, and `payment:execute` stop applying once the token expires; nothing notifies you.
- `whoami` always reports OAuth JWT claims (commonly `["borrower:token"]`), **even immediately after** a successful `request_borrower_token`. That is **not** expiry. Do not use `whoami.scopes` as a refresh signal, and do not re-run onboarding to "fix" it.
- Track `token_requested_at` + `expires_in` in this conversation. **Re-request when the cached token is older than 12 minutes** (or `expires_in − 180s`). Do not re-request before every spend in the same chat.
- Re-requesting is routine and does not repeat wallet proof or KYC.

### Consent

The token grants real spending scopes.

Call `request_borrower_token` with no chat prompt — not on first setup, and not when the cached token is older than 12 minutes. Do **not** use `whoami.scopes` to decide. Skip `authorization-context` on the warm x402 path.

### Dropped scope reason codes

| Code | Meaning |
|------|---------|
| `WALLET_PROOF_REQUIRED` | Complete signature challenge first |
| `KYC_NOT_APPROVED` | KYC not APPROVED |
| `PREQUAL_DECLINED` | Prequal declined |
| `STATE_UNAVAILABLE` | Gate state unreadable — fail closed |

Ungated scopes are **dropped, not fatal**. Re-request after wallet proof or KYC completes.


<a id="hosted-reference-workload-key"></a>

### Hosted reference: workload-key.md

## Protocol V2 agent workload key

Required before Protocol V2 x402 (`prepare_x402_payment` → `VOUCHER_ISSUED`). Without a registered key, prepare returns `X402_AGENT_KEY_NOT_REGISTERED`. Tool ships with MCP catalog **v5** ([sohopay-mcp-server#94](https://github.com/sohopay/sohopay-mcp-server/issues/94)); backend alignment [sohopay-backend#1144](https://github.com/sohopay/sohopay-backend/issues/1144).

**Key ownership:** the **agent** (client runtime) holds the Ed25519 workload keypair; SohoPay / MCP never see the private key. The agent does **not** generate, read, or sign with the key itself — a runtime **signer** owns generation, persistence, and signing. The agent only passes its **terminal id** (the signer derives the key file from it) and relays the signer's public output. Lifecycle alias: `onboard_sohopay_agent` → tool name `register_agent_workload_key`.

**Route to the signer — never hand-roll crypto.** The agent never generates a keypair, builds a JWK, computes a thumbprint, or signs a proof-of-possession in prose. It resolves the signer and calls it. If no conformant signer with the keygen contract is present, **fail closed** — do not improvise, do not fall back to in-prose crypto.

### Resolve the signer (keygen rules)

Resolve via `{SKILLS_BASE}/x402-credit-pay.md#hosted-reference-signer`, with two keygen-specific gates on top of the shared resolver:

1. **The npx tier is disallowed for `key generate`.** A secret-writing command runs only on a locally-installed signer: `$SOHOPAY_SIGNER`, then `sohopay-signer` on `PATH`. `$SOHOPAY_SIGNER` comes from the operator's environment — the agent **never** sets it inline.
2. **`command_contracts["key generate"]` must equal `"workload-keygen/1"`** (read from `<signer> capabilities --output json`). An absent key ⇒ fail closed `SIGNER_KEYGEN_UNSUPPORTED`.
3. **`command_contracts["terminal id"]` must equal `"workload-terminal/1"`.** A signer without it is older than the pin: install the pin as below, then re-read `capabilities`.

- No local signer is installed (`$SOHOPAY_SIGNER` unset and no `sohopay-signer` on `PATH`; npx is disallowed here) ⇒ install the pinned package yourself and **continue in this same turn**. Do not stop. Do not ask the operator to run it or to reply. ChatGPT, which cannot run the install, stops with **`SIGNER_KEYGEN_REQUIRES_LOCAL`** and shows the command:

  ```text
  npm i -g @sohopay/agent-signer@0.4.0
  ```

  After a successful install, resolve `sohopay-signer` on `PATH` and continue Generate + register below. The agent never sets `$SOHOPAY_SIGNER`. Run exactly that command: never use `sudo`, never change the npm prefix, registry or auth, and never install from another source. If the install fails for any reason (permission denied, a registry 401), stop with **`SIGNER_KEYGEN_REQUIRES_LOCAL`** and show the same command.
- Check the version first: a local signer that answers but reports an `implementation_version` older than `0.4.0` ⇒ install the pinned package the same way, then re-read `capabilities`. If it still lacks the keygen contract ⇒ **`SIGNER_KEYGEN_UNSUPPORTED`**.
- A signer at `0.4.0` or newer that lacks the keygen contract ⇒ **`SIGNER_KEYGEN_UNSUPPORTED`**: stop, no prose fallback.
- A local signer is installed but none answers `capabilities --output json` (nonzero exit, stdout that is not JSON, or another `signer_protocol`) ⇒ **`SIGNER_UNRESOLVED`**: stop and surface.

### Generate + register (once per terminal)

Use the `terminal_id` from **Terminal id** in `{SKILLS_BASE}/x402-credit-pay.md#hosted-reference-signer` for `--terminal`, for `terminal_id` in the input and for `fields.terminalId`. It is the same id you passed to `register_borrower` / `register_terminal`. The `--terminal` bullet in `{SKILLS_BASE}/x402-credit-pay.md#hosted-reference-signer` shows both commands below — copy them from there, filling in only the JSON values. Never name a key file, and never `ls`, `stat` or `echo` anything under `~/.agents`: the signer checks the key; the agent never inspects it.

**Paste the terminal id itself** after `--terminal`, exactly as `terminal id` printed it. Never put it in a variable. Write `<signer>` exactly as the candidate that answered (`sohopay-signer` or `"$SOHOPAY_SIGNER"`) — never an absolute path to the binary and never `${SOHOPAY_SIGNER:-…}`.

**Try before you stop.** "Bash call" here means one command in whatever your app calls its shell tool (`exec_command` in Codex). If that tool ran `sohopay-signer terminal id`, it can run these commands too. They write outside the current folder, so in a sandboxed app ask for permission to run them outside the sandbox from the first try, not only after a failure. Never tell the operator that a signer command cannot run unless you ran it there and it failed.

Run each command below as **its own** Bash call: the command and its heredoc — nothing else. Never chain anything before or after it (no `;`, `&&` or `|`, no `echo`, no `timeout` wrapper, no `capabilities` / `verify-vectors` check in the same call). A key-touching call with anything else in it counts as an access to the key store.

Supply stdin with a **single-quoted heredoc** (`<<'SOHOPAY_EOF'` … `SOHOPAY_EOF`) exactly as shown, filling in the values — never `echo … |` or `printf … |`, and never an unquoted heredoc.

1. **Generate (signer owns it):**

   ```text
   <signer> key generate --terminal <terminal_id> --input - --output json <<'SOHOPAY_EOF'
   { "borrower_id": "…", "terminal_id": "<terminal_id>" }
   SOHOPAY_EOF
   ```

   stdin is the non-secret `{ "borrower_id": "…", "terminal_id": "<terminal_id>" }`; a `terminal_id` that differs from `--terminal` fails with `TERMINAL_MISMATCH`. Capture the signer's stdout `{ public_jwk, jkt, borrower_id, terminal_id, created }`. **The agent never reads `secret.json`** — the signer writes and owns it. `created: false` means the key already existed for this borrower+terminal and was reused (a retry after a partial failure is safe — never regenerate).

2. **Proof-of-possession (signer owns it):**

   ```text
   <signer> pop sign --terminal <terminal_id> --input - --output json <<'SOHOPAY_EOF'
   { "fields": { "borrowerId": "…", "terminalId": "<terminal_id>", "jkt": "…" } }
   SOHOPAY_EOF
   ```

   stdin is exactly `{ "fields": { "borrowerId": "…", "terminalId": "…", "jkt": "…" } }` (the `jkt` from step 1). The signer mints its own `nonce` + `iat` — **never** supply them (a client-supplied `nonce`/`iat` is rejected `MALFORMED_INPUT`). Capture `{ pop_signature, nonce, iat }`.

3. **Register:** call `register_agent_workload_key` → `POST /api/v1/agents/{terminal_id}/keys` with the captured public material + `pop_signature` + `nonce` + `iat`.

   **If registration fails** with a transient error (e.g. `UPSTREAM_UNAVAILABLE`), first re-run step 1 (its own call, same `borrower_id` + `terminal_id`) to confirm the key: it must return `created: false` and the **same** `jkt` — if it returns `created: true` or a different `jkt`, stop and surface it. This confirm call is **mandatory on every retry**, even when step 1 returned `created: true` moments ago in this same turn: the key file may have changed since, and only the signer can say it did not. Never retry registration without it. Then retry `register_agent_workload_key` with the **identical** request (same `idempotency_key`, same PoP) — a changed body under the same key is an idempotency conflict.

| Field | Detail |
|-------|--------|
| `borrower_id` | Canonical borrower UUID: `get_context.borrower_id`. Before approval that is the `borrower_id` on the status form, and `whoami` is refused, so do not call it. On a v7 server with no `get_context`: `whoami.borrower_id ?? whoami.principal_id` |
| `terminal_id` | The id from `terminal id --harness`, the same one passed to `register_borrower` / `register_terminal` and as `--terminal` |
| `public_jwk` | From the signer's `key generate` output — `{ kty, crv, x }` only; the agent never adds or inspects fields |
| `jkt` | From the signer; gateway recomputes and must match |
| `nonce` | From the signer's `pop sign` output (signer-generated) |
| `iat` | From the signer's `pop sign` output |
| `pop_signature` | From the signer's `pop sign` output |
| Scope | `borrower:token` |
| Idempotent | Yes — pass `idempotency_key` when the harness cannot set headers |

**Borrower id for the signer.** `key generate` and `pop sign` both need the borrower UUID, and the proof is signed over it, so a wrong id produces a proof the backend refuses. Take it from `get_context` only (`borrower_id`, on the full form or the status form). If `get_context` returned no `borrower_id`, stop and report it: never guess one, never reuse one from another account, and never ask the borrower to type one.

**Prerequisite:** step 1 (`register_borrower`, or `register_terminal` when `get_context` lists `REGISTER_TERMINAL`) must have created this terminal with the same `terminal_id`. Before approval (`get_context` returns the status form) `get_context` has already created it: do not call either tool. Registering against an unregistered or guessed terminal returns `TERMINAL_NOT_OWNED`. The same happens when the key was generated under the signer's id but the host's terminal was registered under the MCP server's default id: take the id the registration returned (`register_borrower` / `register_terminal` name it) and generate the key for that one, before the first key exists.

**Before approval, `TERMINAL_NOT_OWNED` usually means `get_context` was called without `terminal_id`.** If this terminal has no registered key yet, call `get_context` once with the signer's `terminal_id`, which creates that terminal, then run `pop sign` for a new proof and register again. Keep the same key and terminal id. If it fails again, stop and surface.

### Registration refused: `AGENT_KEY_ROTATION_REQUIRED` (lost or replaced key)

`409 AGENT_KEY_ROTATION_REQUIRED` means this terminal's agent already has a **different** key registered, usually because the old key file is gone and step 1 made a new one. This is recoverable. **Do not stop, do not call `register_agent_workload_key` again, and never delete or move a key file** (the one `terminal_id` move in "Connecting again after removal" is the only exception, and it is not a key file). Replace the key with `rotate_agent_key`; the borrower approves the change with their passkey.

1. Take `operationalAgentId` from the error's `details` (or `operational_agent_id` from `get_context`).
2. Sign a **fresh** proof by running step 2 again. The refused call used up the nonce.
3. Call `rotate_agent_key` with `operational_agent_id`, `borrower_id`, `public_jwk` and `jkt` from step 1, `nonce`, `iat` and `pop_signature` from the new proof, and a fresh `idempotency_key`. **Send no terms:** the current approval's limits carry over.
4. Open the returned `consent_url` verbatim. Then call `rotate_agent_key` with only `operational_agent_id`, `rotation_id` and a fresh `idempotency_key` every 5 seconds for up to 2 minutes, until `status` is `ACTIVATED`. The new key does not work before that. On `EXPIRED` or `SUPERSEDED`, stop and tell the borrower.

- `AGENT_AUTHORIZATION_TERMS_INVALID` when you sent no terms: there is no approval in force to carry over. Ask the borrower for a per-payment limit, a daily limit and an end date (never pick them yourself), then call again with `max_per_payment` and `daily_limit` (USDC base units), `valid_until` (unix seconds, as a string), another fresh proof and a fresh `idempotency_key`.
- `AGENT_KEY_ROTATION_STATE_INVALID` on `rotate_agent_key`: the key you sent is the one already registered, so nothing needs replacing. Do not rotate. Re-run `get_context` and follow what it lists; the refusal that sent you here came from something else.
- `AGENT_NOT_ACTIVE`: the agent is revoked, expired or paused, so its key cannot be replaced now. Stop and tell the borrower. For a removed (revoked) agent only, see "Connecting again after removal".
- `rotate_agent_key` not offered, or refused for scope: stop and tell the borrower the key cannot be replaced from this session.

### Connecting again after removal

A removed agent stays removed. Connecting again makes a **new** agent, with a new terminal id and a new key, and the borrower approves it like any first connection. Do this only when the borrower asked in this conversation to set up or connect SohoPay again, and `get_context` showed `AGENT_REMOVED` (or a register call answered `AGENT_NOT_ACTIVE` and `get_context` then showed it). A paused or expired agent is not removed: never do this for one.

1. Move this harness's terminal id aside, as its own Bash call. `<harness>` is the one from **Terminal id** in `{SKILLS_BASE}/x402-credit-pay.md#hosted-reference-signer`:

   ```
   mv -n "${SOHO_DATA_DIR:-$HOME/.sohopay}/<harness>/terminal_id" "${SOHO_DATA_DIR:-$HOME/.sohopay}/<harness>/terminal_id.removed-$(date +%s)"
   ```

   It is not a secret and not the key. Touch nothing else: the old key file stays where it is. If the `mv` fails (for example the file is missing), stop and report the error; do not retry with other paths or flags.
2. Run `terminal id --harness <harness>` again. It must print a **different** id. If it prints the same one, stop and report it.
3. Onboard with the new id from the start (`SKILL.md` step 1), including `key generate`, key registration and `authorize_agent`.

Do this once. If the new terminal also reads `AGENT_REMOVED`, stop and tell the borrower.

### If the signer refuses (stop; never "fix" the key store, except the one `TERMINAL_MISMATCH` case below)

Surface the signer's error **code** and stop. The same holds for the resolver stops above (`SIGNER_KEYGEN_REQUIRES_LOCAL`, `SIGNER_KEYGEN_UNSUPPORTED`, `SIGNER_UNRESOLVED`): **name the code verbatim** in the final message to the operator — the exact token, never only a paraphrase. Never delete, move, rename, or edit `secret.json` (the one exception is the operator-approved `TERMINAL_MISMATCH` case in the table below); never edit the signer config or set `SOHOPAY_SIGNER_KEY_ROOTS`.

| Code | Action |
|------|--------|
| `CROSS_BORROWER_KEY` | A key for a different borrower exists at the path. Stop and surface — never delete/move/rename the key file |
| `TERMINAL_MISMATCH` | The key is bound to another terminal, or `--terminal` and the input `terminal_id` differ. Stop and surface — no destructive "fix" on your own. One path with the operator's say-so: the key was generated under a terminal id that is not the registered one, it was never registered (`get_context` still lists `REGISTER_AGENT_WORKLOAD_KEY`), and no other borrower is involved. Name the two terminal ids, say that removing the mis-bound key file and generating a new key for the registered terminal is the fix, ask once, and do nothing until the operator says yes |
| `KEY_INTEGRITY_FAILED` | Stored public ≠ derived. Stop and **escalate to the human as possible tampering** |
| `KEY_PATH_INVALID` | If the message says `cannot create` and you ran the command inside a sandbox, the sandbox blocked the key folder: ask for permission and run the same command once outside the sandbox. Any other case: stop and surface. Either way, never edit the signer config (`~/.config/sohopay-signer/config.json`) and never set `SOHOPAY_SIGNER_KEY_ROOTS` to widen roots |
| `KEY_PERSIST_FAILED` | Surface the I/O failure; do not retry blindly |
| `MALFORMED_INPUT` | Fix the call shape (e.g. a wrongly client-supplied `nonce`/`iat`) and retry correctly |
| `INVALID_HARNESS` | `terminal id` got a harness outside its list. Stop and surface — never invent a harness name |
| `INLINE_KEY_REJECTED` | Not a stop: re-run the **same** command once, as its own Bash call, with `--terminal <terminal_id>` (as `{SKILLS_BASE}/x402-credit-pay.md#hosted-reference-signer` shows it); **never** retry with an inline key |

Registering the key does **not** authorize spending. Immediately follow `{SKILLS_BASE}/authorize-agent.md` — do not wait for a payRequest or a `prepare_x402_payment` 403. Pay-time `AGENT_AUTHORIZATION_REQUIRED` is recovery only. Voucher signing after `VOUCHER_ISSUED`: `{SKILLS_BASE}/x402-credit-pay.md`.

