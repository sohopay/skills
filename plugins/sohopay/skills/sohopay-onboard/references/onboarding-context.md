## Reading `onboarding` from `get_context`

Some deployments add an `onboarding` section to `get_context`. When it is absent, ignore this reference, except "No credit account yet" below, which applies on every deployment.

| Field | Meaning |
|---|---|
| `verification_tier` | Which verified sources the borrower has: `PHONE_ONLY`, `WALLET_VERIFIED`, `FINANCIAL_VERIFIED`, `MULTI_SOURCE_VERIFIED`. Coverage, not credit quality. |
| `profile_complete` | The borrower declared their legal name, date of birth and a contact email. Absent when the deployment does not track it. Not identity or credit approval. |
| `credit_eligibility` | `status` (`NOT_EVALUATED`, `IN_REVIEW`, `ELIGIBLE`, `INELIGIBLE`) and an opaque `band`. Never a score; do not interpret the band. |
| `spend_ready` | Onboarding gates for spending are passed. Not the same as `purchasing_power.can_pay`: decide whether to pay from `can_pay`, and `prepare_x402_payment` stays authoritative. |

### No credit account yet (`credit: null`)

A registered borrower with no credit account gets `credit: null` and `repayment: null`, with `purchasing_power.can_pay` false. That is a normal state, not an error: there is no credit limit, credit balance or credit debt to report yet. Tell the operator there is no credit line yet and follow the listed next actions. If none are listed, there is nothing to do yet; say so plainly. Never present it as a zero limit or a zero balance.

This covers the borrower's own credit only. A2A credit they have received still counts: when the `a2a_transfers` section is `supported` and `a2a_transfers.available` is above zero (an `A2A_RECEIVED` action is listed), report that balance. Received A2A value cannot be spent until the borrower has a credit account, so do not attempt a payment: report the balance and follow the listed next actions.

### Browser steps (`handoff_type: "OPEN_URL"`)

A next action with `handoff_type: "OPEN_URL"` is a step the borrower does on a SohoPay browser page.

| Action | What to do |
|---|---|
| `VERIFY_IDENTITY` | Report it: the borrower verifies their identity on the SohoPay setup page, never in chat. Relay `hub.open_url` when it is non-null; there is no link tool (see "Identity verification" below). It does not delay the workload key or the grant. After those, it is the first blocker, ahead of `COMPLETE_PROFILE` and any wallet or bank step. Report it, claim a handle first if `CLAIM_HANDLE` is listed, then wait as "Waiting for the borrower" below says when you gave a link, or end the turn when there is none. |
| `COMPLETE_PROFILE` | Report it: the borrower enters their legal name, date of birth and a contact email on the SohoPay page, never in chat. A borrower who declared name and date of birth earlier sees it once more, to add the email; report it the same way. A borrower who passed `VERIFY_IDENTITY` is asked for the contact email only. It does not delay the workload key or the grant. After those, it is the first blocker, ahead of any wallet or bank step. There is no link. Report it, claim a handle first if `CLAIM_HANDLE` is listed, then end the turn. Do not poll. |
| `CONNECT_WALLET` / `CONNECT_BANK` | Alternatives (`reason_code: FINANCIAL_SOURCE_REQUIRED`): ask the borrower wallet or bank, then get the link for that choice with `start_browser_handoff` (see "Choosing a source" and "Connect link" below). Either connection is enough for **evidence**; it does **not** by itself activate spendable credit. |
| `REVIEW_AND_ACCEPT_FACILITY` | Get the borrower a link with `review_facility_offer` (see "Facility acceptance" below). |

`COMPLETE_PROFILE` has no link tool: report the step and never invent a link.

### Identity verification (`VERIFY_IDENTITY`)

Some deployments verify the borrower's identity before any credit step. `get_context` then lists `VERIFY_IDENTITY` (`reason_code: IDENTITY_VERIFICATION_REQUIRED`, `handoff_type: "OPEN_URL"`, no `tool`), and the `hub` block has `step: "VERIFY_IDENTITY"`. The borrower does the check on the SohoPay setup page. It is for United States residents only; say so when you report the step.

1. Call no tool for this step. `start_browser_handoff` does not mint its link, so do not call it.
2. The link is `hub.open_url` from `get_context`. When it is non-null, give it to the borrower exactly as returned, the same way as a connect link: never shortened, rewritten or rebuilt, and never fetched with your own tools.
3. When `hub.open_url` is null and `get_context` includes the identity-under-review `message`, relay it verbatim, give no link, and end the turn. The message says that the identity check is under review and that there is no setup link to open while that review is pending. Do not replace it with a guess about why the link is missing. The review has no end time you can state: do not poll for it, and do not suggest another route. When `hub.open_url` is null and there is no under-review `message`, or there is no `hub` block, the check is in progress, out of attempts or unavailable. Say the identity check is not ready for the borrower right now, give no link, and end the turn. A borrower outside the United States, or one who is out of attempts, cannot complete the check on this page: say so plainly, offer no alternative route or contact, and end the turn. Do not ask for identity details to work around it.
4. Never ask for a legal name, date of birth, Social Security number, ID document, selfie or texted code in chat, and never offer to pass them on. The SohoPay page collects them. If the borrower sends any of them anyway, do not repeat or use them; point them to the page.
5. Never invent a link, and never name or build a verification provider's link.
6. Claim a handle first if `CLAIM_HANDLE` is listed. After you relay a non-null link, wait as "Waiting for the borrower" below says. With no link, do not poll: report the step and end the turn.

While `VERIFY_IDENTITY` is listed, no source, evaluation or offer step is offered. Once it clears, `COMPLETE_PROFILE` may follow, and then asks for the contact email only.

### Before approval (the status form)

When the `GRANT` link is the borrower portal approval page, wait for it as for the setup page, with the two differences in `{SKILL:sohopay-authorize-agent}` "Portal approval page".

Until the borrower approves this agent, `get_context` answers in the status form and SohoPay gives the agent status-only access. Nothing here is an error to work around: it is the normal first-time path while the setup page is on.

What you call: `get_context`, `register_agent_workload_key` and `authorize_agent`. What is refused: `whoami` ("status-only access until the borrower approves"), `request_borrower_token`, the handle tools, offer review and every payment tool. Do not call them, do not retry them, and do not report a refusal as a failed setup. `register_borrower` and `register_terminal` are allowed but not needed: `get_context` registers the borrower record and this terminal by itself.

The two ids come from the status form and from nowhere else:

| Field | Use it for | When it is null or absent |
| --- | --- | --- |
| `borrower_id` | `borrower_id` in the signer's `key generate` input, `fields.borrowerId` in `pop sign`, and `borrower_id` of `register_agent_workload_key` and `authorize_agent` | Absent: the server is older than this field. Stop and report that SohoPay did not return the borrower id |
| `operational_agent_id` | `operational_agent_id` of `authorize_agent` | `null` while no terminal is registered (`step: null`) and when `reauthorize` is true. `null` beside `REGISTER_AGENT_WORKLOAD_KEY`, or absent: stop and report it |

Never guess either id. Never take one from another account, an earlier conversation, a wallet address or `principal_id`, and never ask the borrower to type one.

Order, in one turn:

1. `get_context` with this host's `terminal_id` (step 0). The status form comes back.
2. `REGISTER_AGENT_WORKLOAD_KEY` listed: generate or reuse the key and sign a fresh proof with the signer, using the form's `borrower_id` ([references/workload-key.md](references/workload-key.md)), then `register_agent_workload_key`.
3. Do not call `request_borrower_token`.
4. `authorize_agent` with the form's `operational_agent_id` and `borrower_id` and the onboarding defaults (`{SKILL:sohopay-authorize-agent}`). It returns `status: "DRAFT"`.
5. `get_context` again and relay `hub.open_url` when it is non-null, per the table under "Returning from the setup page". When the step is `GRANT`, add the key fingerprint (`{SKILL:sohopay-authorize-agent}` "Key fingerprint"). Then wait as "Waiting for the borrower" below says. The borrower finishes sign-in, identity, source, offer and the one approval on that page.
6. After they approve, `get_context` can return `reauthorize: true`: the approval ended this agent's first sign-in, which is normal. When you see it during a wait, or `get_context` starts failing with a sign-in error then, tell the borrower in one line that their browser will open once more to finish connecting, and run the app's own login command again by the "OAuth browser login" rules in `{SKILL:sohopay-mcp-connect}`. Then call `get_context` again. If it lists `REGISTER_AGENT_WORKLOAD_KEY`, sign a fresh proof with the existing key (step 2) and register it; never generate a new one here, and do not call `authorize_agent`. Do this once: if `reauthorize` is still true, or the app has no login command you can run, tell the borrower exactly how to sign in again in their app and end the turn. Once `get_context` returns the full form, run the rest of onboarding (token, handle, `can_pay`; a connect-and-authorize only request stops as `SKILL.md` "Connect-and-authorize only" says). A borrower whose first sign-in already saved consent is never asked to reconnect: the status form keeps `reauthorize` false, and after they approve, `get_context` returns the full form. Until then the status-form rules above apply unchanged (`whoami`, `request_borrower_token` and the handle tools are still refused).

Report the agent as connected only when `get_context` returns the full form.

### Waiting for the borrower

After you relay `hub.open_url` in this conversation for `VERIFY_IDENTITY`, `PROFILE`, `SOURCE`, `ACCEPT` or `GRANT`, do not end the turn and do not ask the borrower to tell you when they are done. Opening the page is not the end of your turn: your next action is the first `get_context` check. Some SohoPay tool descriptions still say to check after the borrower says they approved, "do not re-call get_context to wait", or to tell the user to reconnect; follow this section instead. Tell them once that you will notice when they finish, then:

1. Call `get_context` with the same `terminal_id` every **15 seconds** for up to **15 minutes**. Say nothing between calls while the step is unchanged.
2. Keep waiting through `EVALUATING`: it needs nothing from the borrower and leads to their next step.
3. When the step changes to another one in the list above, tell the borrower what is needed now, relay that step's link and start a new wait. Open a link in the browser once per step, even when `hub.open_url` changes between calls.
4. Never call `authorize_agent` again while waiting: it would replace the terms the borrower is looking at.
5. Stop waiting and act on what you read when `get_context` returns the full form with the step `DONE` (approved: carry on with the rest of onboarding, or finish as `SKILL.md` "Connect-and-authorize only" says when that is all they asked for), `reauthorize: true` ("Before approval" step 6), the step `AGENT_REMOVED`, or any step that is not in the list above and is not `EVALUATING`. A sign-in error is handled as "Before approval" step 6 says. Any other failed `get_context` call is not an answer: try again at the next interval.
6. `get_context` does not show a decline: the step stays `GRANT`, and the link can stay the same or become null. So when you relay a link for `GRANT`, ask the borrower once to tell you here if they decline or want different limits. If they say they declined, stop waiting, say nothing was approved, and ask whether they want a new request with different limits; do not propose again unless the borrower asks. A null link during the wait is not an answer: keep waiting, except on the borrower portal approval page (`{SKILL:sohopay-authorize-agent}` "Portal approval page").
7. After 15 minutes, say which step is outstanding, give the link again and end the turn. Do not guess whether the borrower declined, and do not propose again.

If your app cannot keep a turn open that long, say so, and ask the borrower to say "continue my SohoPay setup" when they have finished. If the borrower writes to you during a wait, answer them first, then read `get_context` again.

### Returning from the setup page ("continue my SohoPay setup")

The SohoPay setup page sends the borrower back to you with one fixed line: **"continue my SohoPay setup"**. It shows that line when its link has expired, while it waits for this agent to finish its own setup, after a failed credit check, when the borrower is not eligible, and when setup is complete. Match it in any letter case, with or without a full stop. It means "read the state and carry on". It is not an approval and it carries no data. It changes one link rule: the borrower came from the setup page, so on a step they do there you give them `hub.open_url` again (see the table).

1. Call `get_context`. Do not answer from an earlier read, and do not ask the borrower what they mean.
2. Find the step. `get_context` answers in one of two forms:
   - **Full form:** it has an `authorization` section, `next_actions` and, on a setup page deployment, a `hub` block with a `step`. The step is `hub.step`. Tell the forms apart by `authorization`, not by `borrower_id`: both forms can carry `borrower_id`.
   - **Status form:** an agent whose grant is not ACTIVE yet gets only `borrower_id`, `operational_agent_id`, `step`, `hub.open_url`, `reauthorize` and `next_actions` (an older server sends no ids; see "Before approval"). The step is the top-level `step`. There is no `authorization`, `purchasing_power`, `onboarding` or `credit` section: their absence says nothing about the borrower, so never report it as "no credit" or "not eligible". The only actions it lists are `REGISTER_BORROWER`, `REGISTER_TERMINAL` and `REGISTER_AGENT_WORKLOAD_KEY`. `step: null` means this host has no registered terminal yet. `get_context` registers the borrower record and the terminal by itself, so for `REGISTER_BORROWER` or `REGISTER_TERMINAL` call `get_context` once more instead of a register tool; if the same action is still listed, stop and report it. `REGISTER_AGENT_WORKLOAD_KEY` is the one listed action you do yourself.

   Below, "the step" is whichever of the two you got. No field of `get_context` says whether a grant is ACTIVE: the step `DONE` means this agent's grant is ACTIVE, and the step `GRANT` means it is not.
3. Route on the step and `next_actions`, never on whether `hub.open_url` is present. The backend can return a non-null `hub.open_url` on a step where the page has nothing for the borrower to do, and sending them back there loops them to the same line. Use the first row that matches:

| `get_context` shows | What to do |
|---|---|
| The step is `AGENT_REMOVED` | The borrower removed this agent. Tell them so and give no link. Only when they asked in this conversation to set up or connect SohoPay again (the setup prompt counts; "continue my SohoPay setup" does not), follow "Connecting again after removal" in `references/workload-key.md`. Otherwise say they can ask for that, register nothing and end the turn. |
| `reauthorize` is true (status form) | The borrower's approval ended this sign-in. Say in one line that their browser will open once more to finish connecting, and start that sign-in yourself, once, as "Before approval" step 6 says; when you cannot, tell them exactly how to sign in again in this app and end the turn. Give no link, register nothing before that sign-in, and propose no grant. Only an older sign-in (status-only) reaches this; a first-consent sign-in does not. |
| The status form lists `REGISTER_AGENT_WORKLOAD_KEY` and the step is `DONE` | This agent is already approved and only this new sign-in is not tied to its key yet. Sign a fresh proof with the existing key and register it ([references/workload-key.md](references/workload-key.md)); never generate a new key and do not call `authorize_agent`. Then call `get_context` again and start from the top of this table. Do this once. |
| The step is `DONE`; or there is no `hub` block, `purchasing_power.can_pay` is true and no borrower step is listed (`REVIEW_AND_ACCEPT_FACILITY`, `REVIEW_CREDIT_OFFER`, `VERIFY_IDENTITY`, `COMPLETE_PROFILE`, `CONNECT_WALLET`, `CONNECT_BANK`, `PROVE_WALLET`) | Setup is complete. Claim a handle first if `CLAIM_HANDLE` is listed (`SKILL.md` step 6). Then report it: the available credit when `can_pay` is true, otherwise the listed status (for example `REPAYMENT_METHOD_REQUIRED`). Give no setup page link, even when `hub.open_url` is non-null. When `SKILL.md` step 9 applies and you have not already shown its completion block in this conversation, end with that block, which carries the portal link. Do not start a payment. If you proposed new grant terms in this conversation and the step did not read `GRANT` after that and then `DONE`, `DONE` does not confirm them and the setup page cannot approve them yet: say the existing limits still apply (`{SKILL:sohopay-authorize-agent}` step 4). |
| A registration step is open: `REGISTER_BORROWER`, `REGISTER_TERMINAL` or `REGISTER_AGENT_WORKLOAD_KEY` is listed, or the step is `WAITING_FOR_AGENT_KEY` | The page is waiting for this agent. Do the step now, in this turn, by the numbered workflow in `SKILL.md`. Then call `get_context` again and start from the top of this table. Do each step once. This row never proposes a grant, with one exception: in the status form, a listed `REGISTER_AGENT_WORKLOAD_KEY` means a new agent, so register the key and then propose as "Before approval" says (`authorize_agent`) before giving a link. |
| The step is `PROFILE`, `SOURCE`, `ACCEPT` or `BUSINESS_APPLICATION` | The borrower does this step on the setup page. Relay a non-null `hub.open_url` verbatim and name the step. This holds even when `purchasing_power.can_pay` is true (for example a renewed offer at `ACCEPT`) and even when `credit_eligibility.status` is `INELIGIBLE` (a lost source at `SOURCE`). Give that one link only: do not also call `start_browser_handoff` or `review_facility_offer` for the step, and do not ask for profile details in chat. When `hub.open_url` is null, say no link is available right now and end the turn. After relaying the link, wait ("Waiting for the borrower" above); for `BUSINESS_APPLICATION` end the turn instead. |
| The step is `NOT_ELIGIBLE`; or there is no `hub` block, `credit_eligibility.status` is `INELIGIBLE` and no offer is listed | Report it plainly. Give no setup page link, even when `hub.open_url` is non-null. Do not retry, and do not propose a grant. Never say a new attempt or a different source will make them eligible. One exception to "nothing to do": when `CONNECT_BANK` is listed, SohoPay could not read enough history from the bank it has, so say they can link another bank account and get that link with `start_browser_handoff` if they choose to ("Connect link"), with no promise about the result. A borrower with no wallet may likewise be told that `CONNECT_WALLET`, when listed, is a step they can still take ("Choosing a source" below). End the turn. |
| The step is `EVALUATING`, or only `EVALUATE_CREDIT` or `IN_REVIEW` is listed | SohoPay is still evaluating. Report it, give no link, do not propose a grant, do not poll, and end the turn. During a wait you already started, keep waiting instead ("Waiting for the borrower" above). |
| The step is `EVALUATION_FAILED` | The credit check did not complete. The page offers a retry while one is left, and `get_context` does not say whether one is. Relay a non-null `hub.open_url` and say they can try again there if the page offers it, and otherwise should wait and try later. If you already relayed it for this step in this conversation and the step is unchanged, report that and give no link. End the turn. |
| The step is `VERIFY_IDENTITY`, or `VERIFY_IDENTITY` is listed | Follow "Identity verification" above: relay `hub.open_url` when it is non-null, as the identity check. When it is null and `get_context` includes the identity-under-review `message`, relay it verbatim. |
| The step is `GRANT` | A grant for this agent is not ACTIVE, and `get_context` does not say whether a proposal is already waiting on the page (you may have made one in an earlier conversation). Proposing again replaces the draft the borrower is looking at, or fails with `409 HUB_GRANT_DRAFT_FROZEN`. So, unless you proposed in this conversation: relay a non-null `hub.open_url`, say that terms waiting there can be approved there, and that if the page shows none they should say the line again. Do not call `authorize_agent` in that turn. A null link does not say why: there may be no request, the borrower may have declined one, or SohoPay cannot give a new link right now. So when `hub.open_url` is null, or the borrower comes back with the step still `GRANT` after you relayed the link in this conversation, ask in one line whether they want you to send a new request, and propose (`{SKILL:sohopay-authorize-agent}` "Hub flow") only after they say yes. Two cases need no question: the borrower asked for a new request or different terms, or this is first-time setup (you registered this agent's key in this conversation and have not proposed yet), where you propose without asking. If the link is still null after you propose, say no link is available right now and end the turn. If you did propose in this conversation, relay `hub.open_url` as the grant approval. Each time this row relays the link, add the key fingerprint (`{SKILL:sohopay-authorize-agent}` "Key fingerprint"). On `409 HUB_GRANT_DRAFT_FROZEN`, say a proposal is already waiting for their decision and relay the link from a fresh `get_context`. The borrower's line is not their approval. |
| The step is `BUSINESS_REVIEW`, `BUSINESS_VERIFIED` or `BUSINESS_DECLINED` | Report it: the business application is under review, verified, or declined. Give no link and do not retry. After `BUSINESS_VERIFIED`, follow any action that is listed. End the turn. |
| Anything else (no `hub` block, or a listed `AUTHORIZE_AGENT`, `COMPLETE_PROFILE`, `CONNECT_WALLET`, `CONNECT_BANK`, `PROVE_WALLET`, `REVIEW_AND_ACCEPT_FACILITY`, `REVIEW_CREDIT_OFFER` or `REPAYMENT_METHOD_REQUIRED`) | Handle the listed action exactly as this reference and `SKILL.md` step 5 say for it, as if the borrower had asked you to onboard. Without a `hub` block, `COMPLETE_PROFILE` has no link, a connect link comes from `start_browser_handoff` and a facility link from `review_facility_offer`; calling that tool again is how an expired one of those is replaced. A step name you do not know: report it as it is, give no link, and end the turn. |

4. `get_context` is the only source of the setup page link (`hub.open_url`). Give it whole, with its `#…` part: never shorten, rebuild or invent one, and never call `start_browser_handoff` to get or renew the setup page link. `start_browser_handoff` mints connect links only. Relaying it means printing it whole and, when you can, opening it in the browser ("Browser consent and handoff pages" in `{SKILL:sohopay-setup}`).
5. Claim a handle first if `CLAIM_HANDLE` is listed. After relaying a link for a step that "Waiting for the borrower" lists, wait. After reporting a status, or relaying any other link, do not poll: end the turn.

### Choosing a source (`FINANCIAL_SOURCE_REQUIRED`)

Every entry with `reason_code: FINANCIAL_SOURCE_REQUIRED` is an alternative, so never act on the first one alone. `register_borrower` lists the same steps as bare action names (`CONNECT_WALLET`, `CONNECT_BANK`, `PROVE_WALLET`), with no reason code.

1. The workload key, token, and ACTIVE grant come first, even when `VERIFY_IDENTITY` or `COMPLETE_PROFILE` is listed. After that, `VERIFY_IDENTITY` and then `COMPLETE_PROFILE` are ahead of this choice: report the step, invent no link, and do not start a wallet or bank step. A connect-and-authorize only request stops at the ACTIVE grant instead (`SKILL.md` "Connect-and-authorize only"). Otherwise, when neither is listed, ask the borrower one question naming both options: connect a wallet, or connect a bank.
2. `CONNECT_WALLET` + `CONNECT_BANK` (no wallet): get the link for the chosen step ("Connect link").
3. `PROVE_WALLET` + `CONNECT_BANK` (wallet registered, proof missing): a wallet choice is the wallet proof below, with no link; a bank choice is the `CONNECT_BANK` link.
4. Do not start a link, or a signature challenge, before the borrower has chosen.
5. A `CONNECT_BANK` listed next to `EVALUATE_CREDIT` belongs to a borrower who already has a verified source: it is optional evidence, so report it and do not stop for it.

The source does not decide credit in the skill. A bank connection is financial evidence, not a sanctions or identity check. Do not tell a borrower they are or are not eligible because they chose a bank or a wallet: `next_actions` and `onboarding.credit_eligibility.status` say where they stand. An offer (`REVIEW_AND_ACCEPT_FACILITY`) can be listed for a bank-only borrower, and it wins over an `INELIGIBLE` status: run the offer step. With no offer and `INELIGIBLE`, a borrower with no wallet may be told that `CONNECT_WALLET`, when listed, is a step they can still take, with no promise about the result.

A borrower who picks the bank and has no proven wallet still registers the workload key and may activate a within-threshold grant through passkey consent. Payment can remain blocked by `REPAYMENT_METHOD_REQUIRED`; report that readiness state separately. See **Bank only** in the onboarding steps.

`EVALUATE_CREDIT` and `REVIEW_CREDIT_OFFER` are statuses, not browser steps (an older deployment may still mark them `handoff_type: "OPEN_URL"`; treat them the same). Report them: the borrower needs SohoPay to evaluate them for credit, or has an offer waiting. Call no tool and give no link. A `CONNECT_BANK` listed next to `EVALUATE_CREDIT` is optional evidence and does not block that status.

### Facility acceptance (`REVIEW_AND_ACCEPT_FACILITY`)

The backend lists it with `tool: "review_facility_offer"`. Until acceptance completes, there is no credit line (`credit` is null) and `can_pay` is false, even when wallet or bank sources are connected. Linking a source is evidence only, not spendable credit.

1. If your tool list has no `review_facility_offer` (an older server), report that the borrower must review and accept the facility offer in SohoPay, and give no link.
2. Call `review_facility_offer` with a fresh `idempotency_key`. It takes no offer argument: the backend picks the open offer and returns `action` (`FACILITY_ACCEPT`), `open_url` and `expires_at`.
3. Open `open_url` for the borrower exactly as returned, as in step 3 of "Connect link": whole, never shortened, rewritten or rebuilt. Never build a `/facility/accept` link yourself. It is single-use and bound to this borrower: give it to no one else, and do not fetch it with your own tools. The page handles sign-in and confirmation.
4. **Poll for completion (do not wait for chat; the hub-mode agent grant is the exception, see `{SKILL:sohopay-authorize-agent}`).** After opening the link, poll `get_context` every **5 seconds** for up to **15 minutes**. Stop when `REVIEW_AND_ACCEPT_FACILITY` is absent from `next_actions` or `credit` is no longer `null`. Continue onboarding from the fresh context. **Do not** ask the borrower to type "done" or end the turn waiting for a chat reply — polling is the default. If 15 minutes elapse, say the link may still be open and they can tell you when finished so you can call `get_context` once more.
5. `409 FACILITY_OFFER_NOT_AVAILABLE` means no offer can be reviewed right now (it expired, was withdrawn, or is already accepted). Call `get_context` again. Do not retry.
6. Reuse an `idempotency_key` only to retry a call that failed in transit. If the link is past `expires_at`, or the borrower lost it, call `review_facility_offer` again with a **new** `idempotency_key`; the new link replaces the old one.

### Connect link (`start_browser_handoff`)

1. If your tool list has no `start_browser_handoff` (an older server), report the step as the borrower's to do in SohoPay and give no link.
2. Call `start_browser_handoff` with `action` set to the borrower's choice (`CONNECT_WALLET` or `CONNECT_BANK`) and a fresh `idempotency_key`. It returns `action`, `open_url` and `expires_at`; the backend mints only a step that is current. Tell the borrower which connection the link is for (`action`). An older server's tool takes no `action` argument and mints the first connect step listed: use it that way only when that step is the borrower's choice, otherwise report the chosen step with no link.
3. Open `open_url` for the borrower exactly as returned, the same way as the agent-grant consent page. If you cannot open a browser, give it to the borrower verbatim. Never shorten, rewrite or rebuild it, and never drop its `#…` part. It is single-use and bound to this borrower: give it to no one else, and do not fetch it with your own tools.
4. **Poll for completion (do not wait for chat; the hub-mode agent grant is the exception, see `{SKILL:sohopay-authorize-agent}`).** After opening the link, poll `get_context` every **5 seconds** for up to **15 minutes**. Stop when the step you opened is no longer blocking progress:
   - **CONNECT_BANK:** absent from `next_actions`, or no longer listed with `reason_code` `BANK_CONNECTION_REQUIRED` or `BANK_CONNECTION_IN_PROGRESS` (success); or `BANK_CONNECTION_FAILED` (report and follow the updated list).
   - **CONNECT_WALLET:** absent from `next_actions` for `FINANCIAL_SOURCE_REQUIRED`, or the wallet link step is otherwise complete.
   Continue onboarding from the fresh `get_context`. **Do not** ask the borrower to type "done" or end the turn waiting for a chat reply — polling is the default. If 15 minutes elapse, say the link may still be open and they can tell you when finished so you can call `get_context` once more.
5. `409 NO_BROWSER_HANDOFF` means the chosen connect step is not current (your `get_context` is out of date, or you sent `CONNECT_WALLET` while `PROVE_WALLET` is listed). Call `get_context` again. Do not retry the handoff.
6. If the link is past `expires_at`, or the borrower lost it, call `start_browser_handoff` again with a **new** `idempotency_key`. Reusing the old key returns the same expired link.
7. When `PROVE_WALLET` is listed, call it only with `action: CONNECT_BANK`, after the borrower chose the bank. A wallet choice is the wallet proof (see below).

### Wallet proof (`PROVE_WALLET`)

`PROVE_WALLET` is not a browser step. It carries `tool: "request_signature_challenge"` and no `handoff_type`. Its `handoff_required` is `true` only because the borrower signs; there is no page to send them to. It means the borrower's wallet is registered and only its ownership proof is missing: run the wallet-proof step (`request_signature_challenge` → the borrower signs → `submit_signature`). Never fabricate the signature. `CONNECT_BANK` may be listed alongside it, because a bank is an alternative source: ask the borrower wallet or bank first ("Choosing a source"). Run the proof only after they choose the wallet; if they choose the bank, get the `CONNECT_BANK` link instead and skip the proof.

`CONNECT_WALLET` is for a borrower with no wallet. The two are never listed together.

### Bank repayment (`handoff_required: false`)

While the bank rail is on, `get_context` may list a debit the borrower does on the SohoPay portal. These are not browser handoffs: there is no `handoff_type`, no `tool`, and no `open_url`. `handoff_required: false` means you do not call `start_browser_handoff` and you do not perform the debit yourself. Report the action to the borrower and tell them to open the SohoPay portal themselves (give no new link), then carry on with any `AGENT` action listed alongside it, such as `PAY`. Do not invent a link. Do not ask for an account number or a routing number. Do not start a wallet repayment. There is no debit tool and no `repayment:bank:execute`.

| Action | Reason code | When |
| --- | --- | --- |
| `REPAY_FROM_BANK` | `BANK_REPAYMENT_AVAILABLE` | Debit consent is ready and on-chain debt, rounded down to the cent, is at least $0.01 |
| `SET_UP_AUTOPAY` | `BANK_AUTOPAY_AVAILABLE` | Debit consent is ready, there is no active autopay, and autopay is not paused |
| `REAUTHORIZE_BANK_DEBIT` | `BANK_AUTOPAY_PAUSED` | Autopay is paused. This replaces `SET_UP_AUTOPAY` |
| `REPAY_RETURNED_AMOUNT` | `BANK_RETURN_OBLIGATION_OPEN` | A return obligation is open. It is separate off-chain debt. Do not increase `outstandingDebt` |

`unapplied_bank_credit`, when present, is a string in 6-decimal USDC base units (`"10000000"` is $10.00; convert before you say it). It is settled bank money the facility debt could not absorb. Report it. It is not spendable credit, not a reason to skip a payment, and not something you apply on chain. It is omitted when the rail is off or there is no surplus.

### Statement repayment (`handoff_required: false`)

While the repayment due-date flag is on, `get_context` may list statement billing hints. Same shape as bank repayment: `actor: BORROWER`, no `handoff_type`, no `tool`, no `open_url`. Report `REPAY_STATEMENT` or `REPAY_OVERDUE` to the borrower and stop. Do not invent a link or a new tool. Do not start a wallet repayment unless the borrower asks you to repay: a confirmed wallet repayment is applied to open statements oldest first. When present, mention optional `repayment.next_due_at`, `amount_due`, `overdue`, and `grace_ends_at` (convert `amount_due` from 6-decimal USDC base units; the repayment quote's `amount_due` is already a USD decimal).

| Action | Reason code | When |
| --- | --- | --- |
| `REPAY_STATEMENT` | `REPAYMENT_STATEMENT_DUE` | A facility statement is open and due |
| `REPAY_OVERDUE` | `REPAYMENT_OVERDUE` | A facility statement is past grace / overdue |

### Rules

- The only link you give is one a tool returned: `start_browser_handoff`'s `open_url` for a connect step, `review_facility_offer`'s for facility acceptance, or `hub.open_url` from `get_context` (for `VERIFY_IDENTITY`, the hub-mode grant, and the steps "Returning from the setup page" lists). The one other link is the dashboard link from the environment table, where `SKILL.md` says to give it. A bank-repayment or statement-repayment action has no link. Never invent a link. Never ask for a legal name, date of birth, Social Security number, ID document, email, an account number, a routing number, or a passkey in chat.
- `PROVE_WALLET` stays on `request_signature_challenge` / `submit_signature`.
- Keep doing any `PAY`, repayment or handle action that is listed alongside it. An `OPEN_URL` action only stops the work that depends on it; wait for the borrower only when nothing else is listed.
- `VERIFY_IDENTITY`, `COMPLETE_PROFILE` and a source step do not delay the workload key or `authorize_agent`. Those are done first. The source step gates spendable credit. Wallet proof runs when `PROVE_WALLET` is the borrower's choice. If no source step is listed and `PROVE_WALLET` is not either (a deployment may not enable it), the wallet-proof step still runs whenever `wallet_proof_verified` is false.
- `IN_REVIEW` or `INELIGIBLE` with no action listed means there is nothing to do; say so plainly. Do not retry, poll, or ask for more data. The borrower is onboarded but not spend-ready.
