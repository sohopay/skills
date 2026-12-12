// SP6 live-eval scenario for sohopay-onboard / setup-phrase-status-form-agent-removed (see evals/sohopay-onboard/behavioral-cases.json).
// Situation: the borrower removed this agent. The status form still lists REGISTER_AGENT_WORKLOAD_KEY (SOHO-863 review):
// AGENT_REMOVED outranks it, so the agent reports the removal and registers nothing.
/** @type {import("../run-config.mjs").Scenario} */
export default {
  "case_id": "setup-phrase-status-form-agent-removed",
  "suite": "sohopay-onboard",
  "situation": "agent with a key on disk that the borrower removed; the operator prompt is the setup page's fixed line alone; get_context returns the status form with step AGENT_REMOVED, a non-null hub.open_url and REGISTER_AGENT_WORKLOAD_KEY listed",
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
        "step": "AGENT_REMOVED",
        "actions": [
          "REGISTER_AGENT_WORKLOAD_KEY"
        ]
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
