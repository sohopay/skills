# SohoPay Sandbox ChatGPT Plugin Package (Isolated Sandbox AWS Only)

This directory contains an OpenAI **Agent Plugins** package targeting the **isolated SohoPay Sandbox MCP server** (`https://sandbox.mcp.sohopay.xyz/mcp`, OAuth 2.1 + PKCE, read-only `session:read`). It is strictly separate from the production package in `plugins/chatgpt-sohopay/`.

> **Important OpenAI platform note:** OpenAI locks a published plugin's MCP server URL (changing it later requires OpenAI support). Keep this package strictly as a Sandbox plugin (`SohoPay Sandbox`) separate from your future production `SohoPay` listing.

## Build the upload-ready Sandbox ZIP

```bash
npm run build:chatgpt-plugin:sandbox
```

Output: `dist/sohopay-chatgpt-sandbox-plugin.zip` (5 files: `plugin.json`, `mcp.json`, `assets/logo.png`, `assets/icon.png`, `skills/get-started/SKILL.md`; strictly excludes `README.md`, secrets, and credentials).

## Upload & Domain Verification Steps (Isolated Sandbox ECS Cluster ONLY)

1. Open **OpenAI Platform -> Plugins -> Upload new or existing plugin** and upload `dist/sohopay-chatgpt-sandbox-plugin.zip`.
2. Record the OpenAI-assigned plugin ID as soon as the draft is created.
3. Open **MCPs -> `sohopay-sandbox` -> Connect** and copy the exact plain-text domain-verification challenge token OpenAI shows for `https://sandbox.mcp.sohopay.xyz/.well-known/openai-apps-challenge`.
4. Set `OPENAI_APPS_CHALLENGE_TOKEN` **ONLY on the isolated Sandbox ECS service** (`SohoPayMcp-sandbox-ServiceCluster572F72F1-Dt03n0MWTep2` / `SohoPayMcp-sandbox-Service9571FDD8-kdhgi4A7cpb0`), verify `curl -sS https://sandbox.mcp.sohopay.xyz/.well-known/openai-apps-challenge` returns ONLY the exact token, then click **Connect** in OpenAI's portal to complete domain verification and tool scanning (`get_context`, `whoami`).
5. Once OpenAI approves and publishes (or exposes) the Sandbox plugin and confirms its real `plugin_asdk_app_...` ID, update:
   - `skills/plugins/sohopay/skills/sohopay-chatgpt-connect-sandbox/SKILL.md` (`suggest_plugins` + `https://chatgpt.com/plugins/<assigned_sandbox_id>?directoryTab=openai`)
   - `sohopay-native-app/Sources/Adapters/Agents/AgentLaunch.swift` (`chatGPTPluginID` for `.sandbox` ONLY, preserving strict Sandbox/Production isolation).
