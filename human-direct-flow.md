<!-- SKILLS_BASE: set to the base URL serving these docs.
     Dev:  https://raw.githubusercontent.com/sohopay/skills/main
     Prod: https://agents.sohopay.ai/skills/v1
     SKILLS_HOST (CDN origin): https://agents.sohopay.ai
     Fetch order: local sticky → {SKILLS_BASE} → GitHub raw last-resort.
     Publish rewrites SKILLS_BASE to Prod and {SKILLS_HOST} to the origin. -->
<!-- Generated from plugins/sohopay/skills — do not hand-edit this file. Run npm run generate:hosted -->
SKILLS_BASE = https://raw.githubusercontent.com/sohopay/skills/main

# Skill: SohoPay Human-Direct Flow

**Substitute SKILLS_BASE into every fetch URL below** — replace `{SKILLS_BASE}` with the value on the line above before running any `curl`.

Execute the next checklist item only. Do not plan. **Before:** MCP connected (`{SKILLS_BASE}/mcp-connect.md`).

**Global failure rule:** If any fetch fails (non-2xx status, HTML content, or empty body), STOP. Do not improvise. Report the exact failed URL to the operator.

On a server advertising catalog v8+, open with `get_context` (`borrower_id` + credit + authorization + next step in one call — `{SKILLS_BASE}/bootstrap.md`); on v7 open with `whoami`. `whoami` usually omits `borrower_id` — use `principal_id`. `wallet: null` is normal — `get_borrower_status`. `SESSION_GATE_SKIPPED_NO_SESSION` is expected.

Wherever this file says to relay `hub.open_url`, also open it in the browser when you can ("Browser consent and handoff pages" in `{SKILLS_BASE}/setup.md`), without polling (on the borrower portal approval page, also wait as **sohopay-authorize-agent** "Portal approval page" says).

Load a sibling **only when that step is next**:

- [ ] Onboarding until `purchasing_power.can_pay` is true — **sohopay-onboard** (`{SKILLS_BASE}/borrower-onboard.md`), then **sohopay-authorize-agent** in that same turn (hub-mode grant: on the borrower portal approval page, wait and continue as **sohopay-authorize-agent** "Portal approval page" says; on the setup page, wait for the borrower to say they approved). A missing handle does not block `can_pay`, but the borrower is not fully onboarded without one. A connect-and-authorize only request stops at the ACTIVE grant (**sohopay-onboard** "Connect-and-authorize only")
- [ ] Send credit to an `@handle` — **sohopay-a2a-transfer** (`{SKILLS_BASE}/a2a-transfer.md`), after `can_pay`
- [ ] HTTP 402 — **sohopay-x402** (`{SKILLS_BASE}/x402-credit-pay.md`)
- [ ] `AGENT_AUTHORIZATION_REQUIRED` — recovery only — **sohopay-authorize-agent** (`{SKILLS_BASE}/authorize-agent.md`)
- [ ] Repay / pay back SohoPay credit — **sohopay-repay** (`{SKILLS_BASE}/repay.md`)
- [ ] Non-x402 spend / first-time merchant detail — **sohopay-spend** (`{SKILLS_BASE}/spend-and-pay.md`)
- [ ] Poll `get_settlement_status` by **`settlement_id`** until terminal (~5s `l2_confirmations`)

```text
get_context (v8+) or whoami (v7)
  → register_borrower (store operational_agent_id + terminal_id)
  → register_agent_workload_key (even with no wallet; VERIFY_IDENTITY and COMPLETE_PROFILE do not delay this)
  → request_borrower_token (credit:facility:accept and handle:claim; no chat question)
  → authorize_agent (consent_url: open it, poll until ACTIVE; status DRAFT: relay summary + hub.open_url; portal approval page: wait for DONE as sohopay-authorize-agent says; setup page: no poll, ACTIVE = get_context hub.step DONE after the borrower says they approved)
  → repeat get_context, one current blocker (claim a listed CLAIM_HANDLE before ending any turn; connect-and-authorize only: stop at the ACTIVE grant instead):
       VERIFY_IDENTITY first (report; relay hub.open_url when non-null, else relay the under-review message verbatim when get_context includes it and give no link; no tool; no identity details in chat; end the turn)
       COMPLETE_PROFILE next (report; no link; no wallet or bank; end the turn)
       CONNECT_WALLET + CONNECT_BANK: ask once, start_browser_handoff with that action
       PROVE_WALLET + CONNECT_BANK: proof, or action CONNECT_BANK (never CONNECT_WALLET)
       REVIEW_AND_ACCEPT_FACILITY: review_facility_offer
       no agent-actionable step (EVALUATE_CREDIT, REVIEW_CREDIT_OFFER, REPAYMENT_METHOD_REQUIRED, IN_REVIEW, INELIGIBLE): report onboarded but not spend-ready; end the turn; do not poll
       CLAIM_HANDLE: claim a confirmed handle (does not block can_pay)
  → borrower says "continue my SohoPay setup" (the setup page's line): get_context again, do a listed registration step, then route on the step (hub.step, or top-level step in the status form) and next_actions as sohopay-onboard says (the line is not an approval and not a reason to propose a grant; relay hub.open_url only for the steps it lists, and give that one link only)
  → stop when purchasing_power.can_pay is true; report available credit; do not start a payment
  → prepare_x402_payment only when the operator is paying
```

Call `request_borrower_token` with no chat prompt during onboarding. On a later pay, do not call `whoami` to decide a refresh. Re-request only when this chat has no successful token newer than 12 minutes. **payRequest** = consent for the x402 fast path. Skip `whoami` on that warm path. If the grant is already ACTIVE, do not re-run `authorize_agent`. Do not fall back to custodial `sign_transaction` on `VOUCHER_ISSUED` / `CUSTODIAL_SIGNING_DISABLED`.
