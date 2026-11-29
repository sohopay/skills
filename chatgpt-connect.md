<!-- SKILLS_BASE: set to the base URL serving these docs.
     Dev:  https://raw.githubusercontent.com/sohopay/skills/main
     Prod: https://agents.sohopay.xyz/skills/v1
     SKILLS_HOST (CDN origin): https://agents.sohopay.xyz
     Fetch order: local sticky → {SKILLS_BASE} → GitHub raw last-resort.
     Publish rewrites SKILLS_BASE to Prod and {SKILLS_HOST} to the origin. -->
<!-- Generated from plugins/sohopay/skills — do not hand-edit this file. Run npm run generate:hosted -->
SKILLS_BASE = https://raw.githubusercontent.com/sohopay/skills/main

# Skill: Connect SohoPay in ChatGPT

**Substitute SKILLS_BASE into every fetch URL below** — replace `{SKILLS_BASE}` with the value on the line above before running any `curl`.

# Connect SohoPay in ChatGPT

**Status:** **ChatGPT integration not yet available.**

**Environment:** SohoPay Production (`https://mcp.sohopay.xyz/mcp`). Sandbox (`https://sandbox.mcp.sohopay.xyz/mcp`) and Staging (`https://staging.mcp.sohopay.xyz/mcp`) are strictly isolated and must never be mixed with Production.

## Current Directory Availability

- **OpenAI Plugin Directory status:** Pending production endpoint deployment and OpenAI Plugin Directory publication.
- **Assigned SohoPay plugin ID:** None published yet. Do **not** invent a plugin ID or substitute another provider's ID.
- **Consumer rule:** End users must **not** be instructed to manually configure a custom MCP server URL.

Until SohoPay is approved and published in the OpenAI Plugin Directory:

1. Check whether an official SohoPay integration is available in this ChatGPT account.
2. If SohoPay is **not** yet available in the directory or active tools, report clearly that the official SohoPay ChatGPT integration is not yet available and stop without making any account or payment changes.
3. Never ask the user to paste passwords, SMS/email OTP codes, API keys, or access tokens into chat.

## Once Published (Native Connection Flow)

Once OpenAI assigns and publishes SohoPay's real `plugin_asdk_app_...` identifier, this document will be updated with SohoPay's verified `suggest_plugins` call and directory installation link (`https://chatgpt.com/plugins/<assigned_id>?directoryTab=openai`) so ChatGPT renders its native **Connect SohoPay** flow directly in conversation.

## First Verification Check (Read-Only)

After the user completes OAuth 2.1 + PKCE sign-in and consent inside ChatGPT:

1. Call `get_context` once with no arguments.
2. Report the real tool output: connection status, borrower identity if present, credit readiness, and granted permissions.
3. Do **not** initiate payments, repayments, transfers, or account changes during setup verification.

## Reconnect or Revoke

To revoke access, disconnect SohoPay in ChatGPT settings and revoke the grant inside the SohoPay app. After revocation, verify that a fresh `get_context` call is rejected (`401`) before reconnecting.
