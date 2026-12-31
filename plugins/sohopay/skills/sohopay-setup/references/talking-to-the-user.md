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
| Identity check, link available | "SohoPay needs to verify your identity before anything else. That happens on a SohoPay page, not here in chat (United States only):" `<link>` "When you've finished, come back and say 'continue my SohoPay setup'." |
| Identity check, no link | When `get_context` includes the identity-under-review `message`, say it verbatim. Otherwise: "Your identity check is in progress or not available right now, so there's nothing for you to do at the moment." |
| Profile details | "SohoPay needs a few details from you: your legal name, date of birth and a contact email. You enter them on the SohoPay page, not here in chat." Use "a contact email" alone when that is all the skill says is missing. |
| Bank or wallet choice | "To get a credit line, SohoPay needs to see either a bank account or a crypto wallet. Which would you like to connect?" |
| Connect link opened | "I've opened the SohoPay page for connecting your bank" (or wallet). "Finish it there; I'll notice when it's done, so you don't need to tell me." If you could not open it, give the link instead. |
| Wallet ownership | "Your wallet app will ask you to sign a message to confirm the wallet is yours. It's a message, not a transaction." |
| Credit check running | "SohoPay is running its credit check. There's nothing for you to do right now." |
| Credit check did not finish | "SohoPay's credit check didn't complete. You can try again on the setup page if it offers that:" `<link>` |
| Not eligible | "SohoPay can't offer you a credit line right now. If you have questions about this, you can write to support@sohopay.xyz." Give no reason you were not given, never tie it to the bank or wallet they connected, and do not say a notice or email is on its way unless a tool result says so. |
| Credit offer ready | "SohoPay has a credit offer for you. Review and accept it on this page; accepting opens your credit line:" then the page you opened, or `<link>`. |
| Spending permission proposed (setup page flow, not the borrower portal approval page) | The server's summary sentence, then: "Review and approve it on the SohoPay setup page:" `<link>` the key fingerprint line from **sohopay-authorize-agent** (`{SKILL:sohopay-authorize-agent}`), then "Tell me once you've approved it." |
| Spending permission, approval page opened (including the borrower portal approval page) | "I've opened a SohoPay page asking you to approve what this assistant may spend. Confirm with your passkey; I'll continue as soon as it's approved." On the borrower portal approval page, add the link and the key fingerprint line; if you could not open a browser, say "Open this SohoPay page to approve" instead of "I've opened a SohoPay page asking you to approve". |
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

> This assistant is ready on your side. One thing left for you: approve what it's allowed to spend (up to $1.00 per payment and $5.00 per day for the next 7 days).
>
> Review and approve it on the SohoPay setup page:
>
> `<link>`
>
> Key fingerprint: `<first 8 characters of your jkt>`. If the approval page shows a key fingerprint, approve only if it matches this one.
>
> Tell me once you've approved it.

Instead of:

> `SIGNER_KEYGEN_REQUIRES_LOCAL`: keygen is unsupported on remote-only connectors.

say:

> I can't create this assistant's secure key from this app, because it has to be created on your own computer. To finish, run the SohoPay setup from an app installed on your computer, such as Claude Code or Cursor.
>
> Reference: SIGNER_KEYGEN_REQUIRES_LOCAL
