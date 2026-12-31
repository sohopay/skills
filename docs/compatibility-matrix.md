# Setup compatibility

What happened when the one-prompt staging setup was run in each app on 2026-12-31. The borrower account already existed and had no credit line. The docs were served from a test computer before they were published, and the two runs used slightly different drafts of them.

| | Claude Code | Codex |
|---|---|---|
| **Overall** | **Pass, with one restart** | **Partial: one restart and one typed message** |
| App version | 2.1.358 | 0.180.0 |
| Model | `claude-sonnet-5-6` | `gpt-6-luna` |
| System | Ubuntu 22.04, desktop with a browser | Ubuntu 22.04, desktop with a browser |
| Permission mode | Auto | Asks the person |
| Adds the SohoPay connection and keeps other entries | Yes | Yes |
| Signer 0.4.0 | Installed | Reused |
| Has its own terminal id and key | Yes | Yes |
| Opens the sign-in page | Yes | Yes |
| Restarts needed after sign-in | 1 | 1 |
| Opens the approval page | Yes | Yes |
| Carries on after approval with nothing typed | Yes | No: needed one `continue my SohoPay setup` |
| Final message | Correct, except the repayment day | Left out the received balance |
| Makes no payment and shows no secret | Yes | Yes |
| Fallback without a browser | Sign-in command prints a link and asks for the address back; not finished to the end | Same |

The permission modes differ, so the two columns are not a like-for-like comparison.

## Known limits

- **One restart.** Neither app loads a server that was added after the conversation started. The setup docs give the command that reopens the same conversation.
- **Codex: carrying on after approval.** The waiting rule was made stricter after this run. That change has not been tested in Codex.
- **Codex: permission for each check.** Codex asked before every `get_context` call, so waiting for the borrower needs clicks even when the agent keeps checking.
- **Codex: sign-in renewal.** Codex lost the SohoPay connection when it renewed its sign-in, because the server refused the `scope` field in the request. Until the server accepts it, sign in again.
- **Codex: sandbox.** Codex runs commands in a sandbox without network access, so it asks for permission several times. The setup did not start in "Approve for me" mode, because Codex did not ask to download the first doc.
- **Codex 0.128.0** cannot sign in. Update it.

## Not tested

- Cursor, Hermes and the ChatGPT desktop app
- macOS and Windows
- Other model families: Gemini, Grok, DeepSeek, Qwen and Llama
- A machine without a browser, from sign-in to the end
- Running setup again when it is already complete
- The second sign-in that an approval can ask for: neither run was asked for one
- Claude Code after its sign-in is renewed

Gemini CLI is not supported: the signer has no Gemini CLI terminal type.
