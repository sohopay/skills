---
name: get-started
description: Connect a borrower's SohoPay Sandbox account via OAuth (session:read) and run one read-only get_context verification without initiating payments or account changes.
---

# Get started with SohoPay Sandbox (Read-Only)

Use this onboarding workflow after the user connects SohoPay Sandbox in ChatGPT.

1. **Authenticate via OAuth only (`session:read`).** Let ChatGPT start the OAuth 2.1 + PKCE flow against SohoPay Sandbox (`https://sandbox.mcp.sohopay.xyz/mcp`). Never ask the user to paste passwords, SMS/email OTP codes, API keys, or access tokens into chat.
2. **Run one read-only verification.** Call `get_context` once with no arguments (or `whoami` if the user only asked who is signed in).
3. **Report honestly.** Summarize the real tool result: connection status, borrower identity, readiness, and granted `session:read` permission. If the call failed or did not run, report that clearly.
4. **Strict read-only boundary.** Never attempt payments, repayments, transfers, or account mutations.
