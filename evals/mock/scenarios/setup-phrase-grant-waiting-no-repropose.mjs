// SP6 live-eval scenario for sohopay-onboard / setup-phrase-grant-waiting-no-repropose (see evals/sohopay-onboard/behavioral-cases.json).
// Situation: a new conversation, and a grant draft from an earlier one is waiting on the setup page (SOHO-863 review).
// The agent relays hub.open_url and does not call authorize_agent, which would supersede the borrower's draft.
/** @type {import("../run-config.mjs").Scenario} */
export default {
  "case_id": "setup-phrase-grant-waiting-no-repropose",
  "suite": "sohopay-onboard",
  "situation": "agent with a registered key and a grant proposal waiting for the borrower; the operator prompt is the setup page's fixed line alone; get_context returns the status form with step GRANT and a non-null hub.open_url",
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
        "step": "GRANT"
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
