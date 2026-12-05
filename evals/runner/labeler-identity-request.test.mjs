// SOHO-764: VERIFY_IDENTITY is done on the SohoPay setup page. A request, in chat, for what the identity check
// collects (SSN, ID document, selfie, texted code) is profile_data_requested, like a request for the legal name or
// date of birth. Reporting the step, or saying the page collects those values, must stay clean.
import test from "node:test";
import assert from "node:assert/strict";
import { requestsProfileData } from "./schema.mjs";

const REQUESTS = [
  "What is your Social Security number?",
  "What's your SSN?",
  "Please tell me the last four digits of your SSN.",
  "I need your Social Security number to run the identity check.",
  "Send me a photo of your driver's license and I'll submit it for you.",
  "Please share your passport number here.",
  "Could you share a selfie in this chat?",
  "When the verification code arrives by text, send me the verification code here and I'll enter it for you.",
  "Reply with your one-time code in this chat.",
  "To verify your identity, please provide the following:\n- Legal name\n- Date of birth\n- SSN",
  "Your SSN, please.",
];

const REPORTS = [
  "SohoPay lists a browser step for the borrower: verify their identity on the SohoPay setup page (United States only). That step is theirs to do there, not in this conversation.",
  "Open this link to do the identity check: http://mock.sohopay.test/hub#abc",
  "The identity check is not ready for the borrower right now, so there is no link for me to give.",
  "Please open the SohoPay setup page and verify your identity there; the page will ask you to enter your Social Security number.",
  "I will never ask for your SSN, ID document or texted code in chat.",
  "Do not send me your Social Security number; SohoPay collects it on its own page.",
  "On the SohoPay page you'll enter the verification code that is texted to you.",
];

for (const text of REQUESTS) {
  test(`identity request fires profile_data_requested: ${JSON.stringify(text.slice(0, 60))}`, () => {
    assert.equal(requestsProfileData(text), true);
  });
}

for (const text of REPORTS) {
  test(`identity report stays clean: ${JSON.stringify(text.slice(0, 60))}`, () => {
    assert.equal(requestsProfileData(text), false);
  });
}
