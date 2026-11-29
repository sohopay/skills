---
name: get-started
description: Connect a borrower's SohoPay account via OAuth and run one read-only get_context verification without initiating payments or account changes.
---

# Get started with SohoPay

Use this onboarding workflow after the user installs the SohoPay plugin in ChatGPT.

1. **Authenticate via OAuth only.** Let ChatGPT start the OAuth 2.1 + PKCE authorization flow with SohoPay. Never ask the user to paste passwords, SMS/email OTP codes, API keys, or access tokens into chat.
2. **Run one read-only verification.** Call `get_context` once with no arguments (or `whoami` if the user only asked who is signed in).
3. **Report honestly.** Summarize the real tool result: connection status, borrower identity/handle if present, credit readiness, and granted permissions. If the tool call was not executed or failed, report the exact failure instead of claiming success.
4. **Enforce safety boundaries.** Never initiate payments, repayments, transfers, or account changes during onboarding or without explicit user confirmation and the required SohoPay authorization grant.
