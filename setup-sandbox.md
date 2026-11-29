<!-- SKILLS_BASE: set to the base URL serving these docs.
     Dev:  https://raw.githubusercontent.com/sohopay/skills/main
     Prod: https://agents.sohopay.xyz/skills/v1
     SKILLS_HOST (CDN origin): https://agents.sohopay.xyz
     Fetch order: local sticky → {SKILLS_BASE} → GitHub raw last-resort.
     Publish rewrites SKILLS_BASE to Prod and {SKILLS_HOST} to the origin. -->
<!-- Generated from plugins/sohopay/skills — do not hand-edit this file. Run npm run generate:hosted -->
SKILLS_BASE = https://raw.githubusercontent.com/sohopay/skills/main

# Skill: SohoPay Agent Setup (Sandbox Read-Only)

**Substitute SKILLS_BASE into every fetch URL below** — replace `{SKILLS_BASE}` with the value on the line above before running any `curl`.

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

Full onboarding and spending workflows are separate (`{SKILLS_BASE}/borrower-onboard.md`, `{SKILLS_BASE}/x402-credit-pay.md`, `{SKILLS_BASE}/spend-and-pay.md`) and must only be run when explicitly invoked on a non-read-only environment.

## Checklist

- [ ] Step 1: Identify your host (Claude.ai web/mobile, ChatGPT web/desktop, Claude Code, Cursor, Codex, or Hermes). Do not apply CLI commands to Claude.ai, Claude mobile, or ChatGPT.
- [ ] Step 2: Connect the remote MCP server via **sohopay-mcp-connect-sandbox** (`{SKILLS_BASE}/mcp-connect-sandbox.md`) so the MCP client itself starts OAuth 2.1 + PKCE against `https://sandbox.api.sohopay.xyz` and holds its own `state` and PKCE verifier. Never invent an `/authorize` URL manually.
- [ ] Step 3: After OAuth consent completes, confirm the connector is selected/enabled in the active conversation and refresh approved tool definitions if the host caches an older catalog.
- [ ] Step 4: Call `get_context` once with no arguments and confirm the authenticated response matches the intended sandbox borrower.
- [ ] Step 5: Stop and report the verified read-only connection summary. Do not start onboarding or payment flows.
