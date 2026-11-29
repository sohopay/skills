<!-- SKILLS_BASE: set to the base URL serving these docs.
     Dev:  https://raw.githubusercontent.com/sohopay/skills/main
     Prod: https://agents.sohopay.xyz/skills/v1
     SKILLS_HOST (CDN origin): https://agents.sohopay.xyz
     Fetch order: local sticky → {SKILLS_BASE} → GitHub raw last-resort.
     Publish rewrites SKILLS_BASE to Prod and {SKILLS_HOST} to the origin. -->
<!-- Generated from plugins/sohopay/skills — do not hand-edit this file. Run npm run generate:hosted -->
SKILLS_BASE = https://raw.githubusercontent.com/sohopay/skills/main

# Skill: Internal Developer Testing Only - SohoPay Sandbox Custom MCP in ChatGPT Web

**Substitute SKILLS_BASE into every fetch URL below** — replace `{SKILLS_BASE}` with the value on the line above before running any `curl`.

# INTERNAL DEVELOPER TESTING ONLY: SohoPay Sandbox Custom MCP in ChatGPT Web

> **Audience:** Internal SohoPay engineers only. **Do NOT use this guide for end users or consumer onboarding.** Consumer users must wait for the official published integration in the OpenAI Plugin Directory.

**Environment:** SohoPay Sandbox (Read-Only). Production (`https://mcp.sohopay.xyz/mcp`) and Staging (`https://staging.mcp.sohopay.xyz/mcp`) are separate and must never be mixed with Sandbox testing.

| Setting | Value |
|---------|-------|
| Sandbox remote MCP URL | `https://sandbox.mcp.sohopay.xyz/mcp` |
| Authorization server | `https://sandbox.api.sohopay.xyz` |
| Authentication | OAuth 2.1 + PKCE (`S256`) |
| Requested scope | `session:read` (read-only account context only) |
| Read-only verification tool | `get_context` (no arguments) |
| Public ChatGPT plugin directory status | **Not submitted / not approved.** Private developer testing only. |

## Internal Developer Verification Procedure (ChatGPT Web)

1. **Add the custom MCP server in an eligible internal ChatGPT web workspace:**
   - Open [ChatGPT Plugins](https://chatgpt.com/plugins) in a workspace where custom MCP servers are enabled.
   - Select **+** -> **Add custom MCP server**.
   - Name: `SohoPay Sandbox (Dev Test)`, URL: `https://sandbox.mcp.sohopay.xyz/mcp`.
   - Select **OAuth** authentication and let ChatGPT own `state` and PKCE. Never paste tokens, API keys, passwords, or OTP codes into chat.
2. **Approve read-only consent (`session:read`):**
   - Sign in with a designated SohoPay Sandbox test borrower account.
   - Verify the consent screen requests **only `session:read`**; stop immediately on any broader scope.
3. **Verify one read-only `get_context` call in a new web chat:**
   - Start a new ChatGPT web conversation, explicitly select the connector, and call `get_context` once with no arguments.
   - Confirm the read correlates to the expected Sandbox borrower in SohoPay backend logs and UI.
   - Do **not** initiate payments, repayments, transfers, or account changes.
4. **Refresh or troubleshoot tool discovery:**
   - If the tool does not appear, open [ChatGPT Plugins](https://chatgpt.com/plugins), click **Refresh** on the connector, open a new conversation, and select the connector again.
5. **Revoke and verify fail-closed `401`:**
   - Revoke the grant in SohoPay Sandbox and disconnect in ChatGPT, then verify a fresh `get_context` call is rejected (`401`).
