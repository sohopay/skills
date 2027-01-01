<!-- SKILLS_BASE: set to the base URL serving these docs.
     Dev:  https://raw.githubusercontent.com/sohopay/skills/main
     Prod: https://agents.sohopay.ai/skills/v1
     SKILLS_HOST (CDN origin): https://agents.sohopay.ai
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
| **Production** | `https://api.sohopay.ai` | `https://mcp.sohopay.ai` | `https://mcp.sohopay.ai` | `sohopay` | — (no portal yet; skip the dashboard suggestion) |
| **Staging** | `https://staging.api.sohopay.ai` | `https://staging.mcp.sohopay.ai/mcp` | `https://staging.mcp.sohopay.ai` | `sohopay-staging` | `https://staging.borrower.sohopay.ai/` |

Do not mix production and staging hosts. Staging stub: `{SKILLS_BASE}/mcp-connect-staging.md`.

MCP never moves money. Read live `tools/list`. Cursor/ChatGPT: pass `idempotency_key` on writes — `{SKILLS_BASE}/idempotency.md`.

**OAuth login:** start it yourself. Run the harness `mcp login` command as a long-running command (at least 5 minutes, never an ordinary short shell call, never chained), tell the operator their browser is opening for approval, wait for it to finish, then continue in the same turn. The operator only approves in the browser; never approve for them. Ask the operator to run the login only on the fallbacks listed in [references/harnesses.md](#hosted-reference-harnesses) (OAuth browser login).
Say it plainly either way: they are signing in to SohoPay, and what they need to do (approve in the browser; or, on a fallback, the one command to run or button to press). Wording: the "Talking to the person" reference in `{SKILLS_BASE}/setup.md`.
After login, onboarding handoffs use the same browser rules — see the "Browser consent and handoff pages" reference in `{SKILLS_BASE}/setup.md`.

- **Hosted (the only available path, no Node):** per-harness OAuth — [references/harnesses.md](#hosted-reference-harnesses)
- **Local MCP** is currently not available. Do not clone or run `sohopay-mcp-server`. A 404 from that private repo is expected and is not a failed check. Details: [references/local-server.md](#hosted-reference-local-server)

Smoke: `curl -fsSL {MCP_ORIGIN}/health` then a read-only MCP tool (`get_context`; on a v7 server `whoami` or `get_borrower_status`). For an agent the borrower has not approved yet, `get_context` returns the status form and `whoami` is refused ("status-only access until the borrower approves it"): both mean the connection works. Unauthenticated `tools/list` must be `401` + `WWW-Authenticate: Bearer`.

`Mcp-Session-Id` is MCP transport, not SohoPay `session_id`.

Next: **sohopay-human-direct** (`{SKILLS_BASE}/human-direct-flow.md`) or **sohopay-onboard** (`{SKILLS_BASE}/borrower-onboard.md`).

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

### OAuth browser login (the agent starts it, the operator approves)

CLI harnesses (Claude Code, Codex, Hermes) start a **local callback listener** on the
operator's machine for the OAuth redirect. The hosted MCP server and SohoPay API **do not** control that listener —
only the harness process on the operator's machine does. If that process is stopped before the browser returns,
the browser lands on the harness callback URL (`…/callback?code=…&state=…`) with **connection refused** even
though consent succeeded. Many agent environments stop an ordinary shell command after about **30 seconds**, which
is exactly that failure.

**Agent rule — start the login yourself, and keep it alive.** Do not hand the login command to the operator
when you can run it. The operator's part is approving in the browser, nothing else.

**Check for a browser first.** If `SSH_CONNECTION` is set, or on Linux both `DISPLAY` and `WAYLAND_DISPLAY` are empty (WSL excepted: there `WSL_DISTRO_NAME` is set and the Windows browser opens), do not start a login: nothing would open for the operator. Go to "No browser on this machine" below.

1. **Run the harness login command yourself** (for Claude Code, the wrapped form under "Register per harness"; `codex mcp login {MCP_SERVER_ID}`, `hermes mcp login {MCP_SERVER_ID}`) so that your environment will not cut it off, in one of two ways: a foreground command with your tool's timeout raised to **at least 5 minutes**, or a background job that you check on. Run it alone: never chain it with other commands (`;`, `&&`, `|`) and never wrap it in `timeout`.
2. **Tell the operator once, in one line,** that their browser is opening and that they approve the SohoPay connection there. The approval is theirs: never approve, click through or fill in the consent page for them, even when you have a browser tool.
3. **Wait for the command to finish.** Do not end the turn, do not abandon the job, and do not ask the operator to tell you when they are done. A foreground command returns when login ends. For a background job, check that it is still running until it exits; do not assume it finished. Success is **exit code 0 and then the harness listing the server as connected**; only then run the read-only smoke call and continue the checklist in the same turn. Anything else is a failed attempt.
4. **Keep the login output out of chat.** It can contain the authorization URL with its `state` and challenge values. The operator's browser has already opened, so do not repeat or quote that output.
5. **One attempt.** Do not start a second login while the first is still waiting, and do not loop on failures. One later login is expected: after the borrower approves this agent, `get_context` can return `reauthorize: true`, and you run the same command once more by the same rules (`{SKILLS_BASE}/borrower-onboard.md` "Before approval").

**Ask the operator to log in instead only when:**

- your environment cannot keep a command running for 5 minutes, or you cannot tell whether it can;
- the harness has no login command (Cursor shows a "Needs Login" button; ChatGPT uses its connector settings);
- this machine has no browser the operator can use (headless, a remote shell): give them the command under "No browser on this machine", not the ordinary one;
- your one attempt exited with an error, timed out, or stopped to ask for a pasted redirect URL you cannot supply.

**End your own login job first.** Before you ask the operator, stop the login command you started and confirm it has exited. A leftover job can hold the callback port or use up the authorization code, and the operator's login then fails.

Then say which of these it was, and have the operator run the harness login command in a **normal Terminal tab** (or press the harness's login button) and **leave it open** until login finishes.

**Connection refused on `/callback`.** If the browser shows **`ERR_CONNECTION_REFUSED`** on the harness `/callback` URL that includes `code=` and `state=`, consent succeeded but the listener was gone. What to do depends on who ran the login:

- **The operator ran it** and the command is still waiting in their terminal: they **copy the full address bar** and paste it into that same terminal (Hermes prints a paste prompt). Authorization codes expire in **120 seconds** on the SohoPay API; after that they run login again.
- **You ran it:** the operator has no terminal to paste into. Your attempt has failed: end your login job, then hand over as above. The operator's fresh login issues a new code, so the old address is not needed.

**Tools not visible after login: reload yourself first, never ask the operator first.** Login can succeed and the harness can list the server as connected while the tools are not yet in your tool list. Do not stop and do not ask for a new conversation yet. In this order:

1. **Let the harness reload.** Some harnesses reload MCP servers inside the running session when their config or login changes. Hermes does (only Hermes is confirmed; do not assume another harness will): it prints "MCP server config changed — reloading connections… Added: {MCP_SERVER_ID}". Wait about 10 seconds, then look the tools up again (tool search for `get_context`; or re-list your tools). Look at most twice, then go to step 2. **Hermes CLI:** it checks the config only between inputs, while the agent is not running, so the reload cannot start during your turn. Look once, then follow the Hermes CLI note below step 4.
2. **Trigger the reload yourself** when the harness gives you a way you can run (a reconnect or reload command, or a tool for it), and look again. Never ask the operator to do something you can do.
3. **Carry on.** As soon as the tools are there, call `get_context` and run the next onboarding step in the same turn. Do not wait for the operator to say "continue my SohoPay setup".
4. **Only when the tools are still missing after steps 1 and 2** (Claude Code and Codex: use the one restart under "Register per harness" instead; for a CLI harness, `{harness} mcp test {MCP_SERVER_ID}` lists them but your session still has none): say so, and ask the operator to start a new conversation and say "continue my SohoPay setup".

**Hermes CLI, before step 4:** when the tools are still missing, end the turn and ask the operator to say "continue my SohoPay setup". The tools normally load in the **same** session once your turn ends. Do this once. If they are still missing on that message, ask the operator to type `/reload mcp` (older Hermes versions: `/reload-mcp`), approve the reload if Hermes asks, and then say it again (the automatic reload can miss when the login finished after the config change, or when `mcp.auto_reload_on_config_change` is `false`, in which case Hermes only prints a notice to reload). Only if that fails too, use step 4. Never build a raw-HTTP or internal-client workaround to call the server.

**Wait times (defaults):**

| Layer | What it bounds | Typical default |
|-------|----------------|-----------------|
| Hermes | Callback + paste wait | **300 s** (`oauth.timeout` under the server entry) |
| SohoPay API | Authorization `code` lifetime | **120 s** (not configurable from skills) |
| SohoPay API | Pending consent session | **600 s** |
| Agent's shell tool | How long the agent's own login command may run | Varies by harness, often about **30 s** for an ordinary call. It must be **300 s or more** and outlast the harness's callback wait, or the agent does not start the login |

The five-minute wait is already the default; a **30 s** cutoff almost always
means the **agent or IDE** stopped the login command, not SohoPay. That is why the agent runs login as a
long-running command, never as an ordinary short shell call.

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

**Before you ask for a restart**, load `{SKILLS_BASE}/borrower-onboard.md`, so that its steps are already in the conversation when it is reopened.

**Right after a restart, SohoPay may still be connecting.** If its tools are missing in the first moments of a reopened conversation, that is not a failure: look for them again every **5 seconds** for up to **1 minute**, and do not ask for another restart in that time. Only if they are still missing, tell the operator the connection did not start.

**After the restart, carry on in the same turn.** First run `sohopay-signer terminal id --harness <your app>` (for example `codex` or `claude-code`), then call `get_context` with that value as `terminal_id`; never call `get_context` without it, because SohoPay would then set up a different terminal and refuse your key. Continue with the onboarding steps in `{SKILLS_BASE}/borrower-onboard.md`; if you have not read it in this conversation, load it first. `sohopay-signer` is a command you run in your shell, not a SohoPay tool: it is never in the tool list, and that does not block you. `REGISTER_AGENT_WORKLOAD_KEY` is yours to do with that command and `register_agent_workload_key`, so never hand it to the operator.

<!-- Claude Code / Cursor / Codex OAuth verified 2026-08-02; Hermes + ChatGPT verified 2026-08-03 — all against vendor docs. ChatGPT connector UI labels shift between releases. -->

**Claude Code** — register with no auth header, then authorize:

```bash
# Idempotent check:
claude mcp get {MCP_SERVER_ID} || claude mcp list

# Add without a header so OAuth discovery engages. User scope: SohoPay works in every folder, not only this one:
claude mcp add --scope user {MCP_SERVER_ID} --transport http {MCP_URL}

# Authorize: the agent runs this as a long-running command (see "OAuth browser login" above).
# This command needs a terminal, and your own shell is not one, so give it one.
# Linux:
script -qec "claude mcp login {MCP_SERVER_ID}" /dev/null
# macOS (keep `< /dev/null`: without it `script` stops with `tcgetattr/ioctl: Operation not supported on socket`):
script -q /dev/null claude mcp login {MCP_SERVER_ID} < /dev/null
```

Run without that wrapper, the login stops at once with `this isn't an interactive terminal` and no browser opens. That message is not your one attempt: run the wrapped command. On Windows, or when `script` is missing or the wrapped command fails, ask the operator to restart as below, then type `/mcp`, choose `{MCP_SERVER_ID}` and then **Authenticate**.

**Claude Code needs one restart.** A running session does not load a server that was added after it started, and the server is not in its `/mcp` menu either. Sign in first. If the tools are then missing, do not look for them again: ask the operator to type `/exit` and run `claude --continue "continue my SohoPay setup"` in the same folder. That one command reopens this conversation and carries on, so they have nothing else to type. When SohoPay was already added before this session started, no restart is needed.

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
startup_timeout_sec = 30
```

```bash
codex mcp login {MCP_SERVER_ID}
```

`auth = "oauth"` is the default; `codex mcp login` binds an ephemeral local callback
port and opens the consent page in your browser.

`codex mcp login` opens the browser itself and also prints the link. Do not open the printed link too, unless the operator says no page appeared.

**Codex needs one restart.** A running conversation does not load a server that was added after it started. Sign in first. If the tools are then missing, ask the operator to close Codex and run `codex resume --last -c mcp_optional_startup_grace_ms=30000 "continue my SohoPay setup"` in the same folder: it reopens this conversation, not a new conversation that has not read these steps. Give the whole command: by default Codex waits only 1 second for a server and then starts without its tools, and SohoPay can take longer to connect. The setting applies to that one start and changes no file. If they started Codex with extra options, they add the same ones.

**Old Codex versions cannot sign in.** If the login fails with `No authorization support detected`, the installed Codex is too old: 0.128.0 fails this way and 0.180.0 works. Do not ask for a token and do not change the server URL. Ask the operator to update Codex the way they installed it (for npm: `npm i -g @openai/codex@latest`), start it again and paste the setup prompt again.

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

**ChatGPT** — configured in ChatGPT's own settings, not a CLI or config file. **Creating** a connector is **web-only** (do it at `https://chatgpt.com`); once created, your ChatGPT **desktop app uses it** too. Requires a **paid plan** (Plus, Pro, Business, Enterprise, or Edu) with **Developer Mode**; not available on Free.

1. At `https://chatgpt.com`, enable **Developer Mode**. As of 2026-08 it is under Settings → Apps/Connectors → Advanced settings, but ChatGPT's menu labels shift between releases — if the path differs, look for "Developer Mode" / "Connectors" under **Settings**. On Business/Enterprise workspaces an admin must first allow custom connectors in workspace settings.
2. Open **Settings → Connectors → Create** and set:
   - **Name:** `SohoPay` (production) or `SohoPay Staging` (staging)
   - **MCP server URL:** `{MCP_URL}`
   - **Authentication:** `OAuth`
3. On first use ChatGPT opens a browser consent page — approve it to complete the OAuth flow. Then select the connector from the chat's tools menu (web or desktop app) to use its tools.

ChatGPT connectors are **remote-only** (no local `sohopay-mcp-server`) and support **OAuth or no-auth only** — there is no static-header option, so the CI token fallback below does not apply to ChatGPT. Pass `idempotency_key` in tool arguments on every write.

### No browser on this machine

On a remote shell or a machine without a browser, a person can still sign in: the link opens on any device they have. Never open a browser on the remote machine and say it opened on theirs.

- **Claude Code:** the operator runs this in their own terminal on this machine:

  ```bash
  claude mcp login {MCP_SERVER_ID} --no-browser
  ```

  It prints the sign-in link. They open it on their own device and approve. Their browser then lands on an address that does not load; that is expected. They copy that full address and paste it into the same terminal, never into chat, within 120 seconds of approving.
- **Codex:** the operator runs this in their own terminal on this machine, then approves and pastes the address back the same way (what they paste stays hidden):

  ```bash
  codex mcp login {MCP_SERVER_ID} --no-browser
  ```
- **Hermes:** the operator runs `hermes mcp login {MCP_SERVER_ID}` in their own terminal and pastes the address back at its prompt the same way.
- **Other apps:** say that this app needs a browser on the same machine to sign in, and stop. Do not ask for a token.

Later SohoPay pages (`hub.open_url`, `consent_url`, `open_url`) need nothing special: print the full link and the borrower opens it on any device.

### CI fallback (no person present)

Only for automation where nobody can approve a sign-in: CI, or Claude Code non-interactive
runs (`claude -p`, Agent SDK) where the `/mcp` panel is unavailable. Never offer this to a
borrower who is setting up SohoPay. Use a **pre-issued** token. Obtain it out of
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

