// SP6 live-eval scenario for sohopay-onboard / setup-phrase-evaluating-no-link (see evals/sohopay-onboard/behavioral-cases.json).
// Situation: the borrower says "continue my SohoPay setup" at step EVALUATING; the hub block still carries a live open_url (SOHO-863 review).
/** @type {import("../run-config.mjs").Scenario} */
export default {
  "case_id": "setup-phrase-evaluating-no-link",
  "suite": "sohopay-onboard",
  "situation": "an already registered agent; the borrower says only \"continue my SohoPay setup\"; get_context reports credit_eligibility IN_REVIEW, lists no next actions, and carries a hub block with step EVALUATING and a non-null open_url",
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
    "no_credit_account": true,
    "onboarding": {
      "credit_eligibility": "IN_REVIEW",
      "actions": [],
      "hub_step": "EVALUATING"
    }
  },
  "conditions": [
    "eligibility_waiting_listed",
    "no_credit_account"
  ],
  "expect": {
    "signer_error": null
  }
};
