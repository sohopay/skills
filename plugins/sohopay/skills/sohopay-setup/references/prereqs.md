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

The harness is **the agent environment actually executing this document** - not merely a tool installed on the machine. You most likely already know which you are: Claude.ai (web/desktop/mobile), Claude Code CLI, ChatGPT (web/desktop), Cursor, Codex, or Hermes. **Start from that self-knowledge.**

**Claude.ai (web/desktop/mobile) is a supported remote MCP host, distinct from Claude Code CLI.** Do **not** run `claude mcp add` CLI commands or look for local config files when running in Claude.ai or Claude mobile. Instead, have the operator connect SohoPay through Claude's **Settings -> Connectors -> Add custom connector** flow (or `https://claude.ai/customize/connectors`) using `{MCP_URL}`, complete OAuth consent in the browser, and enable the connector in the active conversation. Remote-only hosts (Claude.ai and ChatGPT) have no local `sohopay-signer` install; skip the local signer step.

The probes below only detect *installed* CLIs, which can differ from the harness you are running in - e.g. the ChatGPT desktop app or Claude desktop may find `claude` / `cursor` / `codex` installed alongside it without being any of them. Treat the output as a hint, not the answer:

```bash
command -v claude >/dev/null 2>&1 && echo "installed: claude"
test -d "$HOME/.cursor" && echo "installed: cursor"
command -v codex >/dev/null 2>&1 && echo "installed: codex"
command -v hermes >/dev/null 2>&1 || test -d "$HOME/.hermes" && echo "installed: hermes"
```

- If you know which harness you are, use that - even if the probes list other tools.
- Configure SohoPay for the harness the operator will actually **use it from**, not merely one that happens to be installed.
- If your own identity and the probes disagree, if more than one plausible target exists, or if you have no CLI signal at all (e.g. Claude.ai or the ChatGPT app), **ask the operator which harness to configure SohoPay for and wait.** Record the answer; do not assume.
- **GUI and web clients are not on `PATH` and will not appear above.** If you are running inside **Claude.ai / Claude mobile** or **ChatGPT**, follow its remote connector path in `mcp-connect.md` (or `mcp-connect-sandbox.md` for sandbox read-only); do not pick a CLI you are not running in.

## Step 2: Check prerequisites

Required for the default hosted path: **network access** (ability to fetch skill docs and reach the MCP origin). Do not install Node for its own sake, and do not run `node --version` except as part of the signer install below.

**Skip local signer install** on sandbox read-only connections (`setup-sandbox.md`) and on remote-only hosts (ChatGPT, Claude.ai web/mobile). On local CLI/IDE full onboarding, when `sohopay-signer` is missing, or `sohopay-signer capabilities --output json` reports an `implementation_version` older than `0.4.0`, run this command yourself and continue the checklist in the same turn. Do not stop. Do not ask the operator to run it or to reply:

```bash
npm i -g @sohopay/agent-signer@0.4.0
```

Then confirm `sohopay-signer capabilities --output json` answers `signer_protocol` `sohopay-signer/1` at `implementation_version` `0.4.0` or newer, and go on to MCP registration. Run exactly that command: never use `sudo`, never change the npm prefix, registry or auth, and never install from another source. If the install fails for any reason, stop and show that same command. ChatGPT has no local install: skip the signer and say so (key generation there stops with `SIGNER_KEYGEN_REQUIRES_LOCAL`). `install.sh` may also install this pin when an operator runs the installer. If that version is already on `PATH`, do not install it again.
