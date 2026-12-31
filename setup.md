<!-- SKILLS_BASE: set to the base URL serving these docs.
     Dev:  https://raw.githubusercontent.com/sohopay/skills/main
     Prod: https://agents.sohopay.ai/skills/v1
     SKILLS_HOST (CDN origin): https://agents.sohopay.ai
     Fetch order: local sticky → {SKILLS_BASE} → GitHub raw last-resort.
     Publish rewrites SKILLS_BASE to Prod and {SKILLS_HOST} to the origin. -->
<!-- Generated from plugins/sohopay/skills — do not hand-edit this file. Run npm run generate:hosted -->
SKILLS_BASE = https://raw.githubusercontent.com/sohopay/skills/main

# Skill: SohoPay Agent Setup for AI Agents

**Substitute SKILLS_BASE into every fetch URL below** — replace `{SKILLS_BASE}` with the value on the line above before running any `curl`.

Execute this checklist in order. Do not write a plan, recap, or load other SohoPay skills until a step names them.

For **staging**, first load **sohopay-setup-staging** (`{SKILLS_BASE}/setup-staging.md`) to pin the staging row, then run this checklist against those staging hosts — do not mix production and staging hosts. If you already arrived here from **sohopay-setup-staging** with the staging row pinned, continue the checklist below; do not loop back.

CRITICAL: **sohopay-mcp-server** is the MCP runtime and **sohopay-backend** is the source of truth. Do not hold borrower private keys. MCP transports signatures only.

Default path needs **network access** and may write **MCP config only**. If the pinned signer is missing, install it and continue in this same turn. Skip sticky skills unless the operator asked. Never turn off permission prompts.

**Sandboxed apps (for example Codex).** If your app runs commands in a sandbox without network access, a connection error such as `curl: (6)` or `curl: (7)` comes from the sandbox: it is not a failed fetch. Use your app's normal permission prompt to ask to run that command outside the sandbox, and ask the same way, from the start, for every later command in this setup that needs the network, the browser or files outside the current folder: fetching these docs, `npm`, `sohopay-signer`, the MCP sign-in and opening links. An approval for one command does not cover the next one. Never turn the sandbox or permission prompts off. The failure rule below applies only when the command also fails outside the sandbox, or permission is refused.

**The app rejects the request by itself.** Codex started outside a Git project answers `you cannot ask for escalated permissions` without showing the person anything. That is not a refusal by them, but it can be a rule that they or their admin chose on purpose. Tell them, in a few short lines: Codex blocked the request. To go on, they can type `/permissions`, choose **Ask for approval**, and then say "continue my SohoPay setup". With that setting Codex can ask to run a command outside its sandbox, and they answer each request. It is fine to leave the setting alone and stop here, and if an admin manages it they should ask the admin first. End the turn. When they do, run the same command again and carry on from there. Do the same if it happens again after a restart. Never change this setting yourself. When setup ends, finished or not, remind them once that they can switch back to their earlier choice in `/permissions`.

**Read every doc to its end.** Some apps, Codex among them, cut a command's output when it is long, and the missing part holds steps you need. For each doc, download it to a temporary file, then print it in parts of at most **30,000 characters** per command (`head -c 30000 <file>`, then `tail -c +30001 <file> | head -c 30000`, and so on) until you reach the end. `borrower-onboard.md` needs several parts. If any output says `truncated`, you have not read that doc: print the missing part before you act on it. One command may download several docs.

**Global failure rule:** If any fetch fails (non-2xx status, HTML content, or empty body), STOP. Do not improvise. Report the exact failed URL and error to the operator and suggest support@sohopay.xyz.

Verify identity first: [references/prereqs.md](#hosted-reference-prereqs).

Browser consent and handoff pages (verbatim URLs, polling, harness limits): [references/browser-consent.md](#hosted-reference-browser-consent).

**Every message to the person is in plain language** — what is done, the one thing they need to do next, and where. No tool names, status codes or ids in chat. Read [references/talking-to-the-user.md](#hosted-reference-talking-to-the-user) before your first message; it changes wording only, never a step or a STOP gate.

## Checklist

- [ ] Step 1–2: harness + network-only prereqs — [references/prereqs.md](#hosted-reference-prereqs)
- [ ] Step 3: sticky skills — **skip** unless asked — [references/sticky-install.md](#hosted-reference-sticky-install)
- [ ] Signer, before MCP: if `sohopay-signer` is missing or older than the pin, run `npm i -g @sohopay/agent-signer@0.4.0` and continue. Do not stop, and do not ask the operator to reply. Never use `sudo` or change npm settings; stop if the install fails. ChatGPT skips the local signer. Details: [references/prereqs.md](#hosted-reference-prereqs)
- [ ] Step 4: activate **sohopay-mcp-connect** (`{SKILLS_BASE}/mcp-connect.md`). Hosted MCP origin — **production:** `https://mcp.sohopay.ai`. **Staging path:** use the staging MCP origin pinned by **sohopay-setup-staging** (`https://staging.mcp.sohopay.ai`), never the production host
- [ ] Step 5: smoke the **hosted** connection — health + read-only `get_context` (v7: `whoami` / `get_borrower_status`). A first-time agent gets the status form from `get_context` and a refusal from `whoami` ("status-only access until the borrower approves it"): both mean the connection works, so do not retry `whoami`. Do not run `npm run smoke`. Local MCP setup is currently not available
- [ ] Step 6: onboard until spendable credit — **sohopay-onboard** (`{SKILLS_BASE}/borrower-onboard.md`): one `get_context` step at a time until `purchasing_power.can_pay` is true. Do not wait for the first payment, and do not start one. When the request asks only to connect and authorize (the SohoPay setup prompt does), stop once the grant is ACTIVE, as **sohopay-onboard** "Connect-and-authorize only" says
- [ ] Report — [references/report.md](#hosted-reference-report). Give it even when onboarding ended the turn on a blocker (`VERIFY_IDENTITY`, `COMPLETE_PROFILE`, a status, or a borrower handoff)
- [ ] Then operate via **sohopay-human-direct** (`{SKILLS_BASE}/human-direct-flow.md`). Load spend / x402 only when that checklist reaches them

Fetch order: local `sohopay-*` `SKILL.md` → `{SKILLS_BASE}` (CDN after publish) → GitHub raw last-resort. Do not fetch `llms-full.txt`.

Before approval: when `get_context` returns the status form (`borrower_id`, `operational_agent_id`, `step`, `hub.open_url`, `reauthorize`, `next_actions`), the chain is shorter: `register_agent_workload_key` with the form's `borrower_id` → `authorize_agent` with the form's `operational_agent_id` → relay `hub.open_url`, then wait for the borrower and carry on ("Waiting for the borrower" in the onboarding-context reference of `{SKILLS_BASE}/borrower-onboard.md`). No `register_borrower`, `whoami` or `request_borrower_token` (all refused or unneeded until the borrower approves), and never a guessed id (`{SKILLS_BASE}/borrower-onboard.md` "Before approval"). Otherwise:

Onboarding chain: `get_context` → `register_borrower` (store `operational_agent_id` + `terminal_id`) → `register_agent_workload_key` immediately, even with no wallet and even when `VERIFY_IDENTITY` or `COMPLETE_PROFILE` is listed → `request_borrower_token` including `credit:facility:accept` and `handle:claim` → `authorize_agent`: with a `consent_url`, open the passkey consent page and poll until the grant is ACTIVE (within-threshold grants need no wallet; above-threshold grants also need an EOA signature); with `status: "DRAFT"` (hub on), relay `summary.sentence` and `hub.open_url`, wait as "Waiting for the borrower" says, and treat `get_context` `hub.step` `DONE` as ACTIVE → repeat `get_context` and do only the current blocker (a connect-and-authorize only request stops at the ACTIVE grant instead: **sohopay-onboard** "Connect-and-authorize only"). `VERIFY_IDENTITY` is first: the borrower verifies their identity on the SohoPay setup page, never in chat; relay `hub.open_url` when it is non-null and wait, call no other tool, invent no link; with no link, report it and end the turn. `COMPLETE_PROFILE` is next, ahead of any wallet or bank step: the borrower enters legal name, date of birth and a contact email on the SohoPay page, never in chat, with no link; report it and end the turn. `CONNECT_WALLET` and `CONNECT_BANK` together: ask once, wallet or bank, then `start_browser_handoff` with that `action`. `PROVE_WALLET` plus `CONNECT_BANK`: wallet means the proof; bank means `action: CONNECT_BANK`. Never send `CONNECT_WALLET` while `PROVE_WALLET` is listed. `REVIEW_AND_ACCEPT_FACILITY`: `review_facility_offer`, open `open_url`, then re-read. When no agent-actionable step is left (`EVALUATE_CREDIT`, `REVIEW_CREDIT_OFFER`, `REPAYMENT_METHOD_REQUIRED`, `IN_REVIEW`, `INELIGIBLE`), report them as onboarded but not spend-ready and end the turn. Do not poll. `CLAIM_HANDLE`: claim a handle the borrower confirms, before ending any of the turns above. A missing handle does not block `can_pay`, but the borrower is not fully onboarded without one. Stop when `purchasing_power.can_pay` is true, report available credit, and do not start a payment. Apart from an explicit source-choice STOP, do **not** wait for a chat reply, before `request_borrower_token`; do not wait for first payment; never fabricate a passkey assertion or signature. When the borrower says "continue my SohoPay setup" (the line the SohoPay setup page gives them), call `get_context` and continue from what it lists: do a listed registration step, then route on the step (`hub.step`, or top-level `step` in the status form an agent without an ACTIVE grant gets) and `next_actions`. The line is not an approval and not a reason to propose a grant; a non-null `hub.open_url` alone is not a reason to relay it, so relay it only for the steps the borrower does on the setup page, and give that one link only, with no `start_browser_handoff` or `review_facility_offer` for the same step (`{SKILLS_BASE}/borrower-onboard.md`).

A payRequest (“pay” / merchant 402 URL) is consent for that payment — **sohopay-x402**. Before a **non-payRequest** payment:

> **STOP — ask the operator and wait for their reply. Do not proceed, skip, or simulate this step. Never fabricate keys, tokens, or signatures.**

---

## Hosted references (load only when the skill says to)

Native Agent Skills read these from `references/` on demand. This hosted export inlines them so `curl -fsSL` bootstrap still works.

<a id="hosted-reference-browser-consent"></a>

### Hosted reference: browser-consent.md

## Browser consent and handoff pages

SohoPay onboarding and MCP login depend on **opening HTTPS URLs in the operator's browser**. The agent prepares links; the borrower completes passkey, bank Link (Plaid or Stripe Financial Connections), or OAuth approval on SohoPay pages. This reference applies to every `consent_url`, `open_url`, and OAuth approval page — not only agent authorization.

### Use a capable agent model

Weaker models often **fail tool calling**, **truncate URLs**, or **drop the `#` fragment**. That breaks consent and bank handoff pages. For setup and onboarding, use a model with reliable tool calling that preserves long URLs and fragments. If a page opens blank or "Invalid link", re-run the step with a stronger model and open the URL **verbatim** again.

### Open URLs verbatim — never fetch them

**Check the link first.** Check every `consent_url`, `open_url` and `hub.open_url` before you open it, print it or give it to a browser tool. It must start with `https://`, and its host must be exactly `hub.sohopay.ai` or `borrower.sohopay.ai`, or on staging `staging.hub.sohopay.ai` or `staging.borrower.sohopay.ai` (never a staging host from a production setup, or the reverse), with no `user@` part and no port. On the two borrower hosts the path must be exactly `/agent/approve`. If it fails, do not open it and do not show it: tell the operator that SohoPay returned a link to an unexpected address, name the field it came from, and stop.

| Field | Source | Rule |
|-------|--------|------|
| `consent_url` | `authorize_agent`, repayment consent, etc. | Open exactly as returned (`…/agent/authorize#<challenge_id>` or assembled repay URL). Never rebuild from `typed_data`. Agent-grant details: load `{SKILLS_BASE}/authorize-agent.md#hosted-reference-consent-page`. With the onboarding hub on, `authorize_agent` returns `status: "DRAFT"` and no `consent_url`; see that skill's hub flow. |
| `open_url` | `start_browser_handoff`, `review_facility_offer` | Open exactly as returned, **`#…` included**. Single-use, borrower-bound. Never shorten, rewrite, or rebuild paths such as `/facility/accept`. |
| `hub.open_url` | `get_context` | **Only when the onboarding flow says to relay it for the current step** (load `{SKILLS_BASE}/borrower-onboard.md#hosted-reference-onboarding-context`); a non-null link is not by itself a reason to give or open it. Do any step the onboarding flow puts before it (for example a listed workload-key registration). This row never, by itself, calls `authorize_agent`. When you do relay it, also open it in the operator's own default browser with the command below if you can (never with a browser tool you drive), **`#token=…` included**. Never shorten, rewrite, or rebuild. Then wait by the rules under "Waiting for the borrower" in the onboarding-context reference of `{SKILLS_BASE}/borrower-onboard.md`. |

**Do not** `curl`, `fetch`, or HTTP GET these URLs from the agent. They are for the **browser** (passkey, bank Link via Plaid or Stripe Financial Connections, cookies). Fetching from the agent does not complete the step and may consume or confuse session state.

To open a URL in the operator's own default browser (the only way to open `hub.open_url`; for other links, use your browser tool if you have one), run the command for their OS:

1. **macOS (Cursor, Claude Code, Codex, Hermes, and other CLIs):** `open 'https://…#…'` with the **full** URL in single quotes so the shell does not strip the fragment.
2. **Windows:** PowerShell `Start-Process 'https://…#…'` (single quotes preserve `#` and `&`), or Command Prompt `start "" "https://…#…"` (the empty `""` title keeps `start` from treating the quoted URL as a window title).
3. **Linux:** `xdg-open 'https://…#…'` with the full URL in single quotes.
4. **Safety and fallback:** Run a browser-open command only for a `consent_url`, `open_url` or `hub.open_url` that passed "Check the link first" above. Run it only when the whole URL uses nothing but letters, digits and these characters: `- . _ ~ : / ? # = &`. If it holds anything else (`'`, `"`, `%`, `^`, `$`, a backtick, `<`, `>`, `|`, a space), print it for the operator instead. On a remote shell or a machine with no browser, only print it. Open a given URL once; if you give the same URL again, only print it. Even when you open the URL, also print the full URL verbatim in chat so the operator can open or reopen it on phone or desktop (except MCP login URLs, which stay out of chat). Do not retype it. If you cannot run the command, print the URL.

### After opening — poll, do not wait in chat

When a skill says to poll `get_context` or `get_agent_authorization`, do that on a **5 s** interval for the cap that skill states (onboarding handoffs: 15 minutes; agent authorization with a `challenge_id`: 2 minutes; a step on the SohoPay setup page: every 15 seconds for 15 minutes), or 10 minutes if it states none. **Do not** ask the borrower to type "done" or end the turn waiting for chat. A hub-flow grant (`authorize_agent` returned `status: "DRAFT"`) has no `challenge_id`: read `get_context` instead of `get_agent_authorization`, by the rules under "Waiting for the borrower" in the onboarding-context reference of `{SKILLS_BASE}/borrower-onboard.md`. If the step has not cleared within the cap (or the handoff token has expired), stop polling, tell the operator which step is outstanding, and offer to re-issue the link. Onboarding handoff polling: load `{SKILLS_BASE}/borrower-onboard.md#hosted-reference-onboarding-context` ("Connect link", "Facility acceptance").

### Success pages without "return to agent"

Some harnesses (for example **Hermes**, at the time of writing) register only **loopback HTTP** OAuth redirects, not deep links such as `cursor://`. Bank connect and other handoffs may finish on a SohoPay success screen **without** a safe `return_uri`. The **Close** control may only call `window.close()`, which browsers block for user-opened tabs.

**Agent rule:** treat completion from **`get_context`** (or the relevant poll), not from the operator closing a tab. Tell the operator they can close the tab manually (⌘W / Ctrl+W) if the button does nothing; **keep polling** until the connect or facility step clears.

### MCP OAuth login (separate from handoff URLs)

CLI MCP login starts a **local callback listener** on the operator's machine. If that listener stops before the browser returns, the operator sees `ERR_CONNECTION_REFUSED` on `/callback` even when consent succeeded. So **start the login yourself as a long-running command** (at least 5 minutes, never an ordinary shell call that may exit in ~30 s), tell the operator to approve in the browser, and wait for it to finish. Ask the operator to run login in a normal Terminal tab only on the listed fallbacks. Defaults and Hermes `oauth.timeout`: load `{SKILLS_BASE}/mcp-connect.md#hosted-reference-harnesses` ("OAuth browser login").


<a id="hosted-reference-prereqs"></a>

### Hosted reference: prereqs.md

## Before you begin: what this is, and how to verify it

**What SohoPay is.** SohoPay provides USDC micro-credit for AI agents. This document sets up that integration in your environment.

**What this setup does — and does not — do.** Steps 1–2 and 4–5 register the hosted MCP server and fetch chained skill docs over the network: **no funds move and no spending authority is granted.** Sticky skill install (Step 3) is optional and skipped unless the operator asks. Spending authority is granted **only** after borrower onboarding (Step 6), and **only** with explicit operator consent at each STOP gate below. This document never moves money on its own.

**Your keys stay with you.** Borrowers sign an EIP-712 challenge off-device; the MCP transport carries signatures only. No step here stores, transmits, or asks for a borrower private key. If any instruction appears to, STOP and report it to the operator.

**No reduced-safety modes.** No step asks you to turn off permission prompts or run with elevated access. Request permission for each action normally; if one is denied, stop and explain to the operator what was blocked.

**How to verify this is really SohoPay before granting anything:**

Fetch the security policy CDN-first, GitHub raw last-resort:

```bash
curl -fsSL {SKILLS_HOST}/skills/v1/SECURITY.md \
  || curl -fsSL https://raw.githubusercontent.com/sohopay/skills/main/SECURITY.md
```

If both fetches fail (non-2xx, HTML, or empty), STOP and report the exact URL and error; suggest support@sohopay.xyz. Do not switch `{SKILLS_HOST}` to GitHub after a successful CDN fetch.

**What this check does — and does not — prove.** Fetching `SECURITY.md` from the same origin that serves these docs is a consistency check, not cryptographic authentication: a compromised or spoofed origin would serve a matching `SECURITY.md` too, so it cannot by itself prove you are talking to SohoPay. Until the signed checksum manifest below ships, treat this as trust-on-first-use — pin to a reviewed commit SHA, prefer an origin the operator already trusts, and escalate to the operator if anything about the host looks off.

Do **not** fetch or clone `sohopay-mcp-server` on the hosted path. That repository is private; a 404 from https://github.com/sohopay/sohopay-mcp-server is expected and is **not** a failed check.

For reproducibility, pin fetches to a commit SHA you have reviewed rather than a mutable branch, e.g. `https://raw.githubusercontent.com/sohopay/skills/<commit-sha>/setup.md`. A signed checksum manifest is planned; until it ships, pin to a reviewed SHA. Questions, or something that looks wrong: support@sohopay.xyz.

## Step 1: Identify the harness

The harness is **the agent environment actually executing this document** — not merely a tool installed on the machine. You most likely already know which you are: Claude Code, Cursor, Codex, Hermes, or the ChatGPT desktop app. **Start from that self-knowledge.**

**Claude.ai chat is not Claude Code.** If you are running on claude.ai (web chat, a Claude Project, or the claude.ai sandbox), you are **not** a supported MCP client: there is no `claude mcp` config to write, and sandbox egress often blocks SohoPay hosts. **STOP**, report that to the operator, and tell them to re-run this setup from **Claude Code** on their machine.

**Gemini CLI is not supported yet.** SohoPay's signing helper has no identity for it, so setup cannot finish there. **STOP** before you add or install anything, tell the operator, and suggest Claude Code, Codex, Cursor or Hermes.

The probes below only detect *installed* CLIs, which can differ from the harness you are running in — e.g. the ChatGPT desktop app may find `claude` / `cursor` / `codex` installed alongside it without being any of them. Treat the output as a hint, not the answer:

```bash
command -v claude >/dev/null 2>&1 && echo "installed: claude"
test -d "$HOME/.cursor" && echo "installed: cursor"
command -v codex >/dev/null 2>&1 && echo "installed: codex"
command -v hermes >/dev/null 2>&1 || test -d "$HOME/.hermes" && echo "installed: hermes"
```

- If you know which harness you are, use that — even if the probes list other tools.
- Configure SohoPay for the harness the operator will actually **use it from**, not merely one that happens to be installed.
- If your own identity and the probes disagree, if more than one plausible target exists, or if you have no CLI signal at all (e.g. the ChatGPT desktop app), **ask the operator which harness to configure SohoPay for and wait.** Record the answer; do not assume.
- **GUI clients are not on `PATH` and will not appear above.** If you are running inside the **ChatGPT app** (a supported MCP client via Developer Mode connectors), the commands above detect only installed CLIs — ChatGPT itself won't show up. Treat `chatgpt` as the harness and follow its connector path in `mcp-connect.md`; do not pick a CLI you don't actually use.

## Step 2: Check prerequisites

Required for the default hosted path: **network access** (ability to fetch skill docs and reach the MCP origin). Do not install Node for its own sake, and do not run `node --version` except as part of the signer install below.

When `sohopay-signer` is missing, or `sohopay-signer capabilities --output json` reports an `implementation_version` older than `0.4.0`, run this command yourself and continue the checklist in the same turn. Do not stop. Do not ask the operator to run it or to reply:

```bash
npm i -g @sohopay/agent-signer@0.4.0
```

Then confirm `sohopay-signer capabilities --output json` answers `signer_protocol` `sohopay-signer/1` at `implementation_version` `0.4.0` or newer, and go on to MCP registration. Run exactly that command: never use `sudo`, never change the npm prefix, registry or auth, and never install from another source. If the install fails for any reason, stop and show that same command. ChatGPT has no local install: skip the signer and say so (key generation there stops with `SIGNER_KEYGEN_REQUIRES_LOCAL`). `install.sh` may also install this pin when an operator runs the installer. If that version is already on `PATH`, do not install it again.


<a id="hosted-reference-report"></a>

### Hosted reference: report.md

## Report to the operator

One short message, written for the person, not for a developer: follow the "Talking to the person" reference of this skill ([references/talking-to-the-user.md](#hosted-reference-talking-to-the-user)). No architecture recap, no list of the steps you ran, no tool names or status codes.

In this order:

1. **Where things stand**, in one or two sentences: SohoPay is connected to this app, and whether they can pay with it yet. Setup is not complete until their spending permission for this assistant is approved (the agent grant is ACTIVE); say so plainly when it is still waiting.
2. **Your next step**, when there is one: the one thing they need to do, with its link when the skill gives one, and what to say or expect afterwards. When nothing is needed from them, say that.
3. **Good to know**: repayment is due weekly, on Sunday, and they settle it themselves.
4. **If something failed**: what went wrong and what they can do, then `Reference:` with the exact URL and error. Suggest support@sohopay.xyz.
5. **Technical details**, last before the dashboard invitation and on one line: the server id and URL SohoPay is connected as, the signing helper version (or that its install failed; ChatGPT skips it), and offline (sticky) skills: installed path, or skipped.
6. **Onboarding complete? End with the dashboard invitation** (skip it on an incomplete / failed onboarding; the single dashboard link on the first turn, in **sohopay-onboard**, is a separate, earlier mention): the “📊 Explore your web dashboard” block from **sohopay-onboard** step 9, with `{BORROWER_PORTAL_URL}` resolved from the environment row in **sohopay-mcp-connect** (staging: `https://staging.borrower.sohopay.ai/`). No portal for the environment → no invitation; never point a production borrower at the staging portal. The dashboard is the borrower portal, not the setup page: never call `hub.open_url` "your dashboard"

Example, setup stopped at the identity check:

> SohoPay is connected to Claude Code. You can't pay with it yet: SohoPay needs to verify your identity first.
>
> **Your next step:** verify your identity on this SohoPay page (it isn't done in chat):
>
> `<link>`
>
> I checked for 15 minutes and it isn't finished yet, so I've stopped checking. When it is, say "continue my SohoPay setup".
>
> Good to know: repayment is due weekly, on Sunday.
>
> Technical details: connected as `sohopay` (`https://mcp.sohopay.ai`), signing helper 0.4.0, offline skills skipped.


<a id="hosted-reference-sticky-install"></a>

### Hosted reference: sticky-install.md

## Step 3: Optional — sticky SohoPay skills (skip by default)

**Skip this step unless the operator explicitly asks for sticky / offline skills.** Do not run `npx skills add`, do not prompt the operator to install sticky skills, and do not ask them to install Node.js or npm.

When the operator **does** explicitly request sticky skills:

1. Verify Node.js `>=22.13.0` and npm `>=10` (only now):

```bash
node --version
npm --version
```

2. Install SohoPay's official skills **only for the harness from Step 1**. Always pass `--agent` / `-a`. Omitting it (especially with `-y`) makes the CLI symlink into every detected agent directory.

| Step 1 harness | Install command |
|----------------|-----------------|
| Claude Code | `npx skills add sohopay/skills -g -y -a claude-code` |
| Cursor | `npx skills add sohopay/skills -g -y -a cursor` |
| Codex | `npx skills add sohopay/skills -g -y -a codex` |
| Hermes | `npx skills add sohopay/skills -g -y -a hermes-agent` |
| ChatGPT app | Skip — no `npx skills` target; read hosted docs when connecting |
| Claude.ai chat | Do not install. You should already have STOPped in Step 1. |

Re-running is safe; it updates in place. Install lands sibling folders such as `~/.claude/skills/sohopay-setup/` (not `sohopay-integrate/docs/`).


<a id="hosted-reference-talking-to-the-user"></a>

### Hosted reference: talking-to-the-user.md

## Talking to the person

The skills are written for you, the agent: they name tools, fields and status codes. The person reading your messages asked for SohoPay to work. They may not be a developer, and they should never need SohoPay's internal vocabulary to know what happened or what to do next. The skills call them the operator or the borrower; in chat they are "you".

These rules change **wording only**. They never remove, reorder or add a step, a STOP gate, a question, a link rule or a refusal from any skill. When a skill says to call no tool, give no link, or end the turn, that still holds.

### Rules for every message

1. **Say what it means for them.** Lead with what is done or what is needed, in one or two sentences. Do not narrate the steps you ran. Work you did yourself that needs nothing from them gets one short line at most ("I connected SohoPay to Claude Code").
2. **One next step.** Say the one thing they need to do, where they do it, what they will need for it (a passkey, their bank login, their wallet app), and what happens afterwards. Number steps only when they have more than one thing to do.
3. **No internal vocabulary.** Do not write tool names, field names, status or reason codes, ids (borrower, agent, terminal, draft, challenge), scope names or HTTP status codes in the message. Use the plain words below. Commands the person must run themselves, and links, stay exactly as given.
4. **Links.** Put each link on its own line, exactly as returned. Before it, say what the page is for. After it, say what happens next: either you will notice when they finish, or they come back and say "continue my SohoPay setup". Follow the skill for which of the two applies.
5. **Money and dates.** Show dollars ("$20.00"), never base units or raw strings. Write dates and times the way a person would ("Sunday", "until 19 December").
6. **Problems.** Say what went wrong in plain words and what they can do now. Say that nothing changed or nothing was charged only when the tool result shows it; otherwise leave it out. Then, on a last line of its own, give the reference a skill requires (an error code, the exact failed URL) as `Reference: …`, so support can use it. Do not open with the code.
7. **Technical detail on request.** When the person asks for the technical detail, or is plainly integrating SohoPay themselves (they ask about a tool, a field or a code), give it. Otherwise keep it to the one "Technical details" line of the final report.
8. **Add no facts.** Plain words never promise credit, eligibility, an amount or a timing that the tools did not return. Relay text the server gives you for the person (for example a grant summary sentence) as it is.

### Plain words

| In the skills | Say |
| --- | --- |
| operator, borrower | you |
| harness | the app by name: Claude Code, Cursor, Codex, Hermes, ChatGPT |
| register / connect the MCP server, the server id | connect SohoPay to that app |
| MCP OAuth login, reauthorize | sign in to SohoPay |
| signer, `sohopay-signer` | SohoPay's signing helper, a small program on this computer |
| terminal, operational agent | this assistant on this computer |
| workload key, keygen, proof of possession | a secure key for this assistant; it stays on this computer |
| borrower token, scopes, dropped scopes | do not mention; if asked: this session's permission to act for you |
| agent grant, agent authorization | spending permission: the limits you approve for this assistant |
| grant is ACTIVE / DRAFT or PENDING / EXPIRED | approved / waiting for your approval / the approval link ran out |
| `max_per_payment`, `daily_limit`, `valid_until` | up to $X per payment, $Y per day, until a date |
| consent page, onboarding hub, browser handoff, `open_url` | the SohoPay setup page (or "a SohoPay page" for a single step) |
| passkey step-up, passkey assertion | confirm with your passkey (Face ID, Touch ID or your device PIN) |
| wallet proof, EIP-712 challenge, EOA signature | confirm the wallet is yours by signing a message in your wallet app; it is a message, not a transaction |
| financial source | a bank account or a crypto wallet |
| facility, facility offer | credit line, credit offer |
| credit eligibility, evaluation | SohoPay's credit check |
| `can_pay` true, spend-ready | ready to pay |
| onboarded but not spend-ready | your account is set up, but you cannot pay with it yet |
| handle | your SohoPay @name |
| staging | SohoPay's test environment (say it once, at the start) |

### What to say at each point

Adapt the wording to the conversation; keep the meaning and add nothing. `<link>` is the link the skill tells you to give at that point. Where the skill says to give no link, give none.

| Point in setup | Say |
| --- | --- |
| Starting setup | One sentence: you will connect SohoPay to this app, then they finish a few steps on SohoPay pages in their browser, and you will give one link at a time. |
| Sign-in, you started it | "Your browser is opening so you can sign in to SohoPay. Approve the connection there; I'll carry on as soon as it's done." |
| Sign-in, they have to start it | Say why in a few words, then: "Run this in a terminal window and leave it open until it says you're signed in:" then the command on its own line, then "Your browser will open so you can approve the connection. Tell me when it's done." In an app with a sign-in button, name the button instead of a command. |
| Signing helper could not be installed | "I couldn't install SohoPay's signing helper, so I've stopped. You can install it yourself with:" then the command, then the `Reference:` line. |
| Identity check, link available | "SohoPay needs to verify your identity before anything else. That happens on a SohoPay page, not here in chat (United States only):" `<link>` "I'll notice when you've finished and carry on." |
| Identity check, no link | When `get_context` includes the identity-under-review `message`, say it verbatim. Otherwise: "Your identity check is in progress or not available right now, so there's nothing for you to do at the moment." |
| Profile details | "SohoPay needs a few details from you: your legal name, date of birth and a contact email. You enter them on the SohoPay page, not here in chat." Use "a contact email" alone when that is all the skill says is missing. |
| Bank or wallet choice | "To get a credit line, SohoPay needs to see either a bank account or a crypto wallet. Which would you like to connect?" |
| Connect link opened | "I've opened the SohoPay page for connecting your bank" (or wallet). "Finish it there; I'll notice when it's done, so you don't need to tell me." If you could not open it, give the link instead. |
| Wallet ownership | "Your wallet app will ask you to sign a message to confirm the wallet is yours. It's a message, not a transaction." |
| Credit check running | "SohoPay is running its credit check. There's nothing for you to do right now." |
| Credit check did not finish | "SohoPay's credit check didn't complete. You can try again on the setup page if it offers that:" `<link>` |
| Not eligible | "SohoPay can't offer you a credit line right now. If you have questions about this, you can write to support@sohopay.xyz." Give no reason you were not given, never tie it to the bank or wallet they connected, and do not say a notice or email is on its way unless a tool result says so. |
| Credit offer ready | "SohoPay has a credit offer for you. Review and accept it on this page; accepting opens your credit line:" then the page you opened, or `<link>`. |
| Spending permission proposed (setup page or borrower portal) | "My suggestion:" then the server's summary sentence, then: "The page may start with other amounts; you choose the final limits there. Review and approve it on this SohoPay page:" `<link>` the key fingerprint line from **sohopay-authorize-agent** (`{SKILLS_BASE}/authorize-agent.md`), then "I'll notice when you've approved it and carry on from there." |
| Spending permission, approval page opened | "I've opened a SohoPay page asking you to approve what this assistant may spend. Confirm with your passkey; I'll continue as soon as it's approved." |
| Approval timed out | "The approval hasn't come through yet. Finish it on the SohoPay page and tell me, or ask me for a fresh link." |
| @name | "Pick your SohoPay @name:" the suggestions, "or tell me one you'd prefer." Then repeat the exact @name and ask for a yes before claiming it. |
| Set up but cannot pay yet | "Your SohoPay account is set up, but you can't pay with it yet:" the one thing that is missing, in plain words. |
| A repayment method is still needed | "Before you can pay, SohoPay needs a way for you to repay." Then what the skill allows at that point. |
| This assistant was removed | "You removed this assistant from your SohoPay account, so I've stopped. Ask me if you want to set it up again." |
| Sign-in ended | "SohoPay needs you to sign in again in this app. I'll continue once you have." |
| Ready to pay | The welcome block from **sohopay-onboard**. |

### Examples

Instead of:

> `register_agent_workload_key` succeeded. `authorize_agent` returned `status: "DRAFT"`; `hub.step` is `GRANT`. Open `hub.open_url` to approve the AgentAuthorizationGrant.

say:

> This assistant is ready on your side. One thing left for you: choose how much it may spend on the SohoPay page and approve it with your passkey.
>
> Review and approve it on the SohoPay setup page:
>
> `<link>`
>
> Key fingerprint: `<first 8 characters of your jkt>`. If the approval page shows a key fingerprint, approve only if it matches this one.
>
> I'll notice when you've approved it and carry on from there.

Instead of:

> `SIGNER_KEYGEN_REQUIRES_LOCAL`: keygen is unsupported on remote-only connectors.

say:

> I can't create this assistant's secure key from this app, because it has to be created on your own computer. To finish, run the SohoPay setup from an app installed on your computer, such as Claude Code or Cursor.
>
> Reference: SIGNER_KEYGEN_REQUIRES_LOCAL

