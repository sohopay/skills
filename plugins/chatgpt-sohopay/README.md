# SohoPay ChatGPT Plugin / Remote MCP Package

This directory contains source templates for a SohoPay integration over remote MCP and OAuth 2.1 + PKCE. A repository checkout is not an installed or published ChatGPT plugin. Validate any public candidate against [OpenAI’s current package and review requirements](https://developers.openai.com/plugins/deploy/submission) before submission; do not submit this production template as a sandbox plugin.

## Files

- `plugin.json` - public package metadata targeting production (`https://mcp.sohopay.xyz`) with OAuth 2.1 + PKCE discovery and optional skill URLs.
- `mcp.json` - remote MCP server definition (`streamable-http`, `oauth`).
- `sandbox-testing.json` - **private sandbox testing only** (`https://sandbox.mcp.sohopay.xyz/mcp`, authorization server `https://sandbox.api.sohopay.xyz`, initial scope `session:read`, permitted tools `get_context` and `whoami`). Keep strictly separate from public directory submission.

## Status and Honesty Guarantees

- Directory approval: **not submitted / not approved**.
- ChatGPT mobile compatibility: **not claimed** until verified end-to-end on the target mobile client.
- Verified SohoPay plugin ID or install link: **none recorded here**. Do not substitute another provider’s ID or link.

## Private sandbox test (ChatGPT web)

1. In the intended eligible workspace on [ChatGPT web](https://chatgpt.com/plugins), use **Add custom MCP server**. Permissions depend on the plan and workspace; use [OpenAI’s instructions](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt) if that option is absent.
2. Use `https://sandbox.mcp.sohopay.xyz/mcp` and OAuth. Let ChatGPT start OAuth and own its `state` and PKCE verifier. Use the exact callback assigned by ChatGPT; the shared redirect in the sandbox fixture is not a substitute for the real assigned callback.
3. Sign in with a designated SohoPay Sandbox borrower. Approve only `session:read`; stop on any broader scope. Do not paste a password, OTP, access token or API key into chat.
4. Select SohoPay Sandbox in a **new web chat** and check that the read-only tool is offered. Refresh the connector’s tool definitions if the host supports it. A prompt, browser return, or consent screen is not proof of tool availability.
5. Call `get_context` once without arguments. Confirm the expected borrower privately, and match the successful call to the correct backend connection. Do not initiate a payment, repayment, transfer or account change.
6. Only after web succeeds, repeat in the intended iPhone conversation. If the integration is not selectable there, use web and report the mobile compatibility gap. In SohoPay and the host, use the existing revoke/disconnect controls for the approved test grant; verify that the previous grant no longer authorizes a read before reconnecting.

**Verification prompt (after selecting the integration):**

> Use the selected SohoPay Sandbox integration to call `get_context` once for a read-only connection check. Report whether the tool actually ran and the granted permissions. If it is unavailable, say so and stop. Do not make account changes or initiate payments, repayments or transfers.
