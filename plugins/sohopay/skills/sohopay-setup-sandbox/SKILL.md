---
name: sohopay-setup-sandbox
description: >
  Connect to SohoPay Sandbox MCP in read-only mode (session:read) and verify one get_context read for an existing borrower. Use when connecting to sandbox.mcp.sohopay.xyz or sandbox read-only verification - not for production, staging, or spending onboarding.
license: Apache-2.0
metadata:
  hosted_name: setup-sandbox
  title: SohoPay Agent Setup (Sandbox Read-Only)
  version: "1.0"
---

**Environment: SANDBOX (READ-ONLY).** Do not register production (`https://mcp.sohopay.xyz`) or staging (`https://staging.mcp.sohopay.xyz/mcp`) on this path, and do not mix environments.

| | Sandbox (Read-Only) |
|--|---------------------|
| Authorization server / API | `https://sandbox.api.sohopay.xyz` |
| MCP server URL | `https://sandbox.mcp.sohopay.xyz/mcp` |
| MCP origin | `https://sandbox.mcp.sohopay.xyz` |
| Server id | `sohopay-sandbox` |
| Initial OAuth scope | `session:read` |
| Permitted read-only tools | `get_context`, `whoami` |

**Global failure rule:** If any fetch fails (non-2xx status, HTML content, or empty body), STOP. Do not improvise. Report the exact failed URL to the operator.

**Expected OAuth discovery behavior:** An unauthenticated `GET` or `POST` to `https://sandbox.mcp.sohopay.xyz/mcp` returns HTTP `401 Unauthorized` with `WWW-Authenticate: Bearer realm="OAuth", resource="https://sandbox.mcp.sohopay.xyz/mcp", resource_metadata="https://sandbox.mcp.sohopay.xyz/.well-known/oauth-protected-resource"`. That `401` is normal RFC 9728 OAuth 2.1 discovery, not a server outage.

## Read-only sandbox boundaries (hard rules)

1. **Reuse the existing sandbox borrower.** The operator approves OAuth consent (`session:read`) in the browser using their existing SohoPay sandbox account.
2. **Request only `session:read`.** Do not request spending, credit, repayment, or handle scopes.
3. **Verify with one real `get_context` call.** Call `get_context` with no arguments and report the authenticated borrower account summary concisely.
4. **Do NOT run full onboarding or spending setup.** On this read-only path, NEVER:
   - install `@sohopay/agent-signer`
   - register a spending terminal (`register_borrower` or `register_terminal`)
   - generate or register workload keys (`register_agent_workload_key`)
   - request credit or open credit/wallet/bank onboarding handoffs
   - authorize payments or spending grants (`authorize_agent`, `prepare_x402_payment`, `create_spend_intent`)

Full onboarding and spending workflows are separate (`{SKILL:sohopay-onboard}`, `{SKILL:sohopay-x402}`, `{SKILL:sohopay-spend}`) and must only be run when explicitly invoked on a non-read-only environment.

## Checklist

- [ ] Step 1: Identify your host (Claude.ai web/mobile, ChatGPT web/desktop, Claude Code, Cursor, Codex, or Hermes). Do not apply CLI commands to Claude.ai, Claude mobile, or ChatGPT.
- [ ] Step 2: Connect the remote MCP server via **sohopay-mcp-connect-sandbox** (`{SKILL:sohopay-mcp-connect-sandbox}`) so the MCP client itself starts OAuth 2.1 + PKCE against `https://sandbox.api.sohopay.xyz` and holds its own `state` and PKCE verifier. Never invent an `/authorize` URL manually.
- [ ] Step 3: After OAuth consent completes, confirm the connector is selected/enabled in the active conversation and refresh approved tool definitions if the host caches an older catalog.
- [ ] Step 4: Call `get_context` once with no arguments and confirm the authenticated response matches the intended sandbox borrower.
- [ ] Step 5: Stop and report the verified read-only connection summary. Do not start onboarding or payment flows.
