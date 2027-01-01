// SP-438: after the agent opens a SohoPay setup page, it waits for the borrower and carries on by itself.
// Reads the source docs, so a later edit that brings back "stop and wait for a chat reply" fails here.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../../plugins/sohopay/skills/${path}`, import.meta.url), "utf8");
const section = (doc, heading) => {
  const start = doc.indexOf(`${heading}\n`);
  assert.notEqual(start, -1, `section "${heading}" is missing`);
  const rest = doc.slice(start + heading.length);
  const end = rest.search(/\n#{2,3} /);
  return end === -1 ? rest : rest.slice(0, end);
};
const context = () => read("sohopay-onboard/references/onboarding-context.md");

const POINTING_DOCS = [
  "sohopay-authorize-agent/SKILL.md",
  "sohopay-onboard/SKILL.md",
  "sohopay-bootstrap/SKILL.md",
  "sohopay-setup/SKILL.md",
  "sohopay-setup/references/browser-consent.md",
  "sohopay-setup-staging/SKILL.md",
  "sohopay-human-direct/SKILL.md",
  "sohopay-a2a-transfer/SKILL.md",
];

test("the wait rule names its steps, interval, cap and stop conditions", () => {
  const wait = section(context(), "### Waiting for the borrower");
  for (const step of ["VERIFY_IDENTITY", "PROFILE", "SOURCE", "ACCEPT", "GRANT", "EVALUATING"]) {
    assert.ok(wait.includes(`\`${step}\``), step);
  }
  assert.match(wait, /every \*\*15 seconds\*\* for up to \*\*15 minutes\*\*/);
  assert.match(wait, /same `terminal_id`/);
  assert.match(wait, /`DONE`/);
  assert.match(wait, /`reauthorize: true`/);
  assert.match(wait, /`AGENT_REMOVED`/);
  assert.match(wait, /not in the list above and is not `EVALUATING`/);
});

test("while waiting, a page opens once per step and the grant is never proposed again", () => {
  const wait = section(context(), "### Waiting for the borrower");
  assert.match(wait, /once per step/);
  assert.match(wait, /Never call `authorize_agent` again while waiting/);
});

test("a borrower who takes too long is told what is outstanding", () => {
  assert.match(section(context(), "### Waiting for the borrower"), /After 15 minutes, say which step is outstanding, give the link again and end the turn/);
});

for (const path of POINTING_DOCS) {
  test(`${path} points to the wait rule and no longer waits for a chat reply`, () => {
    const doc = read(path);
    assert.match(doc, /Waiting for the borrower/);
    assert.doesNotMatch(doc, /waits? for the borrower('s chat reply| to say they approved)/i);
    assert.doesNotMatch(doc, /(once|after) the borrower says (so|they approved)|the borrower approves in the SohoPay setup page and tells you/i);
    assert.doesNotMatch(doc, /hub-flow DRAFT has no `challenge_id` and is not polled|hub-flow grant [^.]* is not polled/);
    assert.doesNotMatch(doc, /relay `hub\.open_url` and end the turn/);
  });
}

test("after approval the agent signs in again by itself, once, and keeps its key", () => {
  const before = section(context(), "### Before approval (the status form)");
  assert.doesNotMatch(before, /tell the user to reconnect SohoPay in their app/);
  assert.match(before, /run the app's own login command again/);
  assert.match(before, /existing key/);
  assert.match(before, /Do this once/);
});

test("the login rules allow that second sign-in", () => {
  assert.match(read("sohopay-mcp-connect/references/harnesses.md"), /`reauthorize: true`/);
});

test("with no browser, the borrower gets a sign-in link before any token is mentioned", () => {
  const none = section(read("sohopay-mcp-connect/references/harnesses.md"), "### No browser on this machine");
  assert.match(none, /claude mcp login \{MCP_SERVER_ID\} --no-browser/);
  assert.match(none, /never into chat/);
  const doc = read("sohopay-mcp-connect/references/harnesses.md");
  assert.ok(doc.indexOf("### No browser on this machine") < doc.indexOf("SOHO_TOKEN"), "the link comes first");
});

test("the token path is for CI only", () => {
  assert.ok(read("sohopay-mcp-connect/references/harnesses.md").includes("### CI fallback (no person present)"));
});

test("Gemini CLI is stopped before anything is installed", () => {
  const prereqs = read("sohopay-setup/references/prereqs.md");
  assert.match(prereqs, /\*\*Gemini CLI is not supported yet\.\*\*[^\n]*STOP/);
});

test("an old Codex that cannot sign in is updated by the operator, not worked around", () => {
  const doc = read("sohopay-mcp-connect/references/harnesses.md");
  assert.match(doc, /No authorization support detected[^\n]*npm i -g @openai\/codex@latest/);
  assert.match(doc, /0\.128\.0[^\n]*0\.180\.0/);
});

test("the agent can start the Claude Code login itself, although its shell is not a terminal", () => {
  const doc = read("sohopay-mcp-connect/references/harnesses.md");
  assert.ok(doc.includes('script -qec "claude mcp login {MCP_SERVER_ID}" /dev/null'), "Linux wrapper");
  assert.match(doc, /^script -q \/dev\/null claude mcp login \{MCP_SERVER_ID\} < \/dev\/null$/m, "macOS wrapper");
  assert.match(doc, /isn't an interactive terminal/);
  assert.match(doc, /`\/mcp`[^\n]*Authenticate/);
});

test("Claude Code gets SohoPay for every folder, not only the current one", () => {
  const doc = read("sohopay-mcp-connect/references/harnesses.md");
  assert.ok(doc.includes("claude mcp add --scope user {MCP_SERVER_ID} --transport http {MCP_URL}"));
  assert.doesNotMatch(doc.slice(0, doc.indexOf("### CI fallback")), /claude mcp add \{MCP_SERVER_ID\}/);
});

test("the CI token is not saved for every folder", () => {
  const ci = section(read("sohopay-mcp-connect/references/harnesses.md"), "### CI fallback (no person present)");
  assert.match(ci, /`claude mcp add \{MCP_SERVER_ID\} --transport http \{MCP_URL\} --header/);
  assert.doesNotMatch(ci, /--scope user/);
});

test("Claude Code needs one restart after SohoPay is added, and keeps the conversation", () => {
  const doc = read("sohopay-mcp-connect/references/harnesses.md");
  assert.match(doc, /\*\*Claude Code needs one restart\.\*\*[^\n]*`claude --continue "continue my SohoPay setup"`/);
  assert.doesNotMatch(doc, /the tools load in this session/);
});

test("the approval page on the borrower portal may be opened, and only the four exact hosts", () => {
  const safety = read("sohopay-setup/references/browser-consent.md").split("\n").find((l) => l.startsWith("**Check the link first.**"));
  const hosts = safety.match(/`[a-z.]*sohopay\.ai`/g);
  assert.deepEqual(hosts, ["`hub.sohopay.ai`", "`borrower.sohopay.ai`", "`staging.hub.sohopay.ai`", "`staging.borrower.sohopay.ai`"]);
});

test("get_context cannot show a decline, so the borrower is asked to say so", () => {
  const wait = section(context(), "### Waiting for the borrower");
  assert.doesNotMatch(wait, /two calls in a row|no longer open/);
  assert.match(wait, /`get_context` does not show a decline/);
  assert.match(wait, /tell you here if they decline/);
  assert.match(wait, /do not propose again unless the borrower asks/);
  assert.doesNotMatch(wait, /looks the same as one who has not decided/);
});

test("the agent does not promise its proposed limits: the borrower sets them on the approval page", () => {
  const skill = read("sohopay-authorize-agent/SKILL.md");
  assert.match(skill, /\*\*The borrower sets the limits\.\*\*[^\n]*can show other starting amounts[^\n]*never report the amounts you proposed as the approved limits/);
  const example = read("sohopay-setup/references/talking-to-the-user.md").split("\n").find((l) => l.includes("One thing left for you"));
  assert.doesNotMatch(example, /\$/);
  assert.match(example, /choose how much it may spend/);
});

test("no example asks the borrower to report back after approving", () => {
  const talk = read("sohopay-setup/references/talking-to-the-user.md");
  assert.doesNotMatch(talk, /Tell me once you've approved it/);
  assert.match(talk, /> I'll notice when you've approved it and carry on from there\./);
});

test("a sandbox without network is not a failed fetch: the agent asks to run the command outside it", () => {
  for (const path of ["sohopay-setup-staging/SKILL.md", "sohopay-setup/SKILL.md"]) {
    const doc = read(path);
    const rule = doc.split("\n").find((l) => l.startsWith("**Sandboxed apps"));
    assert.ok(rule, `${path} explains the sandbox`);
    assert.match(rule, /`curl: \(7\)`/);
    assert.match(rule, /ask to run that command outside the sandbox/);
    assert.match(rule, /every later command/);
    assert.match(rule, /Never turn the sandbox or permission prompts off/);
    assert.ok(doc.indexOf("**Sandboxed apps") < doc.indexOf("**Global failure rule:**"), `${path}: read before the STOP rule`);
  }
});

test("Codex is resumed after one restart, and a connection that is still starting is waited for", () => {
  const doc = read("sohopay-mcp-connect/references/harnesses.md");
  const codex = doc.split("\n").find((l) => l.startsWith("**Codex needs one restart.**"));
  assert.ok(codex);
  assert.match(codex, /`codex resume --last -c mcp_optional_startup_grace_ms=30000 "continue my SohoPay setup"`/);
  assert.match(codex, /waits only 1 second/);
  assert.match(doc, /\[mcp_servers\.\{MCP_SERVER_ID\}\]\nurl = "\{MCP_URL\}"\nauth = "oauth"\nstartup_timeout_sec = 30\n/);
  assert.match(codex, /not a new conversation/);
  const wait = doc.split("\n").find((l) => l.startsWith("**Right after a restart"));
  assert.match(wait, /still be connecting/);
  assert.match(wait, /every \*\*5 seconds\*\* for up to \*\*1 minute\*\*/);
  assert.match(wait, /do not ask for another restart/);
});

test("the agent does not open the Codex sign-in page a second time", () => {
  const doc = read("sohopay-mcp-connect/references/harnesses.md");
  assert.match(doc, /`codex mcp login` opens the browser itself[^\n]*Do not open the printed link too/);
});

test("the onboarding guide is read before the restart, and the signer is known to be a shell command", () => {
  const lines = read("sohopay-mcp-connect/references/harnesses.md").split("\n");
  const before = lines.find((l) => l.startsWith("**Before you ask for a restart**"));
  assert.match(before, /load `\{SKILL:sohopay-onboard\}`/);
  const after = lines.find((l) => l.startsWith("**After the restart, carry on in the same turn.**"));
  assert.match(after, /if you have not read it in this conversation, load it first/);
  assert.match(after, /`sohopay-signer` is a command you run in your shell, not a SohoPay tool/);
  assert.match(after, /`REGISTER_AGENT_WORKLOAD_KEY`[^\n]*yours to do/);
});

test("long docs are read in parts, because some apps cut long output", () => {
  for (const path of ["sohopay-setup-staging/SKILL.md", "sohopay-setup/SKILL.md"]) {
    const doc = read(path);
    const rule = doc.split("\n").find((l) => l.startsWith("**Read every doc to its end.**"));
    assert.ok(rule, `${path} says to read in parts`);
    assert.match(rule, /download it to a temporary file/);
    assert.match(rule, /at most \*\*30,000 characters\*\* per command/);
    assert.match(rule, /`truncated`/);
    assert.match(rule, /`borrower-onboard\.md`/);
    assert.doesNotMatch(doc, /Fetch several docs in one command/);
  }
});

test("a signer command is tried before the agent says it cannot run", () => {
  const key = read("sohopay-onboard/references/workload-key.md");
  assert.match(key, /\*\*Try before you stop\.\*\*[^\n]*whatever your app calls its shell tool[^\n]*outside the sandbox/);
});

test("a key folder the sandbox blocks is retried outside the sandbox, without touching the signer's settings", () => {
  const key = read("sohopay-onboard/references/workload-key.md");
  const row = key.split("\n").find((l) => l.startsWith("| `KEY_PATH_INVALID` |"));
  assert.match(row, /`cannot create`[^\n]*inside a sandbox[^\n]*same command once outside the sandbox/);
  assert.match(row, /Any other case: stop and surface/);
  assert.match(row, /never edit the signer config/);
  assert.match(row, /never set `SOHOPAY_SIGNER_KEY_ROOTS`/);
  assert.match(key, /from the first try, not only after a failure/);
});

test("after the restart the terminal id comes first, and every get_context carries it", () => {
  const after = read("sohopay-mcp-connect/references/harnesses.md").split("\n").find((l) => l.startsWith("**After the restart, carry on in the same turn.**"));
  const id = after.indexOf("`sohopay-signer terminal id --harness");
  const call = after.indexOf("`get_context`");
  assert.ok(id > 0 && call > id, "terminal id before get_context");
  assert.match(after, /`get_context` with that value as `terminal_id`/);
  assert.match(after, /never call `get_context` without it/);
});

test("TERMINAL_NOT_OWNED before approval is recovered once with the signer's terminal id", () => {
  const key = read("sohopay-onboard/references/workload-key.md");
  assert.match(key, /\*\*Before approval, `TERMINAL_NOT_OWNED`[^\n]*called without `terminal_id`[^\n]*call `get_context` once with the signer's `terminal_id`[^\n]*new proof[^\n]*If it fails again, stop/);
});

test("the end date format is given, and a rejected format is corrected in the same turn", () => {
  const skill = read("sohopay-authorize-agent/SKILL.md");
  assert.match(skill, /`valid_until` ~7 days from now, as unix seconds \*\*in quotes\*\* \(a string, not a number\)/);
  assert.match(skill, /\*\*A rejected format is yours to fix\.\*\*[^\n]*`Invalid input`[^\n]*nothing was created[^\n]*correct that field[^\n]*same turn/);
  assert.match(read("sohopay-onboard/references/workload-key.md"), /`valid_until` \(unix seconds, as a string\)/);
});

test("the waiting rule wins over tool descriptions that say to wait for the borrower's word", () => {
  const wait = section(context(), "### Waiting for the borrower");
  assert.match(wait, /Opening the page is not the end of your turn/);
  assert.match(wait, /tool descriptions still say to check after the borrower says they approved[^\n]*follow this section instead/);
});

const harnesses = () => read("sohopay-mcp-connect/references/harnesses.md");
const line = (doc, start) => {
  const found = doc.split("\n").find((l) => l.startsWith(start));
  assert.ok(found, `line starting "${start}" is missing`);
  return found;
};

test("Codex without a browser gets a sign-in link too, pasted back in its own terminal", () => {
  const none = section(harnesses(), "### No browser on this machine");
  assert.match(none, /codex mcp login \{MCP_SERVER_ID\} --no-browser/);
  assert.match(line(none, "- **Codex:**"), /own terminal/);
});

test("the agent checks for a browser before it starts a sign-in", () => {
  const doc = harnesses();
  const check = line(doc, "**Check for a browser first.**");
  for (const name of ["SSH_CONNECTION", "DISPLAY", "WAYLAND_DISPLAY"]) assert.ok(check.includes(`\`${name}\``), name);
  assert.match(check, /do not start a login/);
  assert.match(check, /"No browser on this machine"/);
  assert.ok(doc.indexOf("**Check for a browser first.**") < doc.indexOf("1. **Run the harness login command yourself**"));
  assert.match(line(doc, "- this machine has no browser"), /"No browser on this machine"/);
  assert.match(line(read("sohopay-setup/references/browser-consent.md"), "4. **Safety and fallback:**"), /remote shell or a machine with no browser[^.]*only print/);
});

test("no onboarding line still says not to wait after giving a setup page link", () => {
  assert.doesNotMatch(read("sohopay-onboard/SKILL.md"), /in the browser the same way, without polling/);
  assert.doesNotMatch(read("sohopay-human-direct/SKILL.md"), /without polling/);
  const row = line(context(), "| `VERIFY_IDENTITY` |");
  assert.doesNotMatch(row, /then end the turn\. Do not poll/);
  assert.match(row, /"Waiting for the borrower"/);
  const steps = line(read("sohopay-onboard/SKILL.md"), "   **Before approval (status form).**");
  assert.match(steps, /`EVALUATION_FAILED` and `BUSINESS_APPLICATION`[^.]*end the turn/);
  assert.match(read("sohopay-setup/references/report.md"), /I checked for 15 minutes/);
});

test("Codex uses its one restart, not a new conversation", () => {
  assert.match(line(harnesses(), "4. **Only when the tools are still missing"), /Claude Code and Codex: use the one restart/);
});

test("the Hermes CLI ends the turn once, then reloads, and only then starts a new conversation", () => {
  const step1 = line(harnesses(), "1. **Let the harness reload.**");
  assert.match(step1, /the reload cannot start during your turn\. Look once/);
  assert.doesNotMatch(step1, /appear at once/);
  const hermes = line(harnesses(), "**Hermes CLI, before step 4:**");
  assert.match(hermes, /end the turn[^.]*"continue my SohoPay setup"[^]*\*\*same\*\* session[^]*Do this once\./);
  // Current Hermes retired `/reload-mcp`; in older versions `/reload mcp` reloads only .env.
  assert.match(hermes, /type `\/reload mcp` \(older Hermes versions: `\/reload-mcp`\), approve the reload/);
  assert.match(hermes, /Only if that fails too, use step 4\./);
  assert.match(hermes, /Never build a raw-HTTP or internal-client workaround/);
});

test("during a wait, a sign-in error starts the one sign-in and any other error is retried", () => {
  const wait = section(context(), "### Waiting for the borrower");
  assert.match(wait, /A sign-in error is handled as "Before approval" step 6 says/);
  assert.match(wait, /Any other failed `get_context` call is not an answer/);
  assert.match(wait, /do not re-call get_context to wait/);
});

test("an approval that ended the sign-in is followed by the login, in a later conversation too", () => {
  const row = line(context(), "| `reauthorize` is true (status form) |");
  assert.match(row, /start that sign-in yourself/);
  assert.match(row, /propose no grant/);
});

test("an approved agent that signed in again proves its key and proposes nothing", () => {
  const rows = context();
  const key = rows.indexOf("| The status form lists `REGISTER_AGENT_WORKLOAD_KEY` and the step is `DONE` |");
  assert.ok(key > 0 && key < rows.indexOf("| The step is `DONE`; or there is no `hub` block"), "before the DONE row");
  assert.match(line(rows, "| The status form lists `REGISTER_AGENT_WORKLOAD_KEY` and the step is `DONE` |"), /existing key[^|]*do not call `authorize_agent`/);
  assert.match(line(read("sohopay-onboard/SKILL.md"), "**First turn after the browser sign-in.**"), /unless the step is `AGENT_REMOVED` or `DONE`/);
});

test("outside first-time setup, the agent asks before it sends a new approval request", () => {
  const row = line(context(), "| The step is `GRANT` |");
  assert.doesNotMatch(row, /no request is waiting then/);
  assert.match(row, /A null link does not say why/);
  assert.match(row, /ask in one line whether they want you to send a new request[^|]*only after they say yes/);
  assert.match(row, /registered this agent's key in this conversation[^|]*without asking/);
  assert.match(line(read("sohopay-onboard/SKILL.md"), '**"continue my SohoPay setup".**'), /ask before you send a new request/);
});

test("the exact hosts cover every returned link, and each environment opens only its own", () => {
  const safety = line(read("sohopay-setup/references/browser-consent.md"), "**Check the link first.**");
  assert.match(safety, /`consent_url`, `open_url` and `hub\.open_url`/);
  assert.doesNotMatch(safety, /console\/consent\/hub/);
  assert.match(safety, /never a staging host from a production setup/);
});

test("a link that fails the address check is neither opened nor shown", () => {
  const doc = read("sohopay-setup/references/browser-consent.md");
  const check = line(doc, "**Check the link first.**");
  assert.match(check, /before you open it, print it or give it to a browser tool/);
  assert.match(check, /no `user@` part and no port/);
  assert.match(check, /do not open it and do not show it[^\n]*stop/);
  assert.ok(doc.indexOf("**Check the link first.**") < doc.indexOf("| Field | Source | Rule |"), "read before the field table");
  const run = line(doc, "4. **Safety and fallback:**");
  assert.match(run, /only for a `consent_url`, `open_url` or `hub\.open_url` that passed/);
  assert.match(line(read("sohopay-onboard/SKILL.md"), '**"continue my SohoPay setup".**'), /"Check the link first"/);
});

test("the proposed limits are always given as a suggestion", () => {
  const skill = read("sohopay-authorize-agent/SKILL.md");
  assert.match(line(skill, "**The borrower sets the limits.**"), /`summary\.sentence` as your suggestion/);
  assert.match(line(skill, "1. Relay summary.sentence"), /as your suggestion/);
  assert.match(line(read("sohopay-setup/references/talking-to-the-user.md"), "| Spending permission proposed"), /^[^\n]*"My suggestion:"/);
  assert.match(line(read("sohopay-onboard/SKILL.md"), "4. Agent grant"), /`summary\.sentence` as your suggestion/);
});

test("the end date example cannot be copied and go out of date", () => {
  const skill = read("sohopay-authorize-agent/SKILL.md");
  assert.doesNotMatch(skill, /"1\d{9}"/);
  assert.match(skill, /`"<now \+ 604800>"`/);
});

test("when Codex rejects a permission request by itself, the borrower is told which setting to change", () => {
  for (const path of ["sohopay-setup-staging/SKILL.md", "sohopay-setup/SKILL.md"]) {
    const doc = read(path);
    const rule = line(doc, "**The app rejects the request by itself.**");
    assert.match(rule, /`you cannot ask for escalated permissions`/);
    assert.match(rule, /not a refusal/);
    assert.match(rule, /`\/permissions`[^\n]*\*\*Ask for approval\*\*[^\n]*"continue my SohoPay setup"/);
    assert.match(rule, /Never change this setting yourself/);
    assert.match(rule, /they or their admin chose on purpose/);
    assert.match(rule, /can ask to run a command outside its sandbox/);
    assert.match(rule, /fine to leave the setting alone and stop/);
    assert.match(rule, /When setup ends[^\n]*switch back/);
    assert.ok(doc.indexOf("**The app rejects the request by itself.**") < doc.indexOf("**Global failure rule:**"), `${path}: read before the STOP rule`);
  }
});

// The rules PR #286 added for the borrower portal approval page, kept inside the one wait rule.
test("the portal approval page uses the same wait rule, with its two differences", () => {
  const portal = line(read("sohopay-authorize-agent/SKILL.md"), "**Portal approval page.**");
  assert.match(portal, /`https:\/\/borrower\.sohopay\.ai\/agent\/approve#` or `https:\/\/staging\.borrower\.sohopay\.ai\/agent\/approve#`/);
  assert.match(portal, /"Waiting for the borrower"/);
  assert.match(portal, /claim a listed handle only after the step is `DONE`/);
  assert.match(portal, /`GRANT` with a null `hub\.open_url`[^\n]*did not go through[^\n]*do not propose again unless they ask/);
  assert.doesNotMatch(portal, /every 5s/);
  const wait = section(context(), "### Waiting for the borrower");
  assert.match(wait, /A null link during the wait is not an answer: keep waiting[^\n]*except on the borrower portal approval page/);
  assert.match(line(read("sohopay-authorize-agent/SKILL.md"), "3. If `get_context` lists `CLAIM_HANDLE`"), /except on the portal approval page/);
  assert.match(line(read("sohopay-onboard/SKILL.md"), "4. Agent grant"), /on the borrower portal approval page, do step 6 after the wait/);
});

test("a borrower portal link is opened only for the approval page", () => {
  const check = line(read("sohopay-setup/references/browser-consent.md"), "**Check the link first.**");
  assert.match(check, /On the two borrower hosts the path must be exactly `\/agent\/approve`/);
});

test("a connect-and-authorize only request stops once the assistant is approved", () => {
  assert.match(line(read("sohopay-onboard/SKILL.md"), "**Connect-and-authorize only.**"), /ends once the grant is ACTIVE/);
  assert.match(line(read("sohopay-onboard/SKILL.md"), "5. Repeat `get_context`"), /"Connect-and-authorize only"/);
  assert.match(line(context(), "6. After they approve"), /"Connect-and-authorize only"/);
  assert.match(section(context(), "### Waiting for the borrower"), /"Connect-and-authorize only"/);
  assert.match(line(read("sohopay-setup/SKILL.md"), "- [ ] Step 6"), /"Connect-and-authorize only"/);
  assert.match(line(read("sohopay-setup/SKILL.md"), "Onboarding chain:"), /"Connect-and-authorize only"/);
  assert.match(read("sohopay-bootstrap/SKILL.md"), /"Connect-and-authorize only"/);
  assert.match(line(read("sohopay-human-direct/SKILL.md"), "- [ ] Onboarding until"), /"Connect-and-authorize only"/);
  assert.match(read("sohopay-human-direct/SKILL.md"), /connect-and-authorize only: stop at the ACTIVE grant/);
});

test("no doc still says the setup page is not waited for", () => {
  for (const path of [...POINTING_DOCS, "sohopay-onboard/references/onboarding-context.md", "sohopay-setup/references/talking-to-the-user.md"]) {
    assert.doesNotMatch(read(path), /on the setup page do not poll|setup page: no poll|keep the steps above and do not poll|the rules below that end the turn or forbid polling/, path);
  }
});
