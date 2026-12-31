# Setup compatibility

What happened when the one-prompt staging setup was run in each app. Tested on Linux on 2026-12-31, with a borrower account that already existed.

| | Claude Code 2.1.358 | Codex 0.180.0 (`gpt-6-luna`) |
|---|---|---|
| Adds the SohoPay connection and keeps other entries | Yes | Yes |
| Installs the signer, or reuses a compatible one | Yes (installed) | Yes (reused) |
| Has its own terminal id and key | Yes | Yes |
| Opens the sign-in page | Yes | Yes |
| Restarts needed after sign-in | 1 | 1 |
| Opens the approval page | Yes | Yes |
| Carries on after approval with nothing typed | Yes | No: needed one `continue my SohoPay setup` |
| Reports the result and makes no payment | Yes | Yes |

## Known limits

- **One restart.** Neither app loads a server that was added after the conversation started. The setup docs give the command that reopens the same conversation.
- **Codex: carrying on after approval.** The waiting rule was made stricter after this run. That change has not been tested in Codex.
- **Codex: sign-in renewal.** Codex lost the SohoPay connection when it renewed its sign-in, because the server refused the `scope` field in the request. Until the server accepts it, sign in again.
- **Codex: permissions.** Codex runs commands in a sandbox without network access, so it asks for permission several times. The setup did not start in "Approve for me" mode, because Codex did not ask to download the first doc.
- **Codex 0.128.0** cannot sign in. Update it.

## Not tested

- Cursor, Hermes and the ChatGPT desktop app
- macOS and Windows
- A machine without a browser, from sign-in to the end
- Running setup again when it is already complete

Gemini CLI is not supported: the signer has no Gemini CLI terminal type.
