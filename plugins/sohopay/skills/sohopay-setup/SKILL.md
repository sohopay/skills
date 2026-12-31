---
name: sohopay-setup
description: >
  Detect this harness, optionally install sticky SohoPay skills, and connect hosted MCP. Use when the operator asks to set up SohoPay, bootstrap agents.sohopay, or Set up https://sohopay.ai/install — not for staging-only E2E, spending, or HTTP 402.
license: Apache-2.0
metadata:
  hosted_name: setup
  title: SohoPay Agent Setup for AI Agents
  version: "1.0"
---

Execute this checklist in order. Do not write a plan, recap, or load other SohoPay skills until a step names them.

For **staging**, first load **sohopay-setup-staging** (`{SKILL:sohopay-setup-staging}`) to pin the staging row, then run this checklist against those staging hosts — do not mix production and staging hosts. If you already arrived here from **sohopay-setup-staging** with the staging row pinned, continue the checklist below; do not loop back.

CRITICAL: **sohopay-mcp-server** is the MCP runtime and **sohopay-backend** is the source of truth. Do not hold borrower private keys. MCP transports signatures only.

Default path needs **network access** and may write **MCP config only**. If the pinned signer is missing, install it and continue in this same turn. Skip sticky skills unless the operator asked. Never turn off permission prompts.

**Sandboxed apps (for example Codex).** If your app runs commands in a sandbox without network access, a connection error such as `curl: (6)` or `curl: (7)` comes from the sandbox: it is not a failed fetch. Use your app's normal permission prompt to ask to run that command outside the sandbox, and ask the same way, from the start, for every later command in this setup that needs the network, the browser or files outside the current folder: fetching these docs, `npm`, `sohopay-signer`, the MCP sign-in and opening links. An approval for one command does not cover the next one. Never turn the sandbox or permission prompts off. The failure rule below applies only when the command also fails outside the sandbox, or permission is refused.

**The app rejects the request by itself.** Codex started outside a Git project answers `you cannot ask for escalated permissions` without showing the person anything. That is not a refusal by them, but it can be a rule that they or their admin chose on purpose. Tell them, in a few short lines: Codex blocked the request. To go on, they can type `/permissions`, choose **Ask for approval**, and then say "continue my SohoPay setup". With that setting Codex can ask to run a command outside its sandbox, and they answer each request. It is fine to leave the setting alone and stop here, and if an admin manages it they should ask the admin first. End the turn. When they do, run the same command again and carry on from there. Do the same if it happens again after a restart. Never change this setting yourself. When setup ends, finished or not, remind them once that they can switch back to their earlier choice in `/permissions`.

**Read every doc to its end.** Some apps, Codex among them, cut a command's output when it is long, and the missing part holds steps you need. For each doc, download it to a temporary file, then print it in parts of at most **30,000 characters** per command (`head -c 30000 <file>`, then `tail -c +30001 <file> | head -c 30000`, and so on) until you reach the end. `borrower-onboard.md` needs several parts. If any output says `truncated`, you have not read that doc: print the missing part before you act on it. One command may download several docs.

**Global failure rule:** If any fetch fails (non-2xx status, HTML content, or empty body), STOP. Do not improvise. Report the exact failed URL and error to the operator and suggest support@sohopay.xyz.

Verify identity first: [references/prereqs.md](references/prereqs.md).

Browser consent and handoff pages (verbatim URLs, polling, harness limits): [references/browser-consent.md](references/browser-consent.md).

**Every message to the person is in plain language** — what is done, the one thing they need to do next, and where. No tool names, status codes or ids in chat. Read [references/talking-to-the-user.md](references/talking-to-the-user.md) before your first message; it changes wording only, never a step or a STOP gate.

## Checklist

- [ ] Step 1–2: harness + network-only prereqs — [references/prereqs.md](references/prereqs.md)
- [ ] Step 3: sticky skills — **skip** unless asked — [references/sticky-install.md](references/sticky-install.md)
- [ ] Signer, before MCP: if `sohopay-signer` is missing or older than the pin, run `npm i -g @sohopay/agent-signer@0.4.0` and continue. Do not stop, and do not ask the operator to reply. Never use `sudo` or change npm settings; stop if the install fails. ChatGPT skips the local signer. Details: [references/prereqs.md](references/prereqs.md)
- [ ] Step 4: activate **sohopay-mcp-connect** (`{SKILL:sohopay-mcp-connect}`). Hosted MCP origin — **production:** `https://mcp.sohopay.ai`. **Staging path:** use the staging MCP origin pinned by **sohopay-setup-staging** (`https://staging.mcp.sohopay.ai`), never the production host
- [ ] Step 5: smoke the **hosted** connection — health + read-only `get_context` (v7: `whoami` / `get_borrower_status`). A first-time agent gets the status form from `get_context` and a refusal from `whoami` ("status-only access until the borrower approves it"): both mean the connection works, so do not retry `whoami`. Do not run `npm run smoke`. Local MCP setup is currently not available
- [ ] Step 6: onboard until spendable credit — **sohopay-onboard** (`{SKILL:sohopay-onboard}`): one `get_context` step at a time until `purchasing_power.can_pay` is true. Do not wait for the first payment, and do not start one. When the request asks only to connect and authorize (the SohoPay setup prompt does), stop once the grant is ACTIVE, as **sohopay-onboard** "Connect-and-authorize only" says
- [ ] Report — [references/report.md](references/report.md). Give it even when onboarding ended the turn on a blocker (`VERIFY_IDENTITY`, `COMPLETE_PROFILE`, a status, or a borrower handoff)
- [ ] Then operate via **sohopay-human-direct** (`{SKILL:sohopay-human-direct}`). Load spend / x402 only when that checklist reaches them

Fetch order: local `sohopay-*` `SKILL.md` → `{SKILLS_BASE}` (CDN after publish) → GitHub raw last-resort. Do not fetch `llms-full.txt`.

Before approval: when `get_context` returns the status form (`borrower_id`, `operational_agent_id`, `step`, `hub.open_url`, `reauthorize`, `next_actions`), the chain is shorter: `register_agent_workload_key` with the form's `borrower_id` → `authorize_agent` with the form's `operational_agent_id` → relay `hub.open_url`, then wait for the borrower and carry on ("Waiting for the borrower" in the onboarding-context reference of `{SKILL:sohopay-onboard}`). No `register_borrower`, `whoami` or `request_borrower_token` (all refused or unneeded until the borrower approves), and never a guessed id (`{SKILL:sohopay-onboard}` "Before approval"). Otherwise:

Onboarding chain: `get_context` → `register_borrower` (store `operational_agent_id` + `terminal_id`) → `register_agent_workload_key` immediately, even with no wallet and even when `VERIFY_IDENTITY` or `COMPLETE_PROFILE` is listed → `request_borrower_token` including `credit:facility:accept` and `handle:claim` → `authorize_agent`: with a `consent_url`, open the passkey consent page and poll until the grant is ACTIVE (within-threshold grants need no wallet; above-threshold grants also need an EOA signature); with `status: "DRAFT"` (hub on), relay `summary.sentence` and `hub.open_url`, wait as "Waiting for the borrower" says, and treat `get_context` `hub.step` `DONE` as ACTIVE → repeat `get_context` and do only the current blocker (a connect-and-authorize only request stops at the ACTIVE grant instead: **sohopay-onboard** "Connect-and-authorize only"). `VERIFY_IDENTITY` is first: the borrower verifies their identity on the SohoPay setup page, never in chat; relay `hub.open_url` when it is non-null and wait, call no other tool, invent no link; with no link, report it and end the turn. `COMPLETE_PROFILE` is next, ahead of any wallet or bank step: the borrower enters legal name, date of birth and a contact email on the SohoPay page, never in chat, with no link; report it and end the turn. `CONNECT_WALLET` and `CONNECT_BANK` together: ask once, wallet or bank, then `start_browser_handoff` with that `action`. `PROVE_WALLET` plus `CONNECT_BANK`: wallet means the proof; bank means `action: CONNECT_BANK`. Never send `CONNECT_WALLET` while `PROVE_WALLET` is listed. `REVIEW_AND_ACCEPT_FACILITY`: `review_facility_offer`, open `open_url`, then re-read. When no agent-actionable step is left (`EVALUATE_CREDIT`, `REVIEW_CREDIT_OFFER`, `REPAYMENT_METHOD_REQUIRED`, `IN_REVIEW`, `INELIGIBLE`), report them as onboarded but not spend-ready and end the turn. Do not poll. `CLAIM_HANDLE`: claim a handle the borrower confirms, before ending any of the turns above. A missing handle does not block `can_pay`, but the borrower is not fully onboarded without one. Stop when `purchasing_power.can_pay` is true, report available credit, and do not start a payment. Apart from an explicit source-choice STOP, do **not** wait for a chat reply, before `request_borrower_token`; do not wait for first payment; never fabricate a passkey assertion or signature. When the borrower says "continue my SohoPay setup" (the line the SohoPay setup page gives them), call `get_context` and continue from what it lists: do a listed registration step, then route on the step (`hub.step`, or top-level `step` in the status form an agent without an ACTIVE grant gets) and `next_actions`. The line is not an approval and not a reason to propose a grant; a non-null `hub.open_url` alone is not a reason to relay it, so relay it only for the steps the borrower does on the setup page, and give that one link only, with no `start_browser_handoff` or `review_facility_offer` for the same step (`{SKILL:sohopay-onboard}`).

A payRequest (“pay” / merchant 402 URL) is consent for that payment — **sohopay-x402**. Before a **non-payRequest** payment:

> **STOP — ask the operator and wait for their reply. Do not proceed, skip, or simulate this step. Never fabricate keys, tokens, or signatures.**
