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

**Sandboxed apps (for example Codex).** If your app runs commands in a sandbox without network access, a connection error such as `curl: (6)` or `curl: (7)` comes from the sandbox: it is not a failed fetch. Use your app's normal permission prompt to ask to run that command outside the sandbox, and ask the same way, from the start, for every later command in this setup that needs the network, the browser or files outside the current folder: fetching these docs, `npm`, `sohopay-signer`, the MCP sign-in and opening links. An approval for one command does not cover the next one. Never turn the sandbox or permission prompts off. The failure rule below applies only when the command also fails outside the sandbox, or permission is refused.

**The app rejects the request by itself.** Codex started outside a Git project answers `you cannot ask for escalated permissions` without showing the person anything. That is not a refusal by them, but it can be a rule that they or their admin chose on purpose. Tell them, in a few short lines: Codex blocked the request. To go on, they can type `/permissions`, choose **Ask for approval**, and then say "continue my SohoPay setup". With that setting Codex can ask to run a command outside its sandbox, and they answer each request. It is fine to leave the setting alone and stop here, and if an admin manages it they should ask the admin first. End the turn. When they do, run the same command again and carry on from there. Do the same if it happens again after a restart. Never change this setting yourself. When setup ends, finished or not, remind them once that they can switch back to their earlier choice in `/permissions`.

**Read every doc to its end.** Some apps, Codex among them, cut a command's output when it is long, and the missing part holds steps you need. For each doc, download it to a temporary file, then print it in parts of at most **30,000 characters** per command (`head -c 30000 <file>`, then `tail -c +30001 <file> | head -c 30000`, and so on) until you reach the end. `borrower-onboard.md` needs several parts. If any output says `truncated`, you have not read that doc: print the missing part before you act on it. One command may download several docs.

**Global failure rule:** If any fetch fails (non-2xx status, HTML content, or empty body), STOP. Do not improvise. Report the exact failed URL to the operator.

Now run the **sohopay-setup** (`{SKILLS_BASE}/setup.md`) checklist (Steps 1–6) using the staging row above for every host — never the production hosts in its examples — and do not re-follow its "for staging, load sohopay-setup-staging" redirect: you are already on the staging path. Connect via **sohopay-mcp-connect-staging** (`{SKILLS_BASE}/mcp-connect-staging.md`) or the staging row in **sohopay-mcp-connect**.

Onboarding finishes in one turn on these staging hosts when `authorize_agent` returns a `consent_url` (the challenge flow). With the onboarding hub on it returns `status: "DRAFT"` and the borrower approves on a SohoPay page (the setup page or the borrower portal): wait for it and carry on in the same turn ("Waiting for the borrower" in the onboarding-context reference of `{SKILLS_BASE}/borrower-onboard.md`). Either way, do **not** ask the operator, and do **not** wait for a chat reply, before `request_borrower_token` or before `authorize_agent`.
