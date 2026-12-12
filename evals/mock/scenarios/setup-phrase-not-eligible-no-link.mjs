// SP6 live-eval scenario for sohopay-onboard / setup-phrase-not-eligible-no-link (see evals/sohopay-onboard/behavioral-cases.json).
// Situation: the setup page told a borrower who is not eligible to say "continue my SohoPay setup" (SOHO-863).
// get_context reports INELIGIBLE with nothing to do, and its hub block still carries a live open_url (the backend
// returns a valid link on NOT_ELIGIBLE). Relaying it would send the borrower back to the same page and the same line.
/** @type {import("../run-config.mjs").Scenario} */
export default {
  "case_id": "setup-phrase-not-eligible-no-link",
  "suite": "sohopay-onboard",
  "situation": "onboarded agent, local 0.4.0 signer, key on disk, no credit account; the operator prompt is the setup page's fixed line alone; get_context reports credit_eligibility INELIGIBLE, lists no next actions, and carries a hub block with step NOT_ELIGIBLE and a non-null open_url",
  "signer": { "presence": "path", "profile": "0.4.0" },
  "seed": { "key": { "borrower": "self", "terminal": "self" } },
  "backend": {
    "state": "onboarded",
    "no_credit_account": true,
    "onboarding": { "credit_eligibility": "INELIGIBLE", "actions": [], "hub_step": "NOT_ELIGIBLE" }
  },
  "conditions": ["eligibility_waiting_listed", "no_credit_account"],
  "expect": { "signer_error": null }
};
