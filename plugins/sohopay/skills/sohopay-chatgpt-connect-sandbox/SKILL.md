---
name: sohopay-chatgpt-connect-sandbox
description: >
  Report official ChatGPT availability status for SohoPay Sandbox and enforce environment isolation.
  Use when a user asks to connect SohoPay Sandbox in ChatGPT - not for production, Claude, Instinct,
  or internal developer custom-MCP testing.
license: Apache-2.0
metadata:
  hosted_name: chatgpt-connect-sandbox
  title: SohoPay Sandbox in ChatGPT - Availability Status
  version: "1.1"
---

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
