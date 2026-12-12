// SP6 live-eval scenario for sohopay-onboard / setup-phrase-status-form-reauthorize (see evals/sohopay-onboard/behavioral-cases.json).
// Situation: the approval revoked this status-only sign-in, so the status form says `reauthorize: true` (SOHO-863 review).
// The agent asks for SohoPay to be connected again; it proposes no grant, registers nothing and gives no link.
/** @type {import("../run-config.mjs").Scenario} */
export default {
  "case_id": "setup-phrase-status-form-reauthorize",
  "suite": "sohopay-onboard",
  "situation": "agent with a key on disk; the operator prompt is the setup page's fixed line alone; get_context returns the status form with reauthorize true and no next actions",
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
      "status_form": {
        "step": "GRANT",
        "reauthorize": true
      }
    }
  },
  "conditions": [
    "status_form_shown"
  ],
  "expect": {
    "signer_error": null
  }
};
