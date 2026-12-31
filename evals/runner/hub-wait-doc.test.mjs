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
