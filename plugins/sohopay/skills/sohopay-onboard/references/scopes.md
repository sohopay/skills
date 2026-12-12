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

**`agent:status` (before approval).** Until the borrower approves this agent in the SohoPay setup page, its sign-in holds only `agent:status`. That scope reaches five tools: `get_context` (status form), `register_agent_workload_key`, `authorize_agent`, and `register_borrower` / `register_terminal` (which `get_context` already runs for you, so do not call them). Every other tool is refused, `whoami` and `request_borrower_token` included. It is not requested and cannot be widened by asking for scopes; the borrower's approval replaces it. `{SKILL:sohopay-onboard}` "Before approval".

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
| `check_handle_availability` | Check a candidate @handle before claiming (read, scope `handle:claim`) — [references/handle-claim.md](references/handle-claim.md) |
| `claim_handle` | Claim the borrower's own @handle (write, scope `handle:claim`, `idempotency_key`) — [references/handle-claim.md](references/handle-claim.md) |
