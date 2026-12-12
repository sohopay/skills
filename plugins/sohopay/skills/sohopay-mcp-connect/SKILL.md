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
| **Production** | `https://api.sohopay.xyz` | `https://mcp.sohopay.xyz` | `https://mcp.sohopay.xyz` | `sohopay` | — (no portal yet; skip the dashboard suggestion) |
| **Staging** | `https://staging.api.sohopay.ai` | `https://staging.mcp.sohopay.ai/mcp` | `https://staging.mcp.sohopay.ai` | `sohopay-staging` | `https://staging.borrower.sohopay.ai/` |

Do not mix production and staging hosts. Staging stub: `{SKILL:sohopay-mcp-connect-staging}`.

MCP never moves money. Read live `tools/list`. Cursor/ChatGPT: pass `idempotency_key` on writes — `{SKILL:sohopay-idempotency}`.

**OAuth login:** start it yourself. Run the harness `mcp login` command as a long-running command (at least 5 minutes, never an ordinary short shell call, never chained), tell the operator their browser is opening for approval, wait for it to finish, then continue in the same turn. The operator only approves in the browser; never approve for them. Ask the operator to run the login only on the fallbacks listed in [references/harnesses.md](references/harnesses.md) (OAuth browser login).
Say it plainly either way: they are signing in to SohoPay, and what they need to do (approve in the browser; or, on a fallback, the one command to run or button to press). Wording: the "Talking to the person" reference in `{SKILL:sohopay-setup}`.
After login, onboarding handoffs use the same browser rules — see the "Browser consent and handoff pages" reference in `{SKILL:sohopay-setup}`.

- **Hosted (the only available path, no Node):** per-harness OAuth — [references/harnesses.md](references/harnesses.md)
- **Local MCP** is currently not available. Do not clone or run `sohopay-mcp-server`. A 404 from that private repo is expected and is not a failed check. Details: [references/local-server.md](references/local-server.md)

Smoke: `curl -fsSL {MCP_ORIGIN}/health` then a read-only MCP tool (`get_context`; on a v7 server `whoami` or `get_borrower_status`). For an agent the borrower has not approved yet, `get_context` returns the status form and `whoami` is refused ("status-only access until the borrower approves it"): both mean the connection works. Unauthenticated `tools/list` must be `401` + `WWW-Authenticate: Bearer`.

`Mcp-Session-Id` is MCP transport, not SohoPay `session_id`.

Next: **sohopay-human-direct** (`{SKILL:sohopay-human-direct}`) or **sohopay-onboard** (`{SKILL:sohopay-onboard}`).
