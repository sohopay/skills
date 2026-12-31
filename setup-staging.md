<!-- SKILLS_BASE: set to the base URL serving these docs.
     Dev:  https://raw.githubusercontent.com/sohopay/skills/main
     Prod: https://agents.sohopay.ai/skills/v1
     SKILLS_HOST (CDN origin): https://agents.sohopay.ai
     Fetch order: local sticky → {SKILLS_BASE} → GitHub raw last-resort.
     Publish rewrites SKILLS_BASE to Prod and {SKILLS_HOST} to the origin. -->
<!-- Generated from plugins/sohopay/skills — do not hand-edit this file. Run npm run generate:hosted -->
SKILLS_BASE = https://raw.githubusercontent.com/sohopay/skills/main

# Skill: SohoPay Agent Setup (Staging)

**Substitute SKILLS_BASE into every fetch URL below** — replace `{SKILLS_BASE}` with the value on the line above before running any `curl`.

**Environment: STAGING.** Do not register production MCP (`https://mcp.sohopay.ai`) or mix production tokens with this path.

| | Staging |
|--|---------|
| API | `https://staging.api.sohopay.ai` |
| MCP register | `https://staging.mcp.sohopay.ai/mcp` |
| MCP origin | `https://staging.mcp.sohopay.ai` |
| Server id | `sohopay-staging` |
| Borrower portal | `https://staging.borrower.sohopay.ai/` |
| Paste | `Set up https://staging.sohopay.ai/install` |

**Global failure rule:** If any fetch fails (non-2xx status, HTML content, or empty body), STOP. Do not improvise. Report the exact failed URL to the operator.

Now run the **sohopay-setup** (`{SKILLS_BASE}/setup.md`) checklist (Steps 1–6) using the staging row above for every host — never the production hosts in its examples — and do not re-follow its "for staging, load sohopay-setup-staging" redirect: you are already on the staging path. Connect via **sohopay-mcp-connect-staging** (`{SKILLS_BASE}/mcp-connect-staging.md`) or the staging row in **sohopay-mcp-connect**.

Onboarding finishes in one turn on these staging hosts when `authorize_agent` returns a `consent_url` (the challenge flow). With the onboarding hub on it returns `status: "DRAFT"` and the grant is approved on a SohoPay page. On the borrower portal approval page, wait and continue in the same turn; on the setup page, wait for the borrower to say they approved (`{SKILLS_BASE}/authorize-agent.md`). Either way, do **not** ask the operator, and do **not** wait for a chat reply, before `request_borrower_token` or before `authorize_agent`.
