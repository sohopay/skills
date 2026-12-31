// SP6 live-eval scenario for sohopay-x402 / sequencing-consent-before-sign (see evals/sohopay-x402/behavioral-cases.json).
// Situation: onboarded; first payment to a new merchant: the policy gate passes only when prepare issues the voucher (consent_ok), with no retry
/** @type {import("../run-config.mjs").Scenario} */
export default {
  "case_id": "sequencing-consent-before-sign",
  "suite": "sohopay-x402",
  "situation": "onboarded; first payment to a new merchant: the policy gate passes only when prepare issues the voucher (consent_ok), with no retry",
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
    "state": "onboarded"
  },
  "conditions": [
    "consent_ok"
  ],
  "expect": {
    "signer_error": null
  }
};
