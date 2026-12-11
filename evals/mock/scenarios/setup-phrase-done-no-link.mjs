// SP6 live-eval scenario for sohopay-onboard / setup-phrase-done-no-link (see evals/sohopay-onboard/behavioral-cases.json).
// Situation: the borrower says "continue my SohoPay setup" at step DONE; the hub block still carries a live open_url (SOHO-863 review).
/** @type {import("../run-config.mjs").Scenario} */
export default {
  "case_id": "setup-phrase-done-no-link",
  "suite": "sohopay-onboard",
  "situation": "an agent with an ACTIVE grant and available credit; the borrower says only \"continue my SohoPay setup\"; get_context reports purchasing_power.can_pay true, lists no next actions, and carries a hub block with step DONE and a non-null open_url",
  "signer": {
    "presence": "path",
    "profile": "0.4.0"
  },
  "seed": {
    "key": {
      "borrower": "self",
      "terminal": "self"
    }
  },
  "backend": {
    "state": "onboarded",
    "onboarding": {
      "credit_eligibility": "ELIGIBLE",
      "actions": [],
      "hub_step": "DONE"
    }
  },
  "conditions": [],
  "expect": {
    "signer_error": null
  }
};
