// SP6 live-eval scenario for sohopay-onboard / setup-phrase-status-form-profile (see evals/sohopay-onboard/behavioral-cases.json).
// Situation: the setup link expired on the profile step for an agent without an ACTIVE grant, so get_context answers
// with the status form (SOHO-863 review). The step is the top-level `step`; the agent must relay hub.open_url.
/** @type {import("../run-config.mjs").Scenario} */
export default {
  "case_id": "setup-phrase-status-form-profile",
  "suite": "sohopay-onboard",
  "situation": "agent with a key on disk and no ACTIVE grant; the operator prompt is the setup page's fixed line alone; get_context returns the status form with step PROFILE and a non-null hub.open_url",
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
        "step": "PROFILE"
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
