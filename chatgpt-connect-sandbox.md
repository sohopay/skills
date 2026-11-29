<!-- SKILLS_BASE: set to the base URL serving these docs.
     Dev:  https://raw.githubusercontent.com/sohopay/skills/main
     Prod: https://agents.sohopay.xyz/skills/v1
     SKILLS_HOST (CDN origin): https://agents.sohopay.xyz
     Fetch order: local sticky → {SKILLS_BASE} → GitHub raw last-resort.
     Publish rewrites SKILLS_BASE to Prod and {SKILLS_HOST} to the origin. -->
<!-- Generated from plugins/sohopay/skills — do not hand-edit this file. Run npm run generate:hosted -->
SKILLS_BASE = https://raw.githubusercontent.com/sohopay/skills/main

# Skill: SohoPay Sandbox in ChatGPT - Availability Status

**Substitute SKILLS_BASE into every fetch URL below** — replace `{SKILLS_BASE}` with the value on the line above before running any `curl`.

# SohoPay Sandbox in ChatGPT

**Status:** **ChatGPT integration not yet available** for SohoPay Sandbox.

**Environment:** SohoPay Sandbox (`https://sandbox.mcp.sohopay.xyz/mcp`, authorization server `https://sandbox.api.sohopay.xyz`). Sandbox is strictly isolated from SohoPay Production (`https://mcp.sohopay.xyz/mcp`) and Staging (`https://staging.mcp.sohopay.xyz/mcp`).

## Required Behavior

1. **Do not ask end users to configure a custom MCP server manually.** Consumer users must never be instructed to open ChatGPT web settings and paste a custom MCP URL.
2. **Preserve strict environment isolation.** Do **not** silently connect a SohoPay Sandbox borrower to a production integration, and do **not** claim an official Sandbox ChatGPT plugin exists without a verified OpenAI Plugin Directory registration.
3. **Do not fabricate plugin IDs or results.** No official SohoPay Sandbox plugin ID is registered in the OpenAI Plugin Directory. Do not call `suggest_plugins` with a guessed ID or another provider's ID.
4. **Report honestly and stop safely.** Tell the user clearly that the official ChatGPT integration for SohoPay Sandbox is not yet available, confirm that no OAuth sign-in, `get_context` read, payment, repayment, transfer, or account change occurred, and stop.
5. **Never ask for secrets in chat.** Never ask the user to paste passwords, SMS/email OTP codes, API keys, or access tokens into chat.

## Internal Developer Testing Only (Not for End Users)

Private developer verification of the sandbox remote MCP endpoint (`https://sandbox.mcp.sohopay.xyz/mcp`, scope `session:read`, tool `get_context`) is documented separately for internal SohoPay engineers at `{SKILLS_BASE}/chatgpt-dev-test-sandbox.md`. Do not direct consumer users to that internal developer guide.
