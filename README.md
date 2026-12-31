# sohopay/skills

Canonical source for **SohoPay agent skills** — the docs an AI coding agent fetches to connect to SohoPay, onboard a borrower, and operate USDC micro-credit. SohoPay provides USDC micro-credit for AI agents.

## Quick start (agent-driven)

Paste this into your agent (Claude Code, Cursor, Codex, Hermes, or the ChatGPT app):

```
Set up https://sohopay.ai/install
```

The agent fetches that URL as markdown, then follows `setup.md` (MCP connect, optional sticky skills, borrower onboard STOPs).

Fallback if the site is unreachable — CDN first, GitHub raw last:

```
Fetch https://agents.sohopay.ai/skills/v1/setup.md and
follow the instructions in it to set up SohoPay in this environment.
```

Prefer to read the instructions first (for humans):

```bash
curl -fsSL https://agents.sohopay.ai/skills/v1/setup.md \
  || curl -fsSL https://raw.githubusercontent.com/sohopay/skills/main/setup.md
```

### Staging (internal developers)

Paste this to exercise the full staging stack (`staging.mcp` / `staging.api`):

```
Set up https://staging.sohopay.ai/install
```

Fallback (CDN, then GitHub raw):

```
Fetch https://agents.sohopay.ai/skills/v1/setup-staging.md and
follow the instructions in it to set up SohoPay in this environment.
```

```bash
curl -fsSL https://agents.sohopay.ai/skills/v1/setup-staging.md \
  || curl -fsSL https://raw.githubusercontent.com/sohopay/skills/develop/setup-staging.md
```

## Install MCP

Register the hosted Streamable HTTP server, then complete OAuth in the harness (browser consent). Do **not** mix production and staging hosts. Staging uses server id `sohopay-staging` so it does not overwrite a production `sohopay` entry. Full OAuth / headless notes: [mcp-connect.md](mcp-connect.md) · [mcp-connect-staging.md](mcp-connect-staging.md).

| | Production | Staging |
|---|------------|---------|
| Server id | `sohopay` | `sohopay-staging` |
| MCP URL | `https://mcp.sohopay.ai` | `https://staging.mcp.sohopay.ai/mcp` |

Do **not** pass `--header "Authorization: …"` on the OAuth path. If the server rejects a supplied header, some harnesses mark the connection failed instead of falling back to OAuth.

### Claude Code

```bash
# Production
claude mcp add --transport http sohopay https://mcp.sohopay.ai
claude mcp login sohopay

# Staging
claude mcp add --transport http sohopay-staging https://staging.mcp.sohopay.ai/mcp
claude mcp login sohopay-staging
```

Or authorize from inside Claude Code: `/mcp` → Authenticate.

### Claude.ai

Prefills **Add custom connector** (web / Claude Desktop). You still confirm in Claude before it is added. This is not Claude Code.

One-click: [Add production](https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=SohoPay&connectorUrl=https%3A%2F%2Fmcp.sohopay.ai) · [Add staging](https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=SohoPay%20Staging&connectorUrl=https%3A%2F%2Fstaging.mcp.sohopay.ai%2Fmcp)

### Codex

```bash
# Production
codex mcp add sohopay --url https://mcp.sohopay.ai
codex mcp login sohopay

# Staging
codex mcp add sohopay-staging --url https://staging.mcp.sohopay.ai/mcp
codex mcp login sohopay-staging
```

Alternatively edit `~/.codex/config.toml`:

```toml
[mcp_servers.sohopay]
url = "https://mcp.sohopay.ai"
auth = "oauth"
```

### Cursor

One-click: [Add production](https://cursor.com/en/install-mcp?name=sohopay&config=eyJ1cmwiOiJodHRwczovL21jcC5zb2hvcGF5Lnh5eiJ9) · [Add staging](https://cursor.com/en/install-mcp?name=sohopay-staging&config=eyJ1cmwiOiJodHRwczovL3N0YWdpbmcubWNwLnNvaG9wYXkueHl6L21jcCJ9)

Or edit `~/.cursor/mcp.json` (create the file if absent), with **no** `headers`:

```json
{
  "mcpServers": {
    "sohopay": {
      "url": "https://mcp.sohopay.ai"
    }
  }
}
```

Staging: use id `sohopay-staging` and `"url": "https://staging.mcp.sohopay.ai/mcp"`. Cursor shows **Needs Login**; approve in the browser. No `type` / `transport` field is needed. Write tools must pass `idempotency_key` as a tool argument (UUID v4).

### Gemini CLI (connection only, setup not supported yet)

The agent signer has no identity for Gemini CLI, so the setup prompt cannot finish there and payments cannot be signed. The commands below only connect the MCP server.

```bash
# Production
gemini mcp add --transport http --scope user sohopay https://mcp.sohopay.ai

# Staging
gemini mcp add --transport http --scope user sohopay-staging https://staging.mcp.sohopay.ai/mcp
```

Then authenticate with `/mcp auth sohopay` (or `sohopay-staging`).

### Hermes

```bash
# Production
hermes mcp add sohopay --url https://mcp.sohopay.ai --auth oauth
hermes mcp login sohopay

# Staging
hermes mcp add sohopay-staging --url https://staging.mcp.sohopay.ai/mcp --auth oauth
hermes mcp login sohopay-staging
```

### VS Code / GitHub Copilot

One-click: [Add production](https://vscode.dev/redirect/mcp/install?name=sohopay&config=%7B%22type%22%3A%22http%22%2C%22url%22%3A%22https%3A%2F%2Fmcp.sohopay.ai%22%7D) · [Add staging](https://vscode.dev/redirect/mcp/install?name=sohopay-staging&config=%7B%22type%22%3A%22http%22%2C%22url%22%3A%22https%3A%2F%2Fstaging.mcp.sohopay.ai%2Fmcp%22%7D)

Or CLI:

```bash
# Production
code --add-mcp '{"name":"sohopay","type":"http","url":"https://mcp.sohopay.ai"}'

# Staging
code --add-mcp '{"name":"sohopay-staging","type":"http","url":"https://staging.mcp.sohopay.ai/mcp"}'
```

Or Command Palette → **MCP: Add Server** → HTTP, paste the MCP URL, then complete OAuth when prompted.

### Visual Studio

One-click: [Add production](https://vs-open.link/mcp-install?%7B%22name%22%3A%22sohopay%22%2C%22type%22%3A%22http%22%2C%22url%22%3A%22https%3A%2F%2Fmcp.sohopay.ai%22%7D) · [Add staging](https://vs-open.link/mcp-install?%7B%22name%22%3A%22sohopay-staging%22%2C%22type%22%3A%22http%22%2C%22url%22%3A%22https%3A%2F%2Fstaging.mcp.sohopay.ai%2Fmcp%22%7D)

Then complete OAuth when Visual Studio prompts.

### ChatGPT

Configured in ChatGPT settings (web), not a CLI. Requires a paid plan with **Developer Mode**.

1. At `https://chatgpt.com`, enable **Developer Mode** (Settings → Apps/Connectors → Advanced settings; labels shift between releases).
2. **Settings → Connectors → Create**:
   - **Name:** `SohoPay` or `SohoPay Staging`
   - **MCP server URL:** `https://mcp.sohopay.ai` or `https://staging.mcp.sohopay.ai/mcp`
   - **Authentication:** `OAuth`
3. Approve the browser consent page, then enable the connector in the chat tools menu.

Write tools must pass `idempotency_key` as a tool argument (UUID v4).

### Goose

Requires the Goose desktop app. One-click: [Add production](goose://extension?url=https%3A%2F%2Fmcp.sohopay.ai&type=streamable_http&id=sohopay&name=SohoPay&description=SohoPay%20USDC%20micro-credit%20for%20AI%20agents) · [Add staging](goose://extension?url=https%3A%2F%2Fstaging.mcp.sohopay.ai%2Fmcp&type=streamable_http&id=sohopay-staging&name=SohoPay%20Staging&description=SohoPay%20USDC%20micro-credit%20for%20AI%20agents)

### LM Studio

Requires LM Studio 0.3.17+. One-click: [Add production](lmstudio://add_mcp?name=sohopay&config=eyJ1cmwiOiJodHRwczovL21jcC5zb2hvcGF5Lnh5eiJ9) · [Add staging](lmstudio://add_mcp?name=sohopay-staging&config=eyJ1cmwiOiJodHRwczovL3N0YWdpbmcubWNwLnNvaG9wYXkueHl6L21jcCJ9)

### Windsurf

Edit `~/.codeium/windsurf/mcp_config.json` (or Cascade → Manage MCPs → View Raw Config). Use `serverUrl` for remote HTTP:

```json
{
  "mcpServers": {
    "sohopay": {
      "serverUrl": "https://mcp.sohopay.ai"
    }
  }
}
```

Staging: id `sohopay-staging` and `"serverUrl": "https://staging.mcp.sohopay.ai/mcp"`. Refresh MCP after saving.

## Sticky install (optional)

Install the skills so the agent has SohoPay guidance in every future session. **Not required** for setup — the default agent flow fetches docs over the network and registers hosted MCP without Node.js. Sticky install needs Node.js / npm:

```bash
npx skills add sohopay/skills -g -a claude-code   # Claude Code; pass -a for the harness you use
gh skill install sohopay/skills                   # GitHub CLI skills
```

## What this installs and what it can do

Running setup will:

- **Register the SohoPay MCP server** in your harness config (hosted URL by default; local `sohopay-mcp-server` only if you choose that path).
- **Fetch skill docs over the network** as needed. Sticky install into the agent's skills directory is optional and only runs if you ask for it.
- **After borrower onboarding**, the agent holds **USDC spending authority** under policy limits. **Repayment is due weekly, on Sunday**, and is settled by the operator.

Onboarding finishes in one turn: the agent requests the borrower token without asking, then opens the agent-grant page for you to sign. A pay utterance is enough to pay. Exploratory payments that are not a pay request still pause and ask. The docs never instruct an agent to disable permission prompts or run in a bypass mode.

## Repository layout

| Path | Purpose |
|------|---------|
| `setup.md`, `*.md` | Hosted skill docs (served from raw GitHub in dev, `agents.sohopay.ai` at launch) |
| `.well-known/agent-skills/index.json` | Machine-readable skill index |
| `plugins/sohopay/skills/` | Open-registry skill packages (`SKILL.md` per skill) |
| `install.sh` | Deterministic non-agent installer for operators/CI |
| `scripts/validate-skills.mjs` | CI guardrails |
| `scripts/generate-llms-full.mjs` | Builds `llms-full.txt` |
| `infra/` | CDK `AgentsSkillsAiStack` for `agents.sohopay.ai` |

## Canonical endpoints

See [docs/endpoints.md](docs/endpoints.md). Public skill host uses the `sohopay.ai` Route53 zone (`agents.sohopay.ai`).

**Architecture plan:** [docs/PLAN.md](docs/PLAN.md) · **Engineering notes:** [docs/engineering-notes.md](docs/engineering-notes.md)

## Local validation

```bash
npm run validate
npm run generate:llms-full
```

## Deploy

A push to `main` or `develop` runs `.github/workflows/validate.yml`. A push to `develop` (or **Deploy agent skills** `workflow_dispatch` on `develop`) runs `.github/workflows/deploy.yml` and publishes skill markdown and `llms-full.txt` under `/skills/v1/` on `agents.sohopay.ai`. `main` does not publish.

First-time AWS bootstrap (CDK stack, GitHub secrets, first `workflow_dispatch`, go-live curls): [infra/MANUAL-BOOTSTRAP.md](infra/MANUAL-BOOTSTRAP.md). Until those secrets exist, deploy preflight skips publish.

## Security

See [SECURITY.md](SECURITY.md) for vulnerability reporting and doc-integrity guidance.

## License

Licensed under the [Apache License 2.0](LICENSE) — permissive reuse with an
explicit patent grant. These skill docs are meant to be freely fetched, read,
forked, and adapted by integrators.
