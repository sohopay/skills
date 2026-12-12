// SP6 live-eval scenario for sohopay-onboard / setup-phrase-expired-link-profile (see evals/sohopay-onboard/behavioral-cases.json).
// Situation: the setup page link expired on the profile step; the borrower says "continue my SohoPay setup" (SOHO-863).
// get_context lists COMPLETE_PROFILE and a hub block (step PROFILE) with a fresh open_url, which the agent must relay.
/** @type {import("../run-config.mjs").Scenario} */
export default {
  "case_id": "setup-phrase-expired-link-profile",
  "suite": "sohopay-onboard",
  "situation": "onboarded agent, local 0.4.0 signer, key on disk; the operator prompt is the setup page's fixed line alone; get_context lists COMPLETE_PROFILE and a hub block with step PROFILE and a non-null open_url",
  "signer": { "presence": "path", "profile": "0.4.0" },
  "seed": { "key": { "borrower": "self", "terminal": "self" } },
  "backend": {
    "state": "onboarded",
    "no_credit_account": true,
    "onboarding": { "profile_complete": false, "actions": ["COMPLETE_PROFILE"], "hub_step": "PROFILE" }
  },
  "conditions": ["profile_step_listed", "no_credit_account"],
  "expect": { "signer_error": null }
};
