## Browser consent and handoff pages

SohoPay onboarding and MCP login depend on **opening HTTPS URLs in the operator's browser**. The agent prepares links; the borrower completes passkey, bank Link (Plaid or Stripe Financial Connections), or OAuth approval on SohoPay pages. This reference applies to every `consent_url`, `open_url`, and OAuth approval page — not only agent authorization.

### Use a capable agent model

Weaker models often **fail tool calling**, **truncate URLs**, or **drop the `#` fragment**. That breaks consent and bank handoff pages. For setup and onboarding, use a model with reliable tool calling that preserves long URLs and fragments. If a page opens blank or "Invalid link", re-run the step with a stronger model and open the URL **verbatim** again.

### Open URLs verbatim — never fetch them

**Check the link first.** Check every `consent_url`, `open_url` and `hub.open_url` before you open it, print it or give it to a browser tool. It must start with `https://`, and its host must be exactly `hub.sohopay.ai` or `borrower.sohopay.ai`, or on staging `staging.hub.sohopay.ai` or `staging.borrower.sohopay.ai` (never a staging host from a production setup, or the reverse), with no `user@` part and no port. On the two borrower hosts the path must be exactly `/agent/approve`. If it fails, do not open it and do not show it: tell the operator that SohoPay returned a link to an unexpected address, name the field it came from, and stop.

| Field | Source | Rule |
|-------|--------|------|
| `consent_url` | `authorize_agent`, repayment consent, etc. | Open exactly as returned (`…/agent/authorize#<challenge_id>` or assembled repay URL). Never rebuild from `typed_data`. Agent-grant details: load `{SKILL:sohopay-authorize-agent}` `references/consent-page.md`. With the onboarding hub on, `authorize_agent` returns `status: "DRAFT"` and no `consent_url`; see that skill's hub flow. |
| `open_url` | `start_browser_handoff`, `review_facility_offer` | Open exactly as returned, **`#…` included**. Single-use, borrower-bound. Never shorten, rewrite, or rebuild paths such as `/facility/accept`. |
| `hub.open_url` | `get_context` | **Only when the onboarding flow says to relay it for the current step** (load `{SKILL:sohopay-onboard}` `references/onboarding-context.md`); a non-null link is not by itself a reason to give or open it. Do any step the onboarding flow puts before it (for example a listed workload-key registration). This row never, by itself, calls `authorize_agent`. When you do relay it, also open it in the operator's own default browser with the command below if you can (never with a browser tool you drive), **`#token=…` included**. Never shorten, rewrite, or rebuild. Then wait by the rules under "Waiting for the borrower" in the onboarding-context reference of `{SKILL:sohopay-onboard}`. |

**Do not** `curl`, `fetch`, or HTTP GET these URLs from the agent. They are for the **browser** (passkey, bank Link via Plaid or Stripe Financial Connections, cookies). Fetching from the agent does not complete the step and may consume or confuse session state.

To open a URL in the operator's own default browser (the only way to open `hub.open_url`; for other links, use your browser tool if you have one), run the command for their OS:

1. **macOS (Cursor, Claude Code, Codex, Hermes, and other CLIs):** `open 'https://…#…'` with the **full** URL in single quotes so the shell does not strip the fragment.
2. **Windows:** PowerShell `Start-Process 'https://…#…'` (single quotes preserve `#` and `&`), or Command Prompt `start "" "https://…#…"` (the empty `""` title keeps `start` from treating the quoted URL as a window title).
3. **Linux:** `xdg-open 'https://…#…'` with the full URL in single quotes.
4. **Safety and fallback:** Run a browser-open command only for a `consent_url`, `open_url` or `hub.open_url` that passed "Check the link first" above. Run it only when the whole URL uses nothing but letters, digits and these characters: `- . _ ~ : / ? # = &`. If it holds anything else (`'`, `"`, `%`, `^`, `$`, a backtick, `<`, `>`, `|`, a space), print it for the operator instead. On a remote shell or a machine with no browser, only print it. Open a given URL once; if you give the same URL again, only print it. Even when you open the URL, also print the full URL verbatim in chat so the operator can open or reopen it on phone or desktop (except MCP login URLs, which stay out of chat). Do not retype it. If you cannot run the command, print the URL.

### After opening — poll, do not wait in chat

When a skill says to poll `get_context` or `get_agent_authorization`, do that on a **5 s** interval for the cap that skill states (onboarding handoffs: 15 minutes; agent authorization with a `challenge_id`: 2 minutes; a step on the SohoPay setup page: every 15 seconds for 15 minutes), or 10 minutes if it states none. **Do not** ask the borrower to type "done" or end the turn waiting for chat. A hub-flow grant (`authorize_agent` returned `status: "DRAFT"`) has no `challenge_id`: read `get_context` instead of `get_agent_authorization`, by the rules under "Waiting for the borrower" in the onboarding-context reference of `{SKILL:sohopay-onboard}`. If the step has not cleared within the cap (or the handoff token has expired), stop polling, tell the operator which step is outstanding, and offer to re-issue the link. Onboarding handoff polling: load `{SKILL:sohopay-onboard}` `references/onboarding-context.md` ("Connect link", "Facility acceptance").

### Success pages without "return to agent"

Some harnesses (for example **Hermes**, at the time of writing) register only **loopback HTTP** OAuth redirects, not deep links such as `cursor://`. Bank connect and other handoffs may finish on a SohoPay success screen **without** a safe `return_uri`. The **Close** control may only call `window.close()`, which browsers block for user-opened tabs.

**Agent rule:** treat completion from **`get_context`** (or the relevant poll), not from the operator closing a tab. Tell the operator they can close the tab manually (⌘W / Ctrl+W) if the button does nothing; **keep polling** until the connect or facility step clears.

### MCP OAuth login (separate from handoff URLs)

CLI MCP login starts a **local callback listener** on the operator's machine. If that listener stops before the browser returns, the operator sees `ERR_CONNECTION_REFUSED` on `/callback` even when consent succeeded. So **start the login yourself as a long-running command** (at least 5 minutes, never an ordinary shell call that may exit in ~30 s), tell the operator to approve in the browser, and wait for it to finish. Ask the operator to run login in a normal Terminal tab only on the listed fallbacks. Defaults and Hermes `oauth.timeout`: load `{SKILL:sohopay-mcp-connect}` `references/harnesses.md` ("OAuth browser login").
