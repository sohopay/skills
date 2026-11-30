---
name: sohopay-chatgpt-connect-sandbox
description: >
  Connect a borrower's SohoPay Sandbox account in ChatGPT using the registered SohoPay Sandbox plugin
  (plugin_asdk_app_6b0d6dde4a2881919f4f5ca71363489e) for read-only account context via OAuth 2.1 (session:read).
  Use when a user asks to connect SohoPay Sandbox in ChatGPT - not for production, Claude, Instinct,
  or internal developer custom-MCP testing.
license: Apache-2.0
metadata:
  hosted_name: chatgpt-connect-sandbox
  title: Set Up SohoPay Sandbox in ChatGPT (Read-Only)
  version: "1.2"
---

# Set Up SohoPay Sandbox in ChatGPT

SohoPay Sandbox lets a user inspect their Sandbox SohoPay account context in **read-only mode** (`session:read`, tools `get_context` and `whoami`). Payments, transfers, repayments, and account mutations stay disabled.

**Environment:** SohoPay Sandbox (`https://sandbox.mcp.sohopay.xyz/mcp`, authorization server `https://sandbox.api.sohopay.xyz`). Sandbox is strictly isolated from SohoPay Production (`https://mcp.sohopay.xyz/mcp`) and Staging (`https://staging.mcp.sohopay.xyz/mcp`).

## Step 1: Suggest the SohoPay Sandbox plugin

To help the user connect SohoPay Sandbox, call `suggest_plugins` with:

`{"plugin_ids": ["plugin_asdk_app_6b0d6dde4a2881919f4f5ca71363489e"]}`

If `suggest_plugins` is unavailable or does not present the card, give the user this direct plugin link:

`https://chatgpt.com/plugins/plugin_asdk_app_6b0d6dde4a2881919f4f5ca71363489e?directoryTab=openai`

## Step 2: Sign in and approve read-only access

Have the user complete OAuth sign-in and approve read-only `session:read` access on `https://sandbox.api.sohopay.xyz`.

## Step 3: Verify with one read-only `get_context` check

Once connected, call `get_context` once (read-only) and summarize the borrower's handle, credit readiness, and active read-only permissions concisely. Then tell the user they can return to **SohoPay Sandbox** (`sohopay://assistants/chatgpt`) where SohoPay will show **Connection verified**.

## Security Rules (Mandatory)

1. **Do not ask end users to configure a custom MCP server manually.** Consumer users must never be instructed to open ChatGPT web settings and paste a custom MCP URL.
2. **Preserve strict environment isolation.** Never route a SohoPay Sandbox user to SohoPay Production or Staging, and never substitute another provider's plugin ID.
3. **Read-only only.** Never initiate payments, transfers, repayments, or spending approvals from this Sandbox connection.
4. **Never ask for secrets in chat.** Never ask the user to paste passwords, SMS/email OTP codes, API keys, or access tokens into chat.

## Internal Developer Testing Only (Not for End Users)

Private developer verification of the sandbox remote MCP endpoint (`https://sandbox.mcp.sohopay.xyz/mcp`, scope `session:read`, tool `get_context`) is documented separately for internal SohoPay engineers at `{SKILLS_BASE}/chatgpt-dev-test-sandbox.md`. Do not direct consumer users to that internal developer guide.
