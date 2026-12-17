---
name: sohopay-mcp-connect-staging
description: >
  Register sohopay-staging at staging.mcp.sohopay.ai/mcp. Use when connecting staging MCP — not production.
license: Apache-2.0
metadata:
  hosted_name: mcp-connect-staging
  title: Connect to SohoPay MCP Server (Staging)
  version: "1.0"
---

**Environment: STAGING.** Server id `sohopay-staging`. Register `https://staging.mcp.sohopay.ai/mcp`. Origin `https://staging.mcp.sohopay.ai`. API `https://staging.api.sohopay.ai`. Borrower portal (web dashboard): `https://staging.borrower.sohopay.ai/`. Do not overwrite a production `sohopay` entry.

**Existing `sohopay-staging` entry:** if the harness already has `sohopay-staging` registered with any other URL (for example the retired `staging.mcp.sohopay.xyz`), remove that entry and register the URL above, then log in again. Do not keep or reuse the old URL.

**Global failure rule:** If any fetch fails (non-2xx status, HTML content, or empty body), STOP. Do not improvise. Report the exact failed URL to the operator.

Follow **sohopay-mcp-connect** (`{SKILL:sohopay-mcp-connect}`) with the staging row pinned. Harness menus: `{SKILL:sohopay-mcp-connect}` `references/harnesses.md`.
