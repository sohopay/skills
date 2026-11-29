<!-- SKILLS_BASE: set to the base URL serving these docs.
     Dev:  https://raw.githubusercontent.com/sohopay/skills/main
     Prod: https://agents.sohopay.xyz/skills/v1
     SKILLS_HOST (CDN origin): https://agents.sohopay.xyz
     Fetch order: local sticky → {SKILLS_BASE} → GitHub raw last-resort.
     Publish rewrites SKILLS_BASE to Prod and {SKILLS_HOST} to the origin. -->
<!-- Generated from plugins/sohopay/skills — do not hand-edit this file. Run npm run generate:hosted -->
SKILLS_BASE = https://raw.githubusercontent.com/sohopay/skills/main

# Skill: Set up SohoPay Sandbox in ChatGPT (Read-Only)

**Substitute SKILLS_BASE into every fetch URL below** — replace `{SKILLS_BASE}` with the value on the line above before running any `curl`.

**Assistant:** ChatGPT (private Sandbox testing over remote MCP + OAuth 2.1 + PKCE).
**Environment:** SohoPay Sandbox (Read-Only). Production (`https://mcp.sohopay.xyz`) is separate and must not be mixed with Sandbox testing.

| Setting | Value |
|---------|-------|
| Sandbox remote MCP URL | `https://sandbox.mcp.sohopay.xyz/mcp` |
| Authorization server | `https://sandbox.api.sohopay.xyz` |
| Authentication | OAuth 2.1 + PKCE (`S256`) |
| Requested scope | `session:read` (read-only account context only) |
| Read-only verification tool | `get_context` (no arguments) |
| Public ChatGPT plugin directory status | **Not submitted / not approved yet.** No public SohoPay plugin ID or one-click directory install link exists yet. Do not invent a plugin ID or call `suggest_plugins` with an unverified ID. |

## How to connect SohoPay Sandbox in ChatGPT

1. **Add the custom MCP server on ChatGPT web (private sandbox testing):**
   - Open [ChatGPT Plugins](https://chatgpt.com/plugins) in an eligible paid plan or workspace where custom MCP servers are enabled.
   - Select **+** -> **Add custom MCP server**.
   - Enter a clear name such as `SohoPay Sandbox` and set the MCP server URL to `https://sandbox.mcp.sohopay.xyz/mcp`.
   - Select **OAuth** authentication and let ChatGPT start OAuth and own its `state` and PKCE verifier (do not paste tokens, API keys, passwords, or OTP codes into chat).
   - If **Add custom MCP server** is missing, check plan/workspace eligibility and admin permissions using [OpenAI's custom MCP guide](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt).
2. **Sign in and approve read-only consent:**
   - Sign in with your SohoPay Sandbox borrower account (passkey / verified sandbox login).
   - Confirm the consent screen requests **only `session:read`**; stop immediately if broader permissions are requested.
3. **Run one read-only verification in a new chat:**
   - Start a new ChatGPT web conversation, type `@` (or open the conversation tools selector), and enable/select **SohoPay Sandbox**.
   - Call `get_context` once with no arguments.
   - Report the connection status, granted permissions (`session:read`), and read-only account summary.
   - Do **not** initiate payments, repayments, transfers, credit applications, or account changes.
   - Verify on ChatGPT web first before checking iPhone, because private custom MCP servers may not appear on mobile.

## If the SohoPay tool is unavailable

- Opening ChatGPT, pre-filling a prompt, or completing OAuth consent does **not** guarantee the connector is enabled in the current conversation.
- Open [ChatGPT Plugins](https://chatgpt.com/plugins), locate your `SohoPay Sandbox` custom MCP connection, select **Refresh** to reload tool metadata, then open a **new conversation** and explicitly select `SohoPay Sandbox`.
- If the connector still cannot be selected or `get_context` is unavailable, report clearly that the SohoPay Sandbox integration is not available in this conversation and **stop** without inventing results or making account changes.

## How to reconnect or revoke access

- **Revoke in SohoPay:** Open the authenticated **SohoPay Sandbox** app -> **Assistants -> ChatGPT -> Disconnect**. SohoPay immediately revokes the OAuth grant so subsequent MCP calls fail with HTTP `401`.
- **Disconnect / reconnect in ChatGPT:** Remove or disconnect `SohoPay Sandbox` in [ChatGPT Plugins](https://chatgpt.com/plugins), confirm a fresh `get_context` call is no longer authorized, then reconnect via OAuth and run one fresh `get_context` check.
