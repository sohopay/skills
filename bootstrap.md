<!-- SKILLS_BASE: set to the base URL serving these docs.
     Dev:  https://raw.githubusercontent.com/sohopay/skills/main
     Prod: https://agents.sohopay.ai/skills/v1
     SKILLS_HOST (CDN origin): https://agents.sohopay.ai
     Fetch order: local sticky → {SKILLS_BASE} → GitHub raw last-resort.
     Publish rewrites SKILLS_BASE to Prod and {SKILLS_HOST} to the origin. -->
<!-- Generated from plugins/sohopay/skills — do not hand-edit this file. Run npm run generate:hosted -->
SKILLS_BASE = https://raw.githubusercontent.com/sohopay/skills/main

# Skill: SohoPay Agent Bootstrap

**Substitute SKILLS_BASE into every fetch URL below** — replace `{SKILLS_BASE}` with the value on the line above before running any `curl`.

**Availability:** requires a server advertising tool-catalog **v8+**. On v7 servers use `whoami` (resolve `borrower_id = whoami.borrower_id ?? whoami.principal_id`) + `get_borrower_status`.

**Boundary.** This skill orients an already-connected, authenticated session — *what is my state and which flow next*. It does **not** connect or onboard: getting connected is `{SKILLS_BASE}/mcp-connect.md` / `{SKILLS_BASE}/setup.md`; borrower onboarding steps are `{SKILLS_BASE}/borrower-onboard.md`.

### Cold-start sequence
1. Connect / authenticate → `{SKILLS_BASE}/mcp-connect.md` (setup presets: `{SKILLS_BASE}/setup.md`).
2. If not yet onboarded — identity + onboarding state → `{SKILLS_BASE}/borrower-onboard.md`.
3. **Orient in one call → `get_context`** (v8+; a local harness passes the `terminal_id` from `terminal id --harness`, see `{SKILLS_BASE}/borrower-onboard.md` step 0): returns `borrower_id`, credit headroom, authorization, and `next_actions` hints. On v7: `whoami` + `get_borrower_status`.
4. Route using **Routing** below — branch on the first blocking `next_actions` entry, scan the full array for `HANDLE_CLAIM_REQUIRED` and the bank-repayment reason codes, and treat every `FINANCIAL_SOURCE_REQUIRED` entry as an alternative. Do not re-derive the next step from raw balances/statuses; `get_context` already decided it.

### Routing
`get_context` returns `next_actions` with any blocking borrower step first (if any), then `PAY` when spending is available, then `AWAIT_REPAYMENT`, then other hints. If **any** entry has `reason_code: FINANCIAL_SOURCE_REQUIRED`, take the source choice below first — it may sit behind `PROVE_WALLET` (`WALLET_PROOF_REQUIRED`) at `[0]`. Otherwise branch on `next_actions[0]`: its `reason_code`, `actor`, and `handoff_required` tell you the move and whether the borrower is needed.

The workload key, borrower token, and ACTIVE grant come immediately after `register_borrower`, even when `VERIFY_IDENTITY` or `COMPLETE_PROFILE` is listed. Inside the blocker loop, `VERIFY_IDENTITY` is first, then `COMPLETE_PROFILE`, both ahead of any wallet or bank step: report the step, invent no link, and end the turn unless you gave the setup page link (then wait, see below). For `VERIFY_IDENTITY`, relay `hub.open_url` when it is non-null, relay the identity-under-review `message` verbatim when `get_context` includes it and there is no link, call no tool, and never ask for identity details in chat. Do not poll. Before ending any turn in that loop, claim a handle when `HANDLE_CLAIM_REQUIRED` is listed.

Wherever this file says to relay `hub.open_url`, also open it in the browser when you can ("Browser consent and handoff pages" in `{SKILLS_BASE}/setup.md`), then wait and carry on by the rules under "Waiting for the borrower" in the onboarding-context reference of `{SKILLS_BASE}/borrower-onboard.md`.

**Status form.** An agent the borrower has not approved yet gets the status form from `get_context`: `borrower_id`, `operational_agent_id`, `step`, `hub.open_url`, `reauthorize` and `next_actions`, with no `authorization`, `credit` or `purchasing_power`. That is not "no credit" and not an error. `whoami` and `request_borrower_token` are refused until approval, so route straight to `{SKILLS_BASE}/borrower-onboard.md` "Before approval": the workload key with the form's `borrower_id`, then `authorize_agent` with its `operational_agent_id`, then the setup page link.

When the borrower says "continue my SohoPay setup" (the line the SohoPay setup page gives them, any letter case), call `get_context` and route from it as above: do a listed registration step now, then follow the step (`hub.step`, or top-level `step` in the status form an agent without an ACTIVE grant gets) and `next_actions`. The line is not an approval and not a reason to propose a grant. A non-null `hub.open_url` alone is not a reason to relay it: relay it for the steps the borrower does on the setup page, as `{SKILLS_BASE}/borrower-onboard.md` lists them, and give that one link only (no `start_browser_handoff` or `review_facility_offer` for the same step). Details: `{SKILLS_BASE}/borrower-onboard.md`.

**`FINANCIAL_SOURCE_REQUIRED`.** Every entry with that reason is an alternative source. A connect-and-authorize only request does not take this step unless asked (**sohopay-onboard** "Connect-and-authorize only"). After the key and the ACTIVE grant, and only when neither `VERIFY_IDENTITY` nor `COMPLETE_PROFILE` is listed, ask the borrower wallet or bank once, then: `CONNECT_WALLET` + `CONNECT_BANK` (no wallet) → `start_browser_handoff` with the chosen `action` and a fresh idempotency key; `PROVE_WALLET` + `CONNECT_BANK` (wallet registered, proof missing) → wallet means the proof (`request_signature_challenge` then `submit_signature`, no link), bank means `start_browser_handoff` with `action: CONNECT_BANK`. Never send `CONNECT_WALLET` while `PROVE_WALLET` is listed. Open `open_url` verbatim, then poll `get_context` every 5s for up to 15 minutes until the connect step clears — do not ask the borrower to type "done". Not a stop: a `CONNECT_BANK` listed next to `EVALUATE_CREDIT` is optional evidence for a borrower who already has a source. `EVALUATE_CREDIT`, `REVIEW_CREDIT_OFFER`, `REPAYMENT_METHOD_REQUIRED`, `IN_REVIEW`, and `INELIGIBLE` are not agent-actionable: report onboarded but not spend-ready and end the turn. Do not poll. `REVIEW_AND_ACCEPT_FACILITY` calls `review_facility_offer`. Stop when `purchasing_power.can_pay` is true, report available credit, and do not start a payment. Details: `{SKILLS_BASE}/borrower-onboard.md` step 5.

| `next_actions[0].reason_code` | `actor` · handoff | Meaning | Go to |
|-------------------------------|-------------------|---------|-------|
| `BORROWER_REGISTRATION_REQUIRED` | BORROWER · yes | Borrower not registered | `{SKILLS_BASE}/borrower-onboard.md` |
| `FACILITY_OFFER_ACCEPTANCE_REQUIRED` | BORROWER · yes | Facility offer is ready — `REVIEW_AND_ACCEPT_FACILITY` calls `review_facility_offer` | `{SKILLS_BASE}/borrower-onboard.md` |
| `FINANCIAL_SOURCE_REQUIRED` | BORROWER · yes | No verified source — `CONNECT_WALLET` / `CONNECT_BANK` are alternatives (see above) | `{SKILLS_BASE}/borrower-onboard.md` step 5 |
| `WALLET_PROOF_REQUIRED` | BORROWER · yes | `PROVE_WALLET`: wallet registered, proof missing. With `CONNECT_BANK` listed, ask wallet or bank first | `{SKILLS_BASE}/borrower-onboard.md` step 5 |
| `AGENT_AUTHORIZATION_REQUIRED` | BORROWER · yes | No ACTIVE agent grant | `{SKILLS_BASE}/authorize-agent.md` |
| `HANDLE_CLAIM_REQUIRED` | BORROWER · yes | No @handle — required onboarding gate (usually **not** `[0]`; emitted last — see note below); borrower picks/confirms, then `claim_handle`. Does not block `can_pay` | `{SKILLS_BASE}/borrower-onboard.md` step 6 (claim path); tool contract `{SKILLS_BASE}/handle.md` |
| `SPENDING_AVAILABLE` (`can_pay: true`) | AGENT · no | Spending available — pick the pay flow by context | HTTP 402 merchant → `{SKILLS_BASE}/x402-credit-pay.md`; non-x402 spend/sign → `{SKILLS_BASE}/spend-and-pay.md`; operate (human-direct default) → `{SKILLS_BASE}/human-direct-flow.md` |
| `REPAYMENT_IN_FLIGHT` | AGENT · no | A repayment is confirming | `{SKILLS_BASE}/repay.md` (monitor) |
| `BANK_REPAYMENT_AVAILABLE` | BORROWER · no link | `REPAY_FROM_BANK`. Report it to the borrower | **Bank repayment** below |
| `BANK_AUTOPAY_AVAILABLE` | BORROWER · no link | `SET_UP_AUTOPAY`. Report it to the borrower | **Bank repayment** below |
| `BANK_AUTOPAY_PAUSED` | BORROWER · no link | `REAUTHORIZE_BANK_DEBIT`. Report it to the borrower. Replaces `SET_UP_AUTOPAY` | **Bank repayment** below |
| `BANK_RETURN_OBLIGATION_OPEN` | BORROWER · no link | `REPAY_RETURNED_AMOUNT`. Report it to the borrower | **Bank repayment** below |
| `REPAYMENT_STATEMENT_DUE` | BORROWER · no link | `REPAY_STATEMENT`. Report it to the borrower | **Statement repayment** below |
| `REPAYMENT_OVERDUE` | BORROWER · no link | `REPAY_OVERDUE`. Report it to the borrower | **Statement repayment** below |

**Bank repayment.** These four appear only while the bank rail is on. Each is `actor: BORROWER`, `handoff_required: false`, with no `tool` and no `handoff_type`. The backend returns no `open_url`. `handoff_required: false` means there is no browser handoff, not that you perform the debit. Report the action to the borrower and tell them to open the SohoPay portal themselves (give no link), then carry on with any `AGENT` action listed alongside it, such as `PAY`. Do not call `start_browser_handoff`, invent a URL, or ask for a legal name, date of birth, account number, or routing number. Do not open `{SKILLS_BASE}/repay.md` for them: that skill is a wallet repayment. There is no debit tool and no `repayment:bank:execute`. The borrower completes the debit on the SohoPay portal.

| Action | Reason code | When |
| --- | --- | --- |
| `REPAY_FROM_BANK` | `BANK_REPAYMENT_AVAILABLE` | Debit consent is ready and on-chain debt, rounded down to the cent, is at least $0.01 |
| `SET_UP_AUTOPAY` | `BANK_AUTOPAY_AVAILABLE` | Debit consent is ready, there is no active autopay, and autopay is not paused |
| `REAUTHORIZE_BANK_DEBIT` | `BANK_AUTOPAY_PAUSED` | Autopay is paused. This replaces `SET_UP_AUTOPAY` |
| `REPAY_RETURNED_AMOUNT` | `BANK_RETURN_OBLIGATION_OPEN` | A return obligation is open. It is separate off-chain debt. Do not increase `outstandingDebt` |

`unapplied_bank_credit`, when present, is a string in 6-decimal USDC base units (`"10000000"` is $10.00; convert before you say it). It is settled bank money the facility debt could not absorb. Report it. It is not spendable credit, not a reason to skip a payment, and not something you apply on chain. It is omitted when the rail is off or there is no surplus. Scan the full `next_actions` array: these can sit beside `PAY`.

**Statement repayment.** While the repayment due-date flag is on, `get_context` may list these. Each is `actor: BORROWER`, `handoff_required: false`, with no `tool` and no `handoff_type`. The backend returns no `open_url`. Report the action to the borrower and stop inventing a browser handoff, URL, or new repayment tool. These actions never start a repayment on their own: open `{SKILLS_BASE}/repay.md` only if the borrower asks you to repay. A confirmed wallet repayment is applied to open statements oldest first, so it does clear a due statement. When `repayment` carries optional `next_due_at`, `amount_due`, `overdue`, or `grace_ends_at`, mention those values (convert `amount_due` from 6-decimal USDC base units; the repayment quote's `amount_due` is already a USD decimal before you say it). Scan the full `next_actions` array: these can sit beside `PAY` or bank-repayment actions.

| Action | Reason code | When |
| --- | --- | --- |
| `REPAY_STATEMENT` | `REPAYMENT_STATEMENT_DUE` | A facility statement is open and due |
| `REPAY_OVERDUE` | `REPAYMENT_OVERDUE` | A facility statement is past grace / overdue |

**`HANDLE_CLAIM_REQUIRED` when it is not `[0]`.** The backend may list `SPENDING_AVAILABLE` (or another AGENT step) before `HANDLE_CLAIM_REQUIRED` when the borrower can pay but has no @handle. After you act on `next_actions[0]`, scan the full array: any entry with `reason_code: HANDLE_CLAIM_REQUIRED` (`action: CLAIM_HANDLE`, `tool: claim_handle`) means onboarding is **incomplete** until a handle is claimed — hand off to the borrower via `{SKILLS_BASE}/borrower-onboard.md` step 6 (or `{SKILLS_BASE}/handle.md` for claim mechanics). Do not report the borrower as fully onboarded while that entry is present.

**`handoff_required: true` → stop and hand off.** The step needs the borrower's signature/decision (`actor: BORROWER`); surface it to the borrower and do not attempt it as the agent. `actor: AGENT` steps you perform yourself. For a delegated session, continue in `{SKILLS_BASE}/agent-session.md`.

> v8 may emit a blocking step plus `PAY`, `AWAIT_REPAYMENT`, `A2A_RECEIVED`, the bank-repayment and statement-repayment actions above, and `HANDLE_CLAIM_REQUIRED` (last when the borrower has no handle). Source steps (`FINANCIAL_SOURCE_REQUIRED`) may both be listed. `REPAYMENT_IN_FLIGHT` is reserved on some deployments. If `next_actions` is empty and `can_pay` is false, resolve the blocker shown in `authorization` (frozen / suspended / compliance) before retrying. Exception: when `credit` is `null` there is no credit account yet, not a blocker (see below).

### get_context essentials
`get_context` is one backend-backed call returning `borrower_id` **directly**, plus credit, authorization, and `next_actions` hints. It replaces the `whoami` → `get_borrower_status` dance on v8+. `credit` and `repayment` are `null` when the borrower has no credit account yet: say there is no credit line yet and follow `next_actions` (if it is empty, there is nothing to do yet; say so). Never report it as a zero credit limit or credit balance. Received A2A credit is separate: report `a2a_transfers.available` when it is above zero, even with no credit line (not spendable until a credit account exists). Sender A2A debt may appear as `credit.a2a_debt_owed`. `unapplied_bank_credit` (6-decimal base units, so `"10000000"` is $10.00) is also separate from spendable credit: report it when present, and do not spend it or skip a payment because of it.

**When to call:** at session start, and after onboarding, credit activation, authorization, a material payment, a repayment, or an authorization error. Not before every trivial read.

**Invariant — descriptive only.** `prepare_x402_payment` revalidates and is authoritative. Never skip a payment attempt, or assume success, because `can_pay` was true.

**Identity.** Use the `borrower_id` `get_context` returns. Do **not** substitute `principal_id` for `borrower_id`.

| Tool | Use when |
|------|----------|
| `whoami` | JWT claims only; v7 servers or a thin identity check |
| `get_context` | v8+ — **prefer**: identity + credit + authorization + next step |
| `get_session_context` | Delegated-session detail — only if the host lists it |
| `authorization-context` | Grant limits behind a specific denial |
