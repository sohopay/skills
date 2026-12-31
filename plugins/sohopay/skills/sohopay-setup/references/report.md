## Report to the operator

One short message, written for the person, not for a developer: follow the "Talking to the person" reference of this skill ([references/talking-to-the-user.md](references/talking-to-the-user.md)). No architecture recap, no list of the steps you ran, no tool names or status codes.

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
