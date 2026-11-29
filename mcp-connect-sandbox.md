<!-- SKILLS_BASE: set to the base URL serving these docs.
     Dev:  https://raw.githubusercontent.com/sohopay/skills/main
     Prod: https://agents.sohopay.xyz/skills/v1
     SKILLS_HOST (CDN origin): https://agents.sohopay.xyz
     Fetch order: local sticky → {SKILLS_BASE} → GitHub raw last-resort.
     Publish rewrites SKILLS_BASE to Prod and {SKILLS_HOST} to the origin. -->
<!-- Generated from plugins/sohopay/skills — do not hand-edit this file. Run npm run generate:hosted -->
SKILLS_BASE = https://raw.githubusercontent.com/sohopay/skills/main

# Skill: Connect to SohoPay MCP Server (Sandbox Read-Only)

**Substitute SKILLS_BASE into every fetch URL below** — replace `{SKILLS_BASE}` with the value on the line above before running any `curl`.

**Environment: SANDBOX (READ-ONLY).** Server id `sohopay-sandbox`. MCP URL `https://sandbox.mcp.sohopay.xyz/mcp`. Origin `https://sandbox.mcp.sohopay.xyz`. Authorization server / API `https://sandbox.api.sohopay.xyz`. Initial permission `session:read`. Do not overwrite production (`sohopay`) or staging (`sohopay-staging`) entries.

**Global failure rule:** If any fetch fails (non-2xx status, HTML content, or empty body), STOP. Do not improvise. Report the exact failed URL to the operator.

## Host connection rules

The MCP client must initiate OAuth 2.1 + PKCE and own its `state` and PKCE verifier. Never invent or manually assemble an `/authorize` URL.

- **Claude.ai (web) and Claude mobile/desktop:** Use Claude's built-in remote Connectors UI (Settings -> Connectors -> Add custom connector, or `https://claude.ai/customize/connectors`), set URL to `https://sandbox.mcp.sohopay.xyz/mcp`, complete OAuth consent for `session:read`, and enable the connector in the active conversation. Do NOT run `claude mcp add` CLI commands for Claude.ai or Claude mobile.
- **ChatGPT (web/desktop):** Requires an eligible paid plan or workspace where custom MCP connectors / Developer Mode are enabled by the user or workspace admin. Create the custom MCP connector in ChatGPT Settings -> Apps/Connectors with URL `https://sandbox.mcp.sohopay.xyz/mcp` and Authentication `OAuth`, complete browser consent for `session:read`, refresh approved tool definitions if tools do not appear, and select the connector in the active conversation. Do not assume mobile connector availability or public directory approval without verifying in the target client.
- **CLI / IDE hosts (Claude Code, Cursor, Codex, Hermes):** Follow the OAuth section of **sohopay-mcp-connect** (`{SKILLS_BASE}/mcp-connect.md`) using `https://sandbox.mcp.sohopay.xyz/mcp` and `sohopay-sandbox`.

## Read-only verification

1. Discovery check (expected unauthenticated responses):
   - `GET https://sandbox.mcp.sohopay.xyz/.well-known/oauth-protected-resource` returns HTTP `200` advertising `resource: "https://sandbox.mcp.sohopay.xyz/mcp"` and `authorization_servers: ["https://sandbox.api.sohopay.xyz"]`.
   - `GET https://sandbox.api.sohopay.xyz/.well-known/oauth-authorization-server` returns HTTP `200` advertising `scopes_supported: ["session:read"]` and `code_challenge_methods_supported: ["S256"]`.
   - An unauthenticated request to `https://sandbox.mcp.sohopay.xyz/mcp` returns HTTP `401` with `WWW-Authenticate: Bearer ... resource_metadata="https://sandbox.mcp.sohopay.xyz/.well-known/oauth-protected-resource"`. Treat that `401` as normal OAuth discovery, not an outage.
2. Authenticated check:
   - Confirm `tools/list` exposes only read-only tools (`get_context`, `whoami`).
   - Call `get_context` once with no arguments.
   - Stop after reporting the verified read-only summary. Do NOT install `@sohopay/agent-signer`, register a terminal, create workload keys, request credit, or authorize payments.
