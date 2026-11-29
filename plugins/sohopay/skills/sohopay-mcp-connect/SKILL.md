---
name: sohopay-mcp-connect
description: >
  Register hosted SohoPay MCP and complete OAuth. Use when connecting MCP, OAuth, or tools/list after setup — not for onboarding or payments.
license: Apache-2.0
metadata:
  hosted_name: mcp-connect
  title: Connect to SohoPay MCP Server
  version: "1.0"
---

Execute the hosted path. Do not plan. Local MCP setup is currently not available.

**Before running it:** environment detection in **sohopay-setup**.

**Global failure rule:** If any fetch fails (non-2xx status, HTML content, or empty body), STOP. Do not improvise. Report the exact failed URL to the operator.

| Environment | `{API_BASE}` | `{MCP_URL}` | `{MCP_ORIGIN}` | `{MCP_SERVER_ID}` | `{BORROWER_PORTAL_URL}` |
|-------------|--------------|-------------|----------------|-------------------|--------------------------|
| **Production** | `https://api.sohopay.xyz` | `https://mcp.sohopay.xyz` | `https://mcp.sohopay.xyz` | `sohopay` | - (no portal yet; skip the dashboard suggestion) |
| **Staging** | `https://staging.api.sohopay.xyz` | `https://staging.mcp.sohopay.xyz/mcp` | `https://staging.mcp.sohopay.xyz` | `sohopay-staging` | `https://staging.borrower.sohopay.xyz/` |
| **Sandbox (read-only)** | `https://sandbox.api.sohopay.xyz` | `https://sandbox.mcp.sohopay.xyz/mcp` | `https://sandbox.mcp.sohopay.xyz` | `sohopay-sandbox` | - (read-only `session:read` verification; `get_context` / `whoami` only) |

Do not mix production, staging, and sandbox hosts. Staging stub: `{SKILL:sohopay-mcp-connect-staging}`. Sandbox read-only stub: `{SKILL:sohopay-mcp-connect-sandbox}`.

MCP never moves money. Read live `tools/list`. Cursor/ChatGPT: pass `idempotency_key` on writes — `{SKILL:sohopay-idempotency}`.

**OAuth login:** operator-in-the-loop only — do **not** run `mcp login` from an agent shell with a short timeout; see [references/harnesses.md](references/harnesses.md) (OAuth browser login).
After login, onboarding handoffs use the same browser rules — see the "Browser consent and handoff pages" reference in `{SKILL:sohopay-setup}`.

- **Hosted (the only available path, no Node):** per-harness OAuth — [references/harnesses.md](references/harnesses.md)
- **Local MCP** is currently not available. Do not clone or run `sohopay-mcp-server`. A 404 from that private repo is expected and is not a failed check. Details: [references/local-server.md](references/local-server.md)

Smoke: `curl -fsSL {MCP_ORIGIN}/health` then a read-only MCP tool (`get_context` or `whoami`). An unauthenticated `GET` or `POST` to `{MCP_URL}` returns `401` + `WWW-Authenticate: Bearer` with `resource_metadata` - that is normal RFC 9728 OAuth 2.1 discovery, not a server outage.

`Mcp-Session-Id` is MCP transport, not SohoPay `session_id`.

For sandbox read-only verification (`session:read`), stop after one verified `get_context` call; do not run full onboarding or spending setup. For full production/staging operation, next: **sohopay-human-direct** (`{SKILL:sohopay-human-direct}`) or **sohopay-onboard** (`{SKILL:sohopay-onboard}`).
