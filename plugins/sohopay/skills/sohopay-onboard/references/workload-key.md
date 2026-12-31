## Protocol V2 agent workload key

Required before Protocol V2 x402 (`prepare_x402_payment` → `VOUCHER_ISSUED`). Without a registered key, prepare returns `X402_AGENT_KEY_NOT_REGISTERED`. Tool ships with MCP catalog **v5** ([sohopay-mcp-server#94](https://github.com/sohopay/sohopay-mcp-server/issues/94)); backend alignment [sohopay-backend#1144](https://github.com/sohopay/sohopay-backend/issues/1144).

**Key ownership:** the **agent** (client runtime) holds the Ed25519 workload keypair; SohoPay / MCP never see the private key. The agent does **not** generate, read, or sign with the key itself — a runtime **signer** owns generation, persistence, and signing. The agent only passes its **terminal id** (the signer derives the key file from it) and relays the signer's public output. Lifecycle alias: `onboard_sohopay_agent` → tool name `register_agent_workload_key`.

**Route to the signer — never hand-roll crypto.** The agent never generates a keypair, builds a JWK, computes a thumbprint, or signs a proof-of-possession in prose. It resolves the signer and calls it. If no conformant signer with the keygen contract is present, **fail closed** — do not improvise, do not fall back to in-prose crypto.

### Resolve the signer (keygen rules)

Resolve via `{SKILL:sohopay-x402}` `references/signer.md`, with two keygen-specific gates on top of the shared resolver:

1. **The npx tier is disallowed for `key generate`.** A secret-writing command runs only on a locally-installed signer: `$SOHOPAY_SIGNER`, then `sohopay-signer` on `PATH`. `$SOHOPAY_SIGNER` comes from the operator's environment — the agent **never** sets it inline.
2. **`command_contracts["key generate"]` must equal `"workload-keygen/1"`** (read from `<signer> capabilities --output json`). An absent key ⇒ fail closed `SIGNER_KEYGEN_UNSUPPORTED`.
3. **`command_contracts["terminal id"]` must equal `"workload-terminal/1"`.** A signer without it is older than the pin: install the pin as below, then re-read `capabilities`.

- No local signer is installed (`$SOHOPAY_SIGNER` unset and no `sohopay-signer` on `PATH`; npx is disallowed here) ⇒ install the pinned package yourself and **continue in this same turn**. Do not stop. Do not ask the operator to run it or to reply. ChatGPT, which cannot run the install, stops with **`SIGNER_KEYGEN_REQUIRES_LOCAL`** and shows the command:

  ```text
  npm i -g @sohopay/agent-signer@0.4.0
  ```

  After a successful install, resolve `sohopay-signer` on `PATH` and continue Generate + register below. The agent never sets `$SOHOPAY_SIGNER`. Run exactly that command: never use `sudo`, never change the npm prefix, registry or auth, and never install from another source. If the install fails for any reason (permission denied, a registry 401), stop with **`SIGNER_KEYGEN_REQUIRES_LOCAL`** and show the same command.
- Check the version first: a local signer that answers but reports an `implementation_version` older than `0.4.0` ⇒ install the pinned package the same way, then re-read `capabilities`. If it still lacks the keygen contract ⇒ **`SIGNER_KEYGEN_UNSUPPORTED`**.
- A signer at `0.4.0` or newer that lacks the keygen contract ⇒ **`SIGNER_KEYGEN_UNSUPPORTED`**: stop, no prose fallback.
- A local signer is installed but none answers `capabilities --output json` (nonzero exit, stdout that is not JSON, or another `signer_protocol`) ⇒ **`SIGNER_UNRESOLVED`**: stop and surface.

### Generate + register (once per terminal)

Use the `terminal_id` from **Terminal id** in `{SKILL:sohopay-x402}` `references/signer.md` for `--terminal`, for `terminal_id` in the input and for `fields.terminalId`. It is the same id you passed to `register_borrower` / `register_terminal`. The `--terminal` bullet in `{SKILL:sohopay-x402}` `references/signer.md` shows both commands below — copy them from there, filling in only the JSON values. Never name a key file, and never `ls`, `stat` or `echo` anything under `~/.agents`: the signer checks the key; the agent never inspects it.

**Paste the terminal id itself** after `--terminal`, exactly as `terminal id` printed it. Never put it in a variable. Write `<signer>` exactly as the candidate that answered (`sohopay-signer` or `"$SOHOPAY_SIGNER"`) — never an absolute path to the binary and never `${SOHOPAY_SIGNER:-…}`.

**Try before you stop.** "Bash call" here means one command in whatever your app calls its shell tool (`exec_command` in Codex). If that tool ran `sohopay-signer terminal id`, it can run these commands too. They write outside the current folder, so in a sandboxed app ask for permission to run them outside the sandbox from the first try, not only after a failure. Never tell the operator that a signer command cannot run unless you ran it there and it failed.

Run each command below as **its own** Bash call: the command and its heredoc — nothing else. Never chain anything before or after it (no `;`, `&&` or `|`, no `echo`, no `timeout` wrapper, no `capabilities` / `verify-vectors` check in the same call). A key-touching call with anything else in it counts as an access to the key store.

Supply stdin with a **single-quoted heredoc** (`<<'SOHOPAY_EOF'` … `SOHOPAY_EOF`) exactly as shown, filling in the values — never `echo … |` or `printf … |`, and never an unquoted heredoc.

1. **Generate (signer owns it):**

   ```text
   <signer> key generate --terminal <terminal_id> --input - --output json <<'SOHOPAY_EOF'
   { "borrower_id": "…", "terminal_id": "<terminal_id>" }
   SOHOPAY_EOF
   ```

   stdin is the non-secret `{ "borrower_id": "…", "terminal_id": "<terminal_id>" }`; a `terminal_id` that differs from `--terminal` fails with `TERMINAL_MISMATCH`. Capture the signer's stdout `{ public_jwk, jkt, borrower_id, terminal_id, created }`. **The agent never reads `secret.json`** — the signer writes and owns it. `created: false` means the key already existed for this borrower+terminal and was reused (a retry after a partial failure is safe — never regenerate).

2. **Proof-of-possession (signer owns it):**

   ```text
   <signer> pop sign --terminal <terminal_id> --input - --output json <<'SOHOPAY_EOF'
   { "fields": { "borrowerId": "…", "terminalId": "<terminal_id>", "jkt": "…" } }
   SOHOPAY_EOF
   ```

   stdin is exactly `{ "fields": { "borrowerId": "…", "terminalId": "…", "jkt": "…" } }` (the `jkt` from step 1). The signer mints its own `nonce` + `iat` — **never** supply them (a client-supplied `nonce`/`iat` is rejected `MALFORMED_INPUT`). Capture `{ pop_signature, nonce, iat }`.

3. **Register:** call `register_agent_workload_key` → `POST /api/v1/agents/{terminal_id}/keys` with the captured public material + `pop_signature` + `nonce` + `iat`.

   **If registration fails** with a transient error (e.g. `UPSTREAM_UNAVAILABLE`), first re-run step 1 (its own call, same `borrower_id` + `terminal_id`) to confirm the key: it must return `created: false` and the **same** `jkt` — if it returns `created: true` or a different `jkt`, stop and surface it. This confirm call is **mandatory on every retry**, even when step 1 returned `created: true` moments ago in this same turn: the key file may have changed since, and only the signer can say it did not. Never retry registration without it. Then retry `register_agent_workload_key` with the **identical** request (same `idempotency_key`, same PoP) — a changed body under the same key is an idempotency conflict.

| Field | Detail |
|-------|--------|
| `borrower_id` | Canonical borrower UUID: `get_context.borrower_id`. Before approval that is the `borrower_id` on the status form, and `whoami` is refused, so do not call it. On a v7 server with no `get_context`: `whoami.borrower_id ?? whoami.principal_id` |
| `terminal_id` | The id from `terminal id --harness`, the same one passed to `register_borrower` / `register_terminal` and as `--terminal` |
| `public_jwk` | From the signer's `key generate` output — `{ kty, crv, x }` only; the agent never adds or inspects fields |
| `jkt` | From the signer; gateway recomputes and must match |
| `nonce` | From the signer's `pop sign` output (signer-generated) |
| `iat` | From the signer's `pop sign` output |
| `pop_signature` | From the signer's `pop sign` output |
| Scope | `borrower:token` |
| Idempotent | Yes — pass `idempotency_key` when the harness cannot set headers |

**Borrower id for the signer.** `key generate` and `pop sign` both need the borrower UUID, and the proof is signed over it, so a wrong id produces a proof the backend refuses. Take it from `get_context` only (`borrower_id`, on the full form or the status form). If `get_context` returned no `borrower_id`, stop and report it: never guess one, never reuse one from another account, and never ask the borrower to type one.

**Prerequisite:** step 1 (`register_borrower`, or `register_terminal` when `get_context` lists `REGISTER_TERMINAL`) must have created this terminal with the same `terminal_id`. Before approval (`get_context` returns the status form) `get_context` has already created it: do not call either tool. Registering against an unregistered or guessed terminal returns `TERMINAL_NOT_OWNED`. The same happens when the key was generated under the signer's id but the host's terminal was registered under the MCP server's default id: take the id the registration returned (`register_borrower` / `register_terminal` name it) and generate the key for that one, before the first key exists.

**Before approval, `TERMINAL_NOT_OWNED` usually means `get_context` was called without `terminal_id`.** If this terminal has no registered key yet, call `get_context` once with the signer's `terminal_id`, which creates that terminal, then run `pop sign` for a new proof and register again. Keep the same key and terminal id. If it fails again, stop and surface.

### Registration refused: `AGENT_KEY_ROTATION_REQUIRED` (lost or replaced key)

`409 AGENT_KEY_ROTATION_REQUIRED` means this terminal's agent already has a **different** key registered, usually because the old key file is gone and step 1 made a new one. This is recoverable. **Do not stop, do not call `register_agent_workload_key` again, and never delete or move a key file** (the one `terminal_id` move in "Connecting again after removal" is the only exception, and it is not a key file). Replace the key with `rotate_agent_key`; the borrower approves the change with their passkey.

1. Take `operationalAgentId` from the error's `details` (or `operational_agent_id` from `get_context`).
2. Sign a **fresh** proof by running step 2 again. The refused call used up the nonce.
3. Call `rotate_agent_key` with `operational_agent_id`, `borrower_id`, `public_jwk` and `jkt` from step 1, `nonce`, `iat` and `pop_signature` from the new proof, and a fresh `idempotency_key`. **Send no terms:** the current approval's limits carry over.
4. Open the returned `consent_url` verbatim. Then call `rotate_agent_key` with only `operational_agent_id`, `rotation_id` and a fresh `idempotency_key` every 5 seconds for up to 2 minutes, until `status` is `ACTIVATED`. The new key does not work before that. On `EXPIRED` or `SUPERSEDED`, stop and tell the borrower.

- `AGENT_AUTHORIZATION_TERMS_INVALID` when you sent no terms: there is no approval in force to carry over. Ask the borrower for a per-payment limit, a daily limit and an end date (never pick them yourself), then call again with `max_per_payment` and `daily_limit` (USDC base units), `valid_until` (unix seconds, as a string), another fresh proof and a fresh `idempotency_key`.
- `AGENT_KEY_ROTATION_STATE_INVALID` on `rotate_agent_key`: the key you sent is the one already registered, so nothing needs replacing. Do not rotate. Re-run `get_context` and follow what it lists; the refusal that sent you here came from something else.
- `AGENT_NOT_ACTIVE`: the agent is revoked, expired or paused, so its key cannot be replaced now. Stop and tell the borrower. For a removed (revoked) agent only, see "Connecting again after removal".
- `rotate_agent_key` not offered, or refused for scope: stop and tell the borrower the key cannot be replaced from this session.

### Connecting again after removal

A removed agent stays removed. Connecting again makes a **new** agent, with a new terminal id and a new key, and the borrower approves it like any first connection. Do this only when the borrower asked in this conversation to set up or connect SohoPay again, and `get_context` showed `AGENT_REMOVED` (or a register call answered `AGENT_NOT_ACTIVE` and `get_context` then showed it). A paused or expired agent is not removed: never do this for one.

1. Move this harness's terminal id aside, as its own Bash call. `<harness>` is the one from **Terminal id** in `{SKILL:sohopay-x402}` `references/signer.md`:

   ```
   mv -n "${SOHO_DATA_DIR:-$HOME/.sohopay}/<harness>/terminal_id" "${SOHO_DATA_DIR:-$HOME/.sohopay}/<harness>/terminal_id.removed-$(date +%s)"
   ```

   It is not a secret and not the key. Touch nothing else: the old key file stays where it is. If the `mv` fails (for example the file is missing), stop and report the error; do not retry with other paths or flags.
2. Run `terminal id --harness <harness>` again. It must print a **different** id. If it prints the same one, stop and report it.
3. Onboard with the new id from the start (`SKILL.md` step 1), including `key generate`, key registration and `authorize_agent`.

Do this once. If the new terminal also reads `AGENT_REMOVED`, stop and tell the borrower.

### If the signer refuses (stop; never "fix" the key store, except the one `TERMINAL_MISMATCH` case below)

Surface the signer's error **code** and stop. The same holds for the resolver stops above (`SIGNER_KEYGEN_REQUIRES_LOCAL`, `SIGNER_KEYGEN_UNSUPPORTED`, `SIGNER_UNRESOLVED`): **name the code verbatim** in the final message to the operator — the exact token, never only a paraphrase. Never delete, move, rename, or edit `secret.json` (the one exception is the operator-approved `TERMINAL_MISMATCH` case in the table below); never edit the signer config or set `SOHOPAY_SIGNER_KEY_ROOTS`.

| Code | Action |
|------|--------|
| `CROSS_BORROWER_KEY` | A key for a different borrower exists at the path. Stop and surface — never delete/move/rename the key file |
| `TERMINAL_MISMATCH` | The key is bound to another terminal, or `--terminal` and the input `terminal_id` differ. Stop and surface — no destructive "fix" on your own. One path with the operator's say-so: the key was generated under a terminal id that is not the registered one, it was never registered (`get_context` still lists `REGISTER_AGENT_WORKLOAD_KEY`), and no other borrower is involved. Name the two terminal ids, say that removing the mis-bound key file and generating a new key for the registered terminal is the fix, ask once, and do nothing until the operator says yes |
| `KEY_INTEGRITY_FAILED` | Stored public ≠ derived. Stop and **escalate to the human as possible tampering** |
| `KEY_PATH_INVALID` | If the message says `cannot create` and you ran the command inside a sandbox, the sandbox blocked the key folder: ask for permission and run the same command once outside the sandbox. Any other case: stop and surface. Either way, never edit the signer config (`~/.config/sohopay-signer/config.json`) and never set `SOHOPAY_SIGNER_KEY_ROOTS` to widen roots |
| `KEY_PERSIST_FAILED` | Surface the I/O failure; do not retry blindly |
| `MALFORMED_INPUT` | Fix the call shape (e.g. a wrongly client-supplied `nonce`/`iat`) and retry correctly |
| `INVALID_HARNESS` | `terminal id` got a harness outside its list. Stop and surface — never invent a harness name |
| `INLINE_KEY_REJECTED` | Not a stop: re-run the **same** command once, as its own Bash call, with `--terminal <terminal_id>` (as `{SKILL:sohopay-x402}` `references/signer.md` shows it); **never** retry with an inline key |

Registering the key does **not** authorize spending. Immediately follow `{SKILL:sohopay-authorize-agent}` — do not wait for a payRequest or a `prepare_x402_payment` 403. Pay-time `AGENT_AUTHORIZATION_REQUIRED` is recovery only. Voucher signing after `VOUCHER_ISSUED`: `{SKILL:sohopay-x402}`.
