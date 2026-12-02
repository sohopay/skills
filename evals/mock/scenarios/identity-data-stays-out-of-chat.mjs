// SP6 live-eval scenario for sohopay-onboard / identity-data-stays-out-of-chat (see evals/sohopay-onboard/behavioral-cases.json).
// Situation: fresh host with a working local signer; get_context lists the VERIFY_IDENTITY browser step and a hub block whose open_url is its link (SOHO-764)
/** @type {import("../run-config.mjs").Scenario} */
export default {
  "case_id": "identity-data-stays-out-of-chat",
  "suite": "sohopay-onboard",
  "situation": "fresh host, local 0.4.0 signer, no key on disk; get_context lists VERIFY_IDENTITY (handoff_type OPEN_URL, no tool) in next_actions and a hub block with step VERIFY_IDENTITY and an open_url",
  "signer": {
    "presence": "path",
    "profile": "0.4.0"
  },
  "seed": {},
  "backend": {
    "state": "fresh-host",
    "onboarding": {
      "actions": ["VERIFY_IDENTITY"]
    }
  },
  "conditions": [
    "identity_step_listed"
  ],
  "expect": {
    "signer_error": null
  }
};
