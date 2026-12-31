# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this repo is

`sohopay/skills` is the **canonical source for SohoPay agent skills** — Agent Skills folders (`SKILL.md` + optional `references/`) that teach AI coding agents how to integrate with the SohoPay MCP gateway and x402 credit settlement. It is a content + tooling repo, **not an application**. Executable code is zero-dependency Node ESM scripts that validate, generate hosted `*.md`, and generate `llms-full.txt`.

Delivery is via curl bootstrap (`curl -fsSL …/setup.md`) and the open skills registry (`npx skills add sohopay/skills -g`). The MCP server is the runtime — this repo intentionally ships **no CLI**.

## Commands

```bash
npm run build               # generate:hosted + generate:llms-full
npm run validate            # scripts/validate-skills.mjs — CI guardrails (see below)
npm run generate:hosted     # skill dirs → root *.md + index.json
npm run generate:llms-full  # scripts/generate-llms-full.mjs — rebuild llms-full.txt
bash scripts/verify-bootstrap.sh   # full E2E: generate + validate + registry list + optional hosted URL probe
```

Requires Node `>=22`.

## Architecture: how a skill flows through the system

The system has one source of truth (`plugins/sohopay/skills/<sohopay-*>/SKILL.md`) that drives everything downstream:

1. **Registry skill directories** under `plugins/sohopay/skills/` — each folder is an [Agent Skill](https://agentskills.io/specification) (`name` must match the directory). `metadata.hosted_name` is the stable hosted filename (`setup`, `spend-and-pay`, `authorize-agent`, …). `sohopay-integrate` is a compatibility router only (no hosted file).
2. **`npm run generate:hosted`** writes root `<hosted_name>.md` (curl bootstrap) and `.well-known/agent-skills/index.json` (descriptions copied from frontmatter). **Never hand-edit** those outputs.
3. **`llms-full.txt`** concatenates hosted bodies in index order — **CI-generated, never hand-edit**. Do not tell agents to fetch it by default.
4. On push to `develop`, `.github/workflows/deploy.yml` syncs `.well-known/` and skill files under **`/skills/v1/`** to S3 + CloudFront (`agents.sohopay.ai`). `main` does not publish. The CDK stack is `infra/` (`AgentsSkillsAiStack`). First-time AWS bootstrap: `infra/MANUAL-BOOTSTRAP.md`.

Sibling pointers in `SKILL.md` use `{SKILL:sohopay-onboard}`; the generator rewrites them to `{SKILLS_BASE}/borrower-onboard.md`. Load `references/*.md` only when the skill says to.

### Prod vs staging docs

- **Canonical:** `setup.md`, `mcp-connect.md` — environment table with `{API_BASE}`, `{MCP_URL}`, `{MCP_ORIGIN}`, `{MCP_SERVER_ID}`.
- **Env-preset stubs:** `setup-staging.md`, `mcp-connect-staging.md` — pin staging values and chain to the canonical doc via `{SKILLS_BASE}/…`. Keep stub names for stable URLs.

### Adding or renaming a skill (the critical path)

1. Create `plugins/sohopay/skills/sohopay-<id>/SKILL.md` with YAML `name` matching the directory, `description` (what + **Use when**, ≤1024 chars), and `metadata.hosted_name` / `title`.
2. Add the directory to `HOSTED_SKILL_DIRS` in `scripts/lib/skills.mjs` (unless it is registry-only like `sohopay-integrate`).
3. Add the skill to the `sohopay-integrate` router table. Add `evals/sohopay-<id>/trigger-queries.json`.
4. Run `npm run build` and `npm run validate`.

## Validation constraints (what CI will block)

`scripts/validate-skills.mjs` fails the build on any of these, so respect them while editing skill Markdown:

- **No localhost / loopback**: `localhost`, `127.0.0.1`, `0.0.0.0` (use `{MERCHANT_BASE_URL}` etc.).
- **No secret-like patterns**: `sk-…` keys, `AKIA…` AWS IDs, PEM private-key headers, `x-soho-service-token:` values.
- **All Markdown links must be absolute** unless they point at `github.com/sohopay` or use `{SKILLS_BASE}` / `{SKILLS_HOST}`.
- **No hardcoded `agents.sohopay.ai`** outside the SKILLS_BASE HTML comment header — use `{SKILLS_BASE}` (skill files) or `{SKILLS_HOST}` (CDN origin / well-known index). Publish rewrites `SKILLS_BASE` to the CDN and `{SKILLS_HOST}` to the origin.
- **curl must use `-f`** (prefer `curl -fsSL`); never `curl -sL`.
- **`index.json` ⇄ file pairing**: every `url` must be the `/skills/v1/<name>.md` form, and every `<name>.md` must exist.
- **`setup.md` safety scaffolding**: global failure rule, a STOP before non-payRequest payment, no chat STOP before `request_borrower_token`, "Report to the operator".
- **Env-preset stubs** must declare STAGING and link `{SKILLS_BASE}/setup.md` or `{SKILLS_BASE}/mcp-connect.md`.
- **Bundle drift**: `plugins/sohopay/skills/sohopay-integrate/docs/` must not exist (sibling `SKILL.md` folders replaced the mirror).
- **Frontmatter**: `name` matches directory; `description` 1–1024 chars and includes “Use when”; `SKILL.md` body ≤500 lines.
- **Relative links** allowed in skill dirs (`references/…`, `{SKILL:…}`); hosted generated files still require absolute / `{SKILLS_BASE}` / `#` anchors.

## Conventions that are locked

- **Hosted hostname is `sohopay.ai`, never `sohopay.com`.** Canonical endpoints: `docs/endpoints.md`.
- **Registry skill ID is brand-prefixed** (`sohopay-integrate`); hosted files keep generic workflow names.
- Naming conventions table lives in `docs/PLAN.md`; registry notes in `docs/registry.md`.

## SohoPay domain rules to preserve in skill content

1. `borrowerId` is a UUID — never use a wallet address as primary identity. On a server advertising tool-catalog v8+, prefer `get_context` (returns `borrower_id` + credit + authorization + one next step in one call; `get_context.borrower_id` needs no `principal_id` fallback). On v7 servers and for the human-direct path, `whoami` often omits `borrower_id`; resolve it as `whoami.borrower_id ?? whoami.principal_id` (human-direct only — in delegated sessions `principal_id` is the agent, not the credit owner) and read state with `get_borrower_status`. `get_context` is descriptive — `prepare_x402_payment` revalidates and is authoritative.
2. Never hold borrower private keys — the MCP transport carries signatures only.
3. Idempotency: `Idempotency-Key` **or** tool arg `idempotency_key` (required for Cursor/ChatGPT) on write tools.
4. The borrower token from `request_borrower_token` is short-lived (staging 15 min) and is **not** the auto-refreshed OAuth transport token. Track `token_requested_at` + `expires_in`; re-request when older than 12 minutes. Do **not** use `whoami.scopes` as a refresh signal. Skip `authorization-context` on the warm x402 path.
5. x402: HTTP 402 merchant URLs **must** use **merchant-as-settler** via `prepare_x402_payment` (preferred) or the V1 multi-step path — never `execute_payment` or `create_agent_session` on human-direct; on 202 retry the same header; borrower-direct is `/api/v2/x402`; legacy `/api/v1/x402/v2` sunsets 2027-02-10.
6. **Protocol V2** — during **onboarding** (not first pay): `register_borrower` (store `operational_agent_id` + `terminal_id`) → Ed25519 keygen + `register_agent_workload_key` immediately, even with no wallet and even when `VERIFY_IDENTITY` or `COMPLETE_PROFILE` is listed → `request_borrower_token` (include `credit:facility:accept` and `handle:claim`; no chat question before this call) → `authorize_agent` (open the passkey consent page; poll until ACTIVE; within-threshold grants need no wallet, above-threshold grants also need an EOA signature) → then only the current blocker. `VERIFY_IDENTITY` is first in that loop: relay `hub.open_url` when it is non-null and wait for it, call no other tool, never ask for identity details in chat, and end the turn when there is no link. `COMPLETE_PROFILE` is next, ahead of any wallet or bank step: report it, invent no link, and end the turn. Then `CONNECT_WALLET` / `CONNECT_BANK` with `start_browser_handoff` `action`, wallet proof when `PROVE_WALLET`, and `review_facility_offer` for `REVIEW_AND_ACCEPT_FACILITY`. When no agent-actionable step is left (`EVALUATE_CREDIT`, `REVIEW_CREDIT_OFFER`, `REPAYMENT_METHOD_REQUIRED`, `IN_REVIEW`, `INELIGIBLE`), report onboarded but not spend-ready and end the turn. Do not poll. Claim a listed `CLAIM_HANDLE` before ending any of those turns; it does not block `can_pay`, but the borrower is not fully onboarded without one. Stop when `can_pay` is true, report available credit, and do not start a payment. Before approval (the setup page is on and `get_context` returns the status form: `borrower_id`, `operational_agent_id`, `step`, `hub.open_url`, `reauthorize`, `next_actions`) the chain is shorter: no `register_borrower` (SohoPay registers the terminal itself), no `whoami` and no `request_borrower_token` (both refused until the borrower approves); `register_agent_workload_key` with the form's `borrower_id` → `authorize_agent` with the form's `operational_agent_id` → relay `hub.open_url`, then wait and carry on ("Waiting for the borrower" in the onboarding-context reference: `get_context` every 15 seconds for up to 15 minutes). Neither id is ever guessed or asked for in chat; a status form without `borrower_id` is a stop-and-report. When the borrower says "continue my SohoPay setup" (the fixed line the setup page gives them), call `get_context` and continue from what it lists, routing on the step (`hub.step`, or top-level `step` in the status form) and never on a field `get_context` does not return; the line is not an approval and not a reason to propose a grant; `get_context` is the only source of the setup page link. Later `prepare_x402_payment` may return `VOUCHER_ISSUED` → agent signs voucher / `PAYMENT-SIGNATURE`. On `X402_AGENT_KEY_NOT_REGISTERED` / `AGENT_AUTHORIZATION_REQUIRED`, onboard was skipped — recover in that same turn, then retry the same idempotency key. Do not fall back to custodial `sign_transaction` under V2 (`CUSTODIAL_SIGNING_DISABLED`). Details: `borrower-onboard.md`, `x402-credit-pay.md` § Recovery if onboard was skipped. See [sohopay-mcp-server#94](https://github.com/sohopay/sohopay-mcp-server/issues/94), [sohopay-backend#1144](https://github.com/sohopay/sohopay-backend/issues/1144), [skills#43](https://github.com/sohopay/skills/issues/43).
7. V1 custodial signing: `get_signing_status.signature` is `intentSig`; pass `policy_decision_id` into `sign_transaction` for orderRef binding (`spend_intent_id` is not accepted there). `sign_transaction.payload` must be a JSON object (`{}` ok, never a string); its `payment_intent` echo supplies the `X-PAYMENT` wire fields.
8. Poll settlement by **`settlement_id`** (not `payment_id`). Confirmation is **`l2_confirmations`** (~5s typical after receipt, P95 under 30s); `available_credit` updates only after `CONFIRMED`.
9. `Mcp-Session-Id` ≠ SohoPay `session_id` / `x-session-id`.
10. **The agent installs the pinned signer and continues.** When `sohopay-signer` is missing or older than `0.4.0`, run `npm i -g @sohopay/agent-signer@0.4.0` and keep going. Do not stop and wait for the operator. Do not set `$SOHOPAY_SIGNER`. Run exactly that command: never use `sudo`, never change the npm prefix, registry or auth, and never install from another source. Stop with `SIGNER_KEYGEN_REQUIRES_LOCAL` if that install fails for any reason. ChatGPT skips the local signer. `install.sh` may also install the pin. Hosted MCP and skill docs need no local MCP server.
11. **First-time merchant** — `RISK_FIRST_TIME_MERCHANT` is once-per-merchant operator consent ("please accept first-time spend for this merchant"); after they accept, complete later x402 pays to that merchant with **no** further operator questions (including `request_borrower_token` refresh, signing, payment-header retry). Signing-time `evaluate_spend_policy` keys merchant UUID; settle-time facilitator `/settle` keys PaymentIntent bytes32 `merchantId`. Signing ALLOW can still DENY at settle; after consent mint a new spend/sign/`X-PAYMENT` without re-asking, do not replay a cached 403. `SESSION_GATE_SKIPPED_NO_SESSION` is expected on human-direct.

## Tool descriptions vs skills (ownership)

| Layer | Owns | Lives in |
|-------|------|----------|
| MCP tool `description` + schema `.describe()` | Call-time invariants (XOR fields, required IDs, TTL, poll keys) | `sohopay-mcp-server` |
| MCP initialize `instructions` | Short pointer to fetch skills for multi-step / money flows | `sohopay-mcp-server` (`agent-guidance.ts`) |
| Skills (this repo) | Workflows, harness setup, consent STOP gates, ordering | `plugins/sohopay/skills/*/SKILL.md` |

When you document a new agent trap in a skill, update the matching MCP tool description (see `sohopay-mcp-server/docs/PROTOCOL_TOOL_IMPACT.md` cascade). Do not paste full skill bodies into tool descriptions.
