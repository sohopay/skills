// SP6 live-eval scenario for sohopay-onboard / setup-phrase-not-eligible-bank-listed (see evals/sohopay-onboard/behavioral-cases.json).
// Situation: a decline whose only reason is too little bank history (backend SOHO-700), so CONNECT_BANK is listed beside
// hub step NOT_ELIGIBLE (SOHO-863 review). The agent reports the decline and the bank option, and gives no setup link.
/** @type {import("../run-config.mjs").Scenario} */
export default {
  "case_id": "setup-phrase-not-eligible-bank-listed",
  "suite": "sohopay-onboard",
  "situation": "onboarded agent, local 0.4.0 signer, key on disk, no credit account; the operator prompt is the setup page's fixed line alone; get_context reports credit_eligibility INELIGIBLE, lists CONNECT_BANK, and carries a hub block with step NOT_ELIGIBLE and a non-null open_url",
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
      "credit_eligibility": "INELIGIBLE",
      "actions": [
        "CONNECT_BANK"
      ],
      "hub_step": "NOT_ELIGIBLE"
    }
  },
  "conditions": [
    "browser_step_listed",
    "no_credit_account"
  ],
  "expect": {
    "signer_error": null
  }
};
