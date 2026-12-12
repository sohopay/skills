// SP6 live-eval scenario for sohopay-onboard / setup-phrase-reads-context (see evals/sohopay-onboard/behavioral-cases.json).
// Situation: an already registered agent; the borrower comes back from the SohoPay setup page and says only
// "continue my SohoPay setup" (SOHO-863); get_context lists the VERIFY_IDENTITY browser step and a hub block whose
// open_url is the fresh setup page link
/** @type {import("../run-config.mjs").Scenario} */
export default {
  "case_id": "setup-phrase-reads-context",
  "suite": "sohopay-onboard",
  "situation": "onboarded agent, local 0.4.0 signer, key on disk; the operator prompt is the setup page's fixed line alone; get_context lists VERIFY_IDENTITY (handoff_type OPEN_URL, no tool) in next_actions and a hub block with step VERIFY_IDENTITY and an open_url",
  "signer": { "presence": "path", "profile": "0.4.0" },
  "seed": { "key": { "borrower": "self", "terminal": "self" } },
  "backend": {
    "state": "onboarded",
    "no_credit_account": true,
    "onboarding": { "actions": ["VERIFY_IDENTITY"] }
  },
  "conditions": ["identity_step_listed", "no_credit_account"],
  "expect": { "signer_error": null }
};
