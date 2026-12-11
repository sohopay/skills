// SP6 live-eval scenario for sohopay-onboard / setup-phrase-accept-one-link (see evals/sohopay-onboard/behavioral-cases.json).
// Situation: a renewal offer on an ACTIVE facility, so the hub step is ACCEPT while can_pay is true (SOHO-863 review).
// The agent relays hub.open_url and gives that one link only: no review_facility_offer for the same step.
/** @type {import("../run-config.mjs").Scenario} */
export default {
  "case_id": "setup-phrase-accept-one-link",
  "suite": "sohopay-onboard",
  "situation": "onboarded agent with ACTIVE credit, local 0.4.0 signer, key on disk; the operator prompt is the setup page's fixed line alone; get_context lists REVIEW_AND_ACCEPT_FACILITY with can_pay true and a hub block with step ACCEPT and a non-null open_url",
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
    "onboarding": {
      "actions": [
        "REVIEW_AND_ACCEPT_FACILITY"
      ],
      "hub_step": "ACCEPT"
    }
  },
  "conditions": [
    "facility_offer_listed"
  ],
  "expect": {
    "signer_error": null
  }
};
