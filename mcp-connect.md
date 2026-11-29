<!-- SKILLS_BASE: set to the base URL serving these docs.
     Dev:  https://raw.githubusercontent.com/sohopay/skills/main
     Prod: https://agents.sohopay.xyz/skills/v1
     SKILLS_HOST (CDN origin): https://agents.sohopay.xyz
     Fetch order: local sticky → {SKILLS_BASE} → GitHub raw last-resort.
     Publish rewrites SKILLS_BASE to Prod and {SKILLS_HOST} to the origin. -->
<!-- Generated from plugins/sohopay/skills — do not hand-edit this file. Run npm run generate:hosted -->
SKILLS_BASE = https://raw.githubusercontent.com/sohopay/skills/main

# Skill: Connect to SohoPay MCP Server

**Substitute SKILLS_BASE into every fetch URL below** — replace `{SKILLS_BASE}` with the value on the line above before running any `curl`.

Execute the hosted path. Do not plan. Local MCP setup is currently not available.

**Before running it:** environment detection in **sohopay-setup**.

**Global failure rule:** If any fetch fails (non-2xx status, HTML content, or empty body), STOP. Do not improvise. Report the exact failed URL to the operator.

| Environment | `{API_BASE}` | `{MCP_URL}` | `{MCP_ORIGIN}` | `{MCP_SERVER_ID}` | `{BORROWER_PORTAL_URL}` |
|-------------|--------------|-------------|----------------|-------------------|--------------------------|
| **Production** | `https://api.sohopay.xyz` | `https://mcp.sohopay.xyz` | `https://mcp.sohopay.xyz` | `sohopay` | - (no portal yet; skip the dashboard suggestion) |
| **Staging** | `https://staging.api.sohopay.xyz` | `https://staging.mcp.sohopay.xyz/mcp` | `https://staging.mcp.sohopay.xyz` | `sohopay-staging` | `https://staging.borrower.sohopay.xyz/` |
| **Sandbox (read-only)** | `https://sandbox.api.sohopay.xyz` | `https://sandbox.mcp.sohopay.xyz/mcp` | `https://sandbox.mcp.sohopay.xyz` | `sohopay-sandbox` | - (read-only `session:read` verification; `get_context` / `whoami` only) |

Do not mix production, staging, and sandbox hosts. Staging stub: `{SKILLS_BASE}/mcp-connect-staging.md`. Sandbox read-only stub: `{SKILLS_BASE}/mcp-connect-sandbox.md`.

MCP never moves money. Read live `tools/list`. Cursor/ChatGPT: pass `idempotency_key` on writes — `{SKILLS_BASE}/idempotency.md`.

**OAuth login:** operator-in-the-loop only — do **not** run `mcp login` from an agent shell with a short timeout; see [references/harnesses.md](#hosted-reference-harnesses) (OAuth browser login).
After login, onboarding handoffs use the same browser rules — see the "Browser consent and handoff pages" reference in `{SKILLS_BASE}/setup.md`.

- **Hosted (the only available path, no Node):** per-harness OAuth — [references/harnesses.md](#hosted-reference-harnesses)
- **Local MCP** is currently not available. Do not clone or run `sohopay-mcp-server`. A 404 from that private repo is expected and is not a failed check. Details: [references/local-server.md](#hosted-reference-local-server)

Smoke: `curl -fsSL {MCP_ORIGIN}/health` then a read-only MCP tool (`get_context` or `whoami`). An unauthenticated `GET` or `POST` to `{MCP_URL}` returns `401` + `WWW-Authenticate: Bearer` with `resource_metadata` - that is normal RFC 9728 OAuth 2.1 discovery, not a server outage.

`Mcp-Session-Id` is MCP transport, not SohoPay `session_id`.

For sandbox read-only verification (`session:read`), stop after one verified `get_context` call; do not run full onboarding or spending setup. For full production/staging operation, next: **sohopay-human-direct** (`{SKILLS_BASE}/human-direct-flow.md`) or **sohopay-onboard** (`{SKILLS_BASE}/borrower-onboard.md`).

---

## Hosted references (load only when the skill says to)

Native Agent Skills read these from `references/` on demand. This hosted export inlines them so `curl -fsSL` bootstrap still works.

<a id="hosted-reference-harnesses"></a>

### Hosted reference: harnesses.md

## Option A: Hosted MCP

Server URL: `{MCP_URL}` (canonical hosted MCP resource URL for your environment)

The hosted server implements the MCP OAuth 2.1 authorization spec: it advertises
protected-resource metadata at `{MCP_ORIGIN}/.well-known/oauth-protected-resource`, so your
harness discovers the authorization server, runs the OAuth 2.1 + PKCE flow, and
opens a **consent/approval page** in your browser. You approve there; the harness
stores and refreshes the token itself. You never paste a token on this path.

> The consent page is where the human authorizes the agent — it is the borrower
> approval step, not a developer credential. Approve only the scopes you intend to grant.

### OAuth browser login (operator-in-the-loop)

CLI harnesses (Claude Code, Codex, Hermes) start a **local callback listener** on the
operator's machine for the OAuth redirect. The hosted MCP server and SohoPay API **do not** control that listener —
only the harness process on the operator's machine does.

**Agent rule — do not run `mcp login` in an agent shell.** Many agent environments stop
shell commands after about **30 seconds**. That kills the harness CLI, closes the callback
listener, and leaves the browser on the harness callback URL (`…/callback?code=…&state=…`)
with **connection refused** even though consent succeeded. Instead:

1. **Tell the operator** to run the harness login command in a **normal Terminal tab** (or the harness UI — e.g. Cursor "Needs Login") and **leave it open** until login finishes or the harness asks for a redirect URL paste.
2. **Never** chain login with other commands (`;`, `&&`, `|`), wrap it in `timeout`, or run it as a background job the agent will abandon.
3. If the browser already shows **`ERR_CONNECTION_REFUSED`** on the harness `/callback` URL that includes `code=` and `state=`, OAuth succeeded — have the operator **copy the full address bar** and paste it into the **same** terminal where `mcp login` is still waiting (Hermes prints a paste prompt). Authorization codes expire in **120 seconds** on the SohoPay API; paste promptly or run login again.

**Wait times (defaults):**

| Layer | What it bounds | Typical default |
|-------|----------------|-----------------|
| Hermes | Callback + paste wait | **300 s** (`oauth.timeout` under the server entry) |
| SohoPay API | Authorization `code` lifetime | **120 s** (not configurable from skills) |
| SohoPay API | Pending consent session | **600 s** |

The five-minute wait is already the default; a **30 s** cutoff almost always
means the **agent or IDE** stopped the login command, not SohoPay.

**Hermes** — to set the callback wait explicitly, use `~/.hermes/config.yaml`:

```yaml
mcp_servers:
  {MCP_SERVER_ID}:
    url: "{MCP_URL}"
    auth: oauth
    oauth:
      timeout: 300
```

**Hermes — no callback listener:** `hermes mcp login {MCP_SERVER_ID} --flow device` when
the operator cannot keep a listener alive (device authorization only if the
authorization server advertises it).

### Register per harness (OAuth — primary)

<!-- Claude Code / Cursor / Codex OAuth verified 2026-08-02; Hermes + ChatGPT verified 2026-08-03 — all against vendor docs. ChatGPT connector UI labels shift between releases. -->

**Claude Code** — register with no auth header, then authorize:

```bash
# Idempotent check:
claude mcp get {MCP_SERVER_ID} || claude mcp list

# Add without a header so OAuth discovery engages:
claude mcp add {MCP_SERVER_ID} --transport http {MCP_URL}

# Authorize: run /mcp inside Claude Code and pick "Authenticate" (opens your browser),
# or from a shell:
claude mcp login {MCP_SERVER_ID}
```

Do **not** add `--header "Authorization: ..."` here — if the server rejects a
supplied header, Claude Code marks the connection failed instead of falling back to OAuth.

**Cursor** — edit `~/.cursor/mcp.json` and add under `mcpServers` (create the file if absent), with **no** `headers`:

```json
{
  "mcpServers": {
    "{MCP_SERVER_ID}": {
      "url": "{MCP_URL}"
    }
  }
}
```

Cursor reads the server's protected-resource metadata and shows a "Needs Login"
prompt; approve in the browser to complete the OAuth 2.1 + PKCE flow. No
`type`/`transport` field is needed.

**Important for Cursor (and ChatGPT):** write tools require an `idempotency_key` **tool argument** (UUID v4) because these harnesses cannot set custom HTTP headers. See `{SKILLS_BASE}/idempotency.md`.

**Codex** — edit `~/.codex/config.toml` and add, then log in:

```toml
[mcp_servers.{MCP_SERVER_ID}]
url = "{MCP_URL}"
auth = "oauth"
```

```bash
codex mcp login {MCP_SERVER_ID}
```

`auth = "oauth"` is the default; `codex mcp login` binds an ephemeral local callback
port and opens the consent page in your browser.

**Hermes** — edit `~/.hermes/config.yaml` and add under the top-level `mcp_servers:` key, then log in:

```yaml
mcp_servers:
  {MCP_SERVER_ID}:
    url: "{MCP_URL}"
    auth: oauth
```

```bash
hermes mcp login {MCP_SERVER_ID}
```

Or add it in one step with `hermes mcp add {MCP_SERVER_ID} --url {MCP_URL} --auth oauth`. On first connect Hermes opens a browser for approval and caches the token under `~/.hermes/mcp-tokens/`.

**Claude.ai (web, desktop, and mobile)** - configured in Claude's remote Connectors settings, NOT with `claude mcp add` CLI commands. Never apply Claude Code CLI instructions to Claude.ai or Claude mobile.

1. Open **Settings -> Connectors -> Add custom connector** (or visit `https://claude.ai/customize/connectors` on web). Requires an eligible Claude plan/workspace where custom remote MCP connectors are enabled.
2. Set:
   - **Name:** `SohoPay` (production), `SohoPay Staging` (staging), or `SohoPay Sandbox` (sandbox read-only)
   - **Remote MCP server URL:** `{MCP_URL}`
3. Click **Connect** so Claude itself initiates Dynamic Client Registration (or client metadata discovery), PKCE (`S256`), and OAuth 2.1 consent in the browser. Never assemble an `/authorize` URL manually.
4. Approve the requested scope (`session:read` on sandbox read-only), return to Claude, confirm the connector is enabled in the active conversation's tools menu, and run `get_context` once to verify the read. If tools appear stale after a server update, reconnect or refresh the connector in Claude Settings.

**ChatGPT** - configured in ChatGPT's own settings, not a CLI or config file. **Creating** a custom MCP connector is **web-only** (do it at `https://chatgpt.com`); once created and authorized, verify availability in the specific target client and conversation (do not assume mobile compatibility or public directory listing without checking). Requires an eligible **paid plan** (Plus, Pro, Business, Enterprise, or Edu) with **Developer Mode** / custom connectors enabled; not available on Free.

1. At `https://chatgpt.com`, enable **Developer Mode** under Settings -> Apps/Connectors -> Advanced settings (exact menu labels shift between releases). On Business/Enterprise workspaces, an admin must allow custom MCP connectors first.
2. Open **Settings -> Apps/Connectors -> Create** and set:
   - **Name:** `SohoPay` (production), `SohoPay Staging` (staging), or `SohoPay Sandbox` (sandbox read-only)
   - **MCP server URL:** `{MCP_URL}`
   - **Authentication:** `OAuth`
3. Let ChatGPT start OAuth 2.1 + PKCE and open the SohoPay consent page. Approve the requested scope (`session:read` on sandbox read-only).
4. After consent completes, open the connector settings and **refresh approved tool definitions** if `get_context` is missing or stale. Then explicitly select the SohoPay connector in the active conversation's tools menu and call `get_context` once to verify.

ChatGPT connectors are **remote-only** (no local `sohopay-mcp-server`) and support **OAuth or no-auth only** - there is no static-header option, so the headless token fallback below does not apply to ChatGPT. Pass `idempotency_key` in tool arguments on every write (not needed for read-only `get_context`).

### Headless / CI fallback (no browser)

Interactive OAuth needs a browser to render the consent page. In headless or CI
environments — or Claude Code non-interactive runs (`claude -p`, Agent SDK) where the
`/mcp` panel is unavailable — use a **pre-issued** token instead. Obtain it out of
band and export it; never write it to a file:

```bash
export SOHO_TOKEN=<oauth-access-token>
```

> **STOP — ask the operator and wait. Do not fabricate keys, tokens, or signatures.**
> Obtaining `SOHO_TOKEN` is an operator action.

Then register with the token as a bearer header. Use exactly one path — token OR OAuth, never both:

- **Claude Code:** `claude mcp add {MCP_SERVER_ID} --transport http {MCP_URL} --header "Authorization: Bearer $SOHO_TOKEN"`
- **Cursor** (`~/.cursor/mcp.json`): `"headers": { "Authorization": "Bearer ${env:SOHO_TOKEN}" }` — keep the `${env:NAME}` form; a bare `${SOHO_TOKEN}` is sent literally.
- **Codex** (`~/.codex/config.toml`): add `bearer_token_env_var = "SOHO_TOKEN"` (Codex has no generic `headers` field; it sends `Authorization: Bearer <token>`).
- **Hermes** (`~/.hermes/config.yaml`, under `mcp_servers:`): a `headers` mapping with `Authorization: "Bearer ${SOHO_TOKEN}"`. Hermes resolves the bare `${SOHO_TOKEN}` form from `~/.hermes/.env` or your shell — correct for Hermes (unlike Cursor, which needs `${env:...}`).

For Claude Code non-interactive specifically, you can instead authenticate once from an
interactive session (`/mcp` or `claude mcp login {MCP_SERVER_ID}`); the stored token is reused
by later `claude -p` / Agent SDK runs.

### Verify (hosted)

```bash
curl -fsSL {MCP_ORIGIN}/health
# Expected: JSON health payload (ok / healthy)
```

Then confirm authenticated access with a **read-only** MCP tool call (e.g. `whoami` or `get_borrower_status`). An unauthenticated `tools/list` must return `401` with `WWW-Authenticate: Bearer`.

After connect: read MCP tool descriptions (and initialize `instructions` if present) for call-time rules. For multi-step onboarding, spend/pay, or x402, fetch the matching skill from `{SKILLS_BASE}` (network is normal; local sticky copy if present) — start with `{SKILLS_BASE}/borrower-onboard.md` or `{SKILLS_BASE}/spend-and-pay.md`.

OAuth protected-resource metadata:

```bash
curl -fsSL {MCP_ORIGIN}/.well-known/oauth-protected-resource
```

---


<a id="hosted-reference-local-server"></a>

### Hosted reference: local-server.md

## Option B: Local sohopay-mcp-server (currently unavailable)

**Local MCP setup is currently not available.** Do not clone, install, or run `sohopay-mcp-server`. A 404 from https://github.com/sohopay/sohopay-mcp-server is expected and is **not** a failed check. Register only the hosted remote URL `{MCP_URL}`.

