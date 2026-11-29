<!-- SKILLS_BASE: set to the base URL serving these docs.
     Dev:  https://raw.githubusercontent.com/sohopay/skills/main
     Prod: https://agents.sohopay.xyz/skills/v1
     SKILLS_HOST (CDN origin): https://agents.sohopay.xyz
     Fetch order: local sticky → {SKILLS_BASE} → GitHub raw last-resort.
     Publish rewrites SKILLS_BASE to Prod and {SKILLS_HOST} to the origin. -->
<!-- Generated from plugins/sohopay/skills — do not hand-edit this file. Run npm run generate:hosted -->
SKILLS_BASE = https://raw.githubusercontent.com/sohopay/skills/main

# Skill: Connect Instinct (instinct.com) to SohoPay Sandbox (Read-Only)

**Substitute SKILLS_BASE into every fetch URL below** — replace `{SKILLS_BASE}` with the value on the line above before running any `curl`.

**Assistant:** Existing user assistant at `instinct.com`, reached through the user's own Instinct Messages conversation.
**Environment:** SohoPay Sandbox (Read-Only).
**Separate integrations:** This flow is for `instinct.com` + Instinct Vault. It is **not** the SohoPay-owned Inkbox `@sohopay` bot and does **not** alter the OAuth-only remote MCP endpoint (`https://sandbox.mcp.sohopay.xyz/mcp`) used by ChatGPT and Claude.

| Setting | Value |
|---------|-------|
| Read-only account context endpoint | `GET https://sandbox.api.sohopay.xyz/api/v1/agent-context` |
| Credential type | SohoPay-issued revocable read-only API credential (`sk_instinct_ro_...`) |
| Credential header | `Authorization: Bearer <SOHOPAY_INSTINCT_API_KEY>` (or `X-API-Key: <SOHOPAY_INSTINCT_API_KEY>`) |
| Granted permission | `session:read` (read-only account context only) |

## Security rules (mandatory)

1. **Never ask for credentials in Messages text.** Request the user's SohoPay read-only API credential **only through Instinct's own Vault**.
2. **Never ask for passkeys, passwords, OTP codes, or wallet private keys.**
3. **Read-only only.** Payments, repayments, transfers, credit requests, and spending grants are blocked for `sk_instinct_ro_` credentials. Do not attempt write calls.
4. **Saving a credential in Vault is not verification.** The SohoPay app only marks Instinct as **Connected** after Instinct executes a real authorized `GET /api/v1/agent-context` call that returns HTTP `200`.

## Step-by-step instructions for Instinct

1. **Request the credential through Instinct's Vault:**
   - Ask the user through Instinct's own secure Vault to store a SohoPay Sandbox read-only API credential (`sk_instinct_ro_...`), which the user generates inside the authenticated SohoPay Sandbox app under **Assistants -> Instinct**.
   - Note: Instinct's Vault entry field may be labeled **Password**. The user must store the complete SohoPay-issued read-only API credential (`sk_instinct_ro_...`) in that Vault field - never an arbitrary password, SohoPay login password, passkey, or OTP code.
2. **Verify with one read-only account check:**
   - Once the credential is available in Instinct's Vault, perform one HTTP request:
     ```bash
     curl -fsSL \
       -H "Authorization: Bearer $SOHOPAY_INSTINCT_API_KEY" \
       https://sandbox.api.sohopay.xyz/api/v1/agent-context
     ```
   - Confirm HTTP `200` and summarize the borrower's handle, credit status, and available credit concisely in Messages.
   - If the response is HTTP `401`, authentication failed. Distinguish missing or invalid credentials from expired or revoked credentials whenever SohoPay provides a specific reason in the error payload; if SohoPay returns a generic `UNAUTHENTICATED` response without a narrower cause, report that authentication failed (missing, invalid, expired, or revoked credential) and ask the user to verify or rotate the credential in SohoPay rather than retrying in a loop.
   - If the response is HTTP `403`, authorization or route/scope access was denied for this credential (for example, `ASSISTANT_CREDENTIAL_SCOPE_RESTRICTED` on a route outside `GET /api/v1/agent-context`, insufficient scope, or an account policy denial). Do not describe every `403` as an attempted write; report the denied route and server reason accurately and stop.
3. **Stop after verifying the read.** Do not initiate payments, transfers, credit applications, or spending setup.
