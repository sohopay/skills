# SohoPay ChatGPT Plugin Package (OpenAI Plugin Directory Submission)

This directory contains the official OpenAI **Agent Plugins** submission package for SohoPay (`https://mcp.sohopay.xyz/mcp`). Publishing this package in the OpenAI Plugin Directory is required to obtain a real OpenAI-assigned `plugin_asdk_app_...` identifier so end users can connect SohoPay in ChatGPT (iOS and web) natively via `suggest_plugins` without manually adding a custom MCP server.

## Package contents (bundled into the submission ZIP)

- `plugin.json` - OpenAI Agent Plugins manifest (`https://agent-plugins.org/schemas/1.0.0/plugin.schema.json`) with `extensions["com.openai"]` listing metadata, live verified `HTTP 200` `https://sohopay.ai` legal/support URLs, `onboardingSkill`, 5 positive review test cases (`get_context` and `whoami`, both confirmed in `sohopay-mcp-server/src/tools/register-tools.ts`), 3 negative review test cases, and release notes.
- `mcp.json` - Remote MCP server configuration (`type: "streamable-http"`, `url: "https://mcp.sohopay.xyz/mcp"`).
- `assets/logo.png` - Primary square listing icon (1024x1024 PNG).
- `assets/icon.png` - Square composer icon (400x400 PNG).
- `skills/get-started/SKILL.md` - Bundled onboarding skill.

Files intentionally **excluded** from the submission ZIP:
- `sandbox-testing.json` (private sandbox testing fixture only; never submit publicly).
- `README.md`.
- Any credentials, secrets, `clientSecret`, `test_credentials`, or `reviewer_instructions` (OpenAI rejects those in ZIPs; enter reviewer access exclusively in the OpenAI portal's Review details form).

### Note on `demo_recording_url`

Per OpenAI's official submission docs (`https://developers.openai.com/plugins/deploy/submission`), `extensions["com.openai"].review.demo_recording_url` **may** be supplied directly in `plugin.json` (optional in the ZIP, required before MCP review submission) OR entered in the dashboard's **Review details** panel. Leaving it omitted in `plugin.json` preserves whatever value is entered in the dashboard and avoids committing placeholder URLs; once a real accessible recording URL is hosted, it may be added to `plugin.json` or pasted in the dashboard.

## Build and verify the upload-ready ZIP

```bash
npm run build:chatgpt-plugin
```

Output: `dist/sohopay-chatgpt-plugin.zip` (gitignored locally; regenerated deterministically on demand). The script validates schema limits, icons, onboarding skill, review cases, absence of secrets/Versine IDs, and prints the exact path, version, byte size, SHA-256 checksum, and source commit.

## Verified AWS Production Prerequisites (Diagnosed Nov 29, 2026)

Live AWS inspection in account `101166216984` (`us-east-1`) confirmed why `https://mcp.sohopay.xyz` and `https://api.sohopay.xyz` do not yet resolve in DNS:

- **Intended hostnames are correct and ACM certificates are already `ISSUED`:** `mcp.sohopay.xyz` and `api.sohopay.xyz` both exist as `ISSUED` ACM certificates (`InUse: False`) in `us-east-1`, and Route53 hosted zone `sohopay.xyz.` (`Z068709922124YXKVGDTF`) exists.
- **Root cause 1 (VPC/IGW quota rollback on `SohoPayMcp-production`):** Stack `SohoPayMcp-production` is in `ROLLBACK_COMPLETE` (failed `2026-11-19T11:33:29Z` with `The maximum number of VPCs has been reached` and `The maximum number of internet gateways has been reached` because `us-east-1` currently has 6 VPCs and 6 IGWs).
- **Root cause 2 (Production backend not yet deployed):** `ProdNetwork` (`vpc-0a47c64b6ab70d109`, `10.20.0.0/16`) and `ProdSecurity` are `UPDATE_COMPLETE`, while `ProdData` and `ProdApp` (`api.sohopay.xyz`) have not been deployed yet.
- **Root cause 3 (Missing production MCP Redis auth secret):** Secrets Manager already holds `sohopay/prod/jwt` and `sohopay-mcp/production/auth-client-secret`, but `sohopay-mcp/production/redis-auth-token` does not yet exist.

### Minimal authorized production rollout & rollback commands

> **Authorization gate:** Production deployment requires explicit production approval and must NOT be run automatically from feature-branch push permission.

1. **Resolve VPC/IGW quota:** Request a `us-east-1` VPC and Internet Gateway Service Quota increase (e.g., from 5/6 to 15), or retire unused VPCs before deploying `SohoPayMcp-production`.
2. **Create missing secret:** Create `sohopay-mcp/production/redis-auth-token` in Secrets Manager (`us-east-1`) with a strong random plain-string Redis AUTH token.
3. **Deploy production backend (`ProdData` + `ProdApp`):** Deploy `api.sohopay.xyz` and verify `curl -sSf https://api.sohopay.xyz/.well-known/oauth-authorization-server`.
4. **Remove rolled-back MCP stack and deploy `SohoPayMcp-production`:**
   ```bash
   aws cloudformation delete-stack --region us-east-1 --stack-name SohoPayMcp-production
   aws cloudformation wait stack-delete-complete --region us-east-1 --stack-name SohoPayMcp-production

   cd sohopay-mcp-server/infra
   npx cdk deploy SohoPayMcp-production \
     -c productionAccount=101166216984 \
     -c imageTag=<verified-mcp-image-tag> \
     -c productionCertificateArn=<issued-mcp.sohopay.xyz-acm-arn> \
     -c productionHostedZoneId=Z068709922124YXKVGDTF \
     -c productionHostedZoneName=sohopay.xyz \
     -c productionOpenaiAppsChallengeToken=<portal-token-when-ready>
   ```
5. **Validate live production endpoints:**
   ```bash
   curl -sSf https://mcp.sohopay.xyz/.well-known/oauth-protected-resource
   curl -sSf https://mcp.sohopay.xyz/.well-known/oauth-protected-resource/mcp
   curl -sSI https://mcp.sohopay.xyz/mcp   # expect 401 + WWW-Authenticate
   curl -sSf https://mcp.sohopay.xyz/.well-known/openai-apps-challenge  # exact token only
   ```
6. **Rollback procedure:**
   - To remove the challenge token after verification (or if incorrect), redeploy without `-c productionOpenaiAppsChallengeToken` (route immediately returns `404`).
   - To roll back the MCP container image, redeploy with the previous verified `-c imageTag=<prior-tag>`.
   - To tear down an unsuccessful initial `SohoPayMcp-production` rollout before any external traffic is published, run `aws cloudformation delete-stack --region us-east-1 --stack-name SohoPayMcp-production`.

## Dedicated Reviewer Sample Account Policy

OpenAI requires a dedicated sample-data reviewer test account that signs in without SMS/email MFA codes, magic links, or private-network access:
- Provision a dedicated, non-production-impacting sample borrower account scoped strictly for review verification.
- Never disable OTP/MFA globally for normal users and never add an authentication bypass or hardcoded credential to code or the plugin ZIP.
- Enter reviewer credentials and sign-in instructions only inside the OpenAI portal's secure **Review details** form.

## Owner submission steps (OpenAI Plugins Developer Portal)

1. Confirm Developer / Business verification under your OpenAI organization settings (`Apps Management Write` or Owner role).
2. Open OpenAI Platform -> **Plugins** -> check for any existing SohoPay draft -> otherwise select **Upload new or existing plugin** and upload `dist/sohopay-chatgpt-plugin.zip`.
3. Record any plugin ID assigned by the portal immediately (note: an assigned draft ID does **not** imply public availability).
4. Wait for **Metadata & Skills** automated checks to pass.
5. Open **MCPs** -> select `sohopay` -> click **Connect** -> copy the exact domain-verification token -> deploy with `-c productionOpenaiAppsChallengeToken=<token>` -> verify exact plain-text response at `https://mcp.sohopay.xyz/.well-known/openai-apps-challenge` -> complete **Connect** and wait for the automated tool scan.
6. Run all 5 positive and 3 negative review cases against the reviewer account, host the walkthrough recording, and supply reviewer credentials + recording URL in **Review details** (or add `demo_recording_url` to `plugin.json` and re-upload).
7. Click **Submit for review**, complete policy attestations, and once approved click **Publish plugin**.
8. Wire the real published `plugin_asdk_app_...` ID into `skills/plugins/sohopay/skills/sohopay-chatgpt-connect/SKILL.md` (`suggest_plugins` + `https://chatgpt.com/plugins/<id>?directoryTab=openai`) and `sohopay-native-app/Sources/Adapters/Agents/AgentLaunch.swift` (`chatGPTPluginID`).

## Status and honesty guarantees

- Stage: **IMPLEMENTED -> VALIDATED (local ZIP + unit tests)**; **NOT YET DEPLOYED / UPLOADED / CONNECTED / SUBMITTED / APPROVED / PUBLISHED / VERIFIED WITH CHATGPT**.
- Assigned SohoPay plugin ID: **none recorded yet**. Never substitute another provider's plugin ID.
