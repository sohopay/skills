# SohoPay ChatGPT Plugin / Remote MCP Package

This package defines the distributable SohoPay ChatGPT plugin metadata referencing SohoPay's hosted remote MCP server over OAuth 2.1 + PKCE.

## Files

- `plugin.json` - public package metadata targeting production (`https://mcp.sohopay.xyz`) with OAuth 2.1 + PKCE discovery and optional skill URLs.
- `mcp.json` - remote MCP server definition (`streamable-http`, `oauth`).
- `sandbox-testing.json` - **private sandbox testing only** (`https://sandbox.mcp.sohopay.xyz/mcp`, authorization server `https://sandbox.api.sohopay.xyz`, initial scope `session:read`, permitted tools `get_context` and `whoami`). Keep strictly separate from public directory submission.

## Status and Honesty Guarantees

- Directory approval: **not submitted / not approved**.
- ChatGPT mobile compatibility: **not claimed** until verified end-to-end on the target mobile client.
- Private sandbox setup (ChatGPT web Developer Mode):
  1. Enable Developer Mode / custom MCP connectors in ChatGPT Settings (requires eligible paid plan or workspace admin permission).
  2. Create a custom connector pointing to `https://sandbox.mcp.sohopay.xyz/mcp` with Authentication = `OAuth`.
  3. Complete browser OAuth consent for `session:read` (let ChatGPT start OAuth and own its `state` and PKCE verifier).
  4. Refresh approved tool definitions in connector settings if `get_context` is missing or stale.
  5. Select the connector in the active conversation and call `get_context` once to verify the read-only connection.
