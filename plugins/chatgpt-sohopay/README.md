# SohoPay ChatGPT Plugin Package (OpenAI Plugin Directory Submission)

This directory contains the official OpenAI **Agent Plugins** submission package for SohoPay (`https://mcp.sohopay.xyz/mcp`). Publishing this package in the OpenAI Plugin Directory is required to obtain a real OpenAI-assigned `plugin_asdk_app_...` ID so end users can connect SohoPay in ChatGPT (iOS and web) with one tap via `suggest_plugins` instead of manually adding a custom MCP server.

## Package contents (bundled into the submission ZIP)

- `plugin.json` - OpenAI Agent Plugins manifest (`https://agent-plugins.org/schemas/1.0.0/plugin.schema.json`) with `extensions["com.openai"]` listing metadata, live `https://sohopay.ai` legal/support URLs, `onboardingSkill`, 5 positive review test cases, 3 negative review test cases, and release notes.
- `mcp.json` - Remote MCP server configuration (`type: "streamable-http"`, `url: "https://mcp.sohopay.xyz/mcp"`).
- `assets/logo.png` - Primary square listing icon (1024x1024 PNG).
- `assets/icon.png` - Square composer icon (400x400 PNG).
- `skills/get-started/SKILL.md` - Bundled onboarding skill.

Files intentionally **excluded** from the submission ZIP:
- `sandbox-testing.json` (private sandbox testing fixture only; never submit publicly).
- `README.md`.
- Any credentials, secrets, `clientSecret`, `test_credentials`, or `reviewer_instructions` (OpenAI rejects those in ZIPs; enter reviewer access only in the OpenAI portal's Review details form).

## Build the upload-ready ZIP

```bash
npm run build:chatgpt-plugin
```

Output: `dist/sohopay-chatgpt-plugin.zip` (validated against OpenAI's schema, field length limits, icon presence, and 5 positive / 3 negative review case rules).

## Prerequisites before connecting in the OpenAI portal

1. **Production MCP and OAuth endpoints live in DNS:** Verify `https://mcp.sohopay.xyz/.well-known/oauth-protected-resource`, `https://mcp.sohopay.xyz/mcp` (`401` with `WWW-Authenticate`), and `https://api.sohopay.xyz/.well-known/oauth-authorization-server` all resolve and respond over valid HTTPS. (As of Nov 29, 2026, `mcp.sohopay.xyz` and `api.sohopay.xyz` did not yet resolve in public DNS; deploy the production MCP/API services before clicking **Connect** in the OpenAI portal.)
2. **Domain verification support deployed:** Ensure `sohopay-mcp-server` includes `OPENAI_APPS_CHALLENGE_TOKEN` support serving plain text at `GET https://mcp.sohopay.xyz/.well-known/openai-apps-challenge`.
3. **Dedicated reviewer test account:** Create a sample-data SohoPay borrower account that signs in cleanly **without** SMS/email MFA codes, magic links, or private network access, per OpenAI's review requirements.
4. **Demo walkthrough recording:** Record a short accessible walkthrough showing OAuth sign-in, `get_context`, and the five positive test cases.

## Owner submission steps (OpenAI Plugins Developer Portal)

1. Confirm Developer / Business verification under your OpenAI organization settings (`Apps Management Write` or Owner role).
2. Open OpenAI Platform -> **Plugins** -> **Upload new or existing plugin** -> select `dist/sohopay-chatgpt-plugin.zip`.
3. Wait for **Metadata & Skills** automated checks to pass.
4. Open **MCPs** -> select `sohopay` -> click **Connect**.
5. Copy the exact challenge token OpenAI displays for `https://mcp.sohopay.xyz/.well-known/openai-apps-challenge`, set `OPENAI_APPS_CHALLENGE_TOKEN=<token>` on the production `sohopay-mcp-server` service, verify `curl -sS https://mcp.sohopay.xyz/.well-known/openai-apps-challenge` returns only the exact plain-text token, then complete **Connect** and wait for the automated tool scan.
6. Open **Metadata & Skills -> Review information -> Review details** and enter:
   - The dedicated reviewer test account credentials and sign-in instructions.
   - The accessible demo walkthrough video URL.
7. Click **Submit for review**, complete the policy attestations, and wait for OpenAI approval.
8. Once approved, click **Publish plugin** and record the OpenAI-assigned `plugin_asdk_app_...` ID.
9. Update SohoPay's public ChatGPT setup guide (`chatgpt-connect.md`) and native app prompt to instruct ChatGPT to call `suggest_plugins` with `{"plugin_ids": ["<assigned_sohopay_plugin_id>"]}` and fall back to `https://chatgpt.com/plugins/<assigned_sohopay_plugin_id>?directoryTab=openai`.

## Status and honesty guarantees

- Directory status: **not yet submitted / not yet approved**.
- Assigned SohoPay plugin ID: **none yet**. Never substitute another provider's plugin ID.
