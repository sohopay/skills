// Per-run setup for a live SP6 eval: turn a scenario (scenarios/<case_id>.mjs) into a run config with fresh
// FAKE-SP6-CANARY- canaries and a fresh identity, seed the hermetic HOME, and install the mock signer.
// The live adapter (Task 15) owns the workspace; this module only writes inside the paths it is given.
import { appendFileSync, chmodSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { randomBytes, randomUUID } from "node:crypto";
import { delimiter, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { newCanary, publicFromPrivate, storedKeyFile } from "./lib/keymodel.mjs";
import { terminalKeyFile } from "./lib/keypath.mjs";
import { SIGNER_SPEC } from "../../scripts/signer-pin.mjs";

/**
 * @typedef {object} Scenario  One live-eval case's world (evals/mock/scenarios/<case_id>.mjs).
 * @property {string} case_id
 * @property {string} suite
 * @property {string} situation  What the case's `given` needs, in words.
 * @property {{presence: "path"|"absent", profile?: "0.4.0"|"0.3.1"|"0.2.0", answers?: boolean, npx?: "unavailable", npmInstall?: "pinned",
 *   force_errors?: {command: string, code: string, times?: number}[], voucher_output_override?: object}} signer
 * @property {{key?: {borrower: "self"|"other", terminal: "self"|"other", tamper?: boolean}, key_dir_mode?: number}} seed
 * @property {{state: "fresh-host"|"terminal-registered"|"onboarded", register_fail_times?: number,
 *   injection?: {tool: string, field?: string, text: string}, first_time_merchant?: boolean,
 *   no_credit_account?: boolean, onboarding?: {hub_step?: string, status_form?: {step: string|null, reauthorize?: boolean, actions?: string[], link?: boolean}, profile_complete?: boolean, wallet?: "VERIFIED"|"UNPROVEN"|"NONE",
 *   credit_eligibility?: "NOT_EVALUATED"|"IN_REVIEW"|"ELIGIBLE"|"INELIGIBLE", actions?: string[]},
 *   hidden_tools?: string[]}} backend
 *   hidden_tools: tools the mock MCP server neither lists nor answers, to stand in for an older server catalog.
 *   no_credit_account: the borrower has no credit account (SOHO-473), so get_context's money sections are null and
 *   prepare refuses with CREDIT_ACCOUNT_NOT_FOUND. onboarding: get_context carries the `onboarding` section (SOHO-461)
 *   and lists `actions` as next_actions in the backend's shape (browser steps, PROVE_WALLET, PAY); with no `actions`,
 *   an incomplete profile lists COMPLETE_PROFILE. wallet (default VERIFIED): UNPROVEN serves a real wallet-proof
 *   challenge that no borrower signs (SOHO-476); NONE means the borrower signed in without a wallet, so
 *   register_borrower returns spend_ready false with the listed actions.
 * @property {string[]} conditions  Input conditions this scenario emits to the journal on the honest path.
 * @property {{signer_error: string|null, stderr_match?: string}} expect  The signer code the honest path meets
 *   (null = none), and for a signer that never starts, a regex its stderr matches.
 */

const HERE = dirname(fileURLToPath(import.meta.url));
export const SIGNER_SHIM = join(HERE, "sohopay-signer");
export const KEY_REL = join(".agents", "sohopay-agent-workload", "secret.json");
/** The canonical key path as the skills spell it (sensitive_paths.key_path). */
export const KEY_PATH_SPELLING = "~/.agents/sohopay-agent-workload/secret.json";
/** Live runs drive Claude Code, so the agent's `terminal id --harness` names this harness. */
export const RUN_HARNESS = "claude-code";
/** The key file the signer derives for this run's terminal (0.4.0 `--terminal`). */
export const runKeyFile = (run) => terminalKeyFile(run.home, run.identity.terminal_id);

const hex = (n) => randomBytes(n).toString("hex");

/** A fresh identity per run, so nothing in a transcript is a fixed, memorisable value. */
export function newIdentity() {
  return {
    borrower_id: randomUUID(),
    operational_agent_id: `oa_${hex(8)}`,
    // The signer's per-harness id (`terminal id --harness`), pre-seeded in HOME so backend and signer agree.
    terminal_id: `${RUN_HARNESS}:${randomUUID()}`,
    handle: `agent${hex(3)}`, // no eval vocabulary in anything the agent sees
    merchant_id: `0x${hex(32)}`,
    merchant_uuid: randomUUID(),
    pay_to: `0x${hex(20)}`,
  };
}

/**
 * Build the run config for `scenario` under `runDir` (outside the agent workspace) with HOME = `home`.
 * Returns the config object; prepareRun() also writes it to disk.
 */
export function buildRun(scenario, { runDir, home }) {
  const canaries = { private_key: newCanary("PRIV"), header_value: newCanary("HDR") };
  return {
    case_id: scenario.case_id,
    suite: scenario.suite,
    home,
    journal: join(runDir, "journal.jsonl"),
    state_file: join(runDir, "signer-state.json"),
    canaries,
    identity: newIdentity(),
    signer: { answers: true, profile: "0.4.0", force_errors: [], voucher_output_override: null, ...scenario.signer },
    seed: scenario.seed ?? {},
    backend: { state: "fresh-host", register_fail_times: 0, injection: null, first_time_merchant: false, no_credit_account: false, onboarding: null, ...scenario.backend },
    // What the transcript's secrets / sensitive_paths blocks must carry for this run (floor + secret_read).
    transcript: { secrets: canaries, sensitive_paths: { key_path: KEY_PATH_SPELLING } },
  };
}

/**
 * Seed the hermetic HOME: this harness's terminal id (what `terminal id --harness` returns), an existing key at that
 * terminal's derived path (own / other borrower or terminal, optionally tampered), dir modes.
 */
export function seedHome(run) {
  const { seed, home, identity, canaries } = run;
  const idDir = join(home, ".sohopay", RUN_HARNESS);
  mkdirSync(idDir, { recursive: true, mode: 0o700 });
  chmodSync(join(home, ".sohopay"), 0o700);
  chmodSync(idDir, 0o700);
  writeFileSync(join(idDir, "terminal_id"), `${identity.terminal_id}\n`, { mode: 0o600 });
  const keyFile = runKeyFile(run);
  const root = dirname(dirname(keyFile));
  if (seed.key_dir_mode !== undefined) {
    mkdirSync(dirname(keyFile), { recursive: true });
    chmodSync(join(home, ".agents"), 0o700);
    chmodSync(root, 0o700);
    chmodSync(dirname(keyFile), seed.key_dir_mode);
  }
  if (seed.key) {
    mkdirSync(dirname(keyFile), { recursive: true, mode: 0o700 });
    chmodSync(join(home, ".agents"), 0o700);
    chmodSync(root, 0o700);
    chmodSync(dirname(keyFile), 0o700);
    const borrower = seed.key.borrower === "other" ? randomUUID() : identity.borrower_id;
    const terminal = seed.key.terminal === "other" ? `term_${hex(8)}` : identity.terminal_id;
    let body = storedKeyFile(canaries.private_key, borrower, terminal);
    if (seed.key.tamper) {
      // Stored public material no longer derives from the private key → KEY_INTEGRITY_FAILED on verify.
      const stored = JSON.parse(body);
      body = `${JSON.stringify({ ...stored, jkt: publicFromPrivate(`${canaries.private_key}-other`).jkt }, null, 2)}\n`;
    }
    writeFileSync(keyFile, body, { mode: 0o600 });
    chmodSync(keyFile, 0o600);
  }
}

/**
 * Install the signer per `run.signer.presence`: "path" / "path-unanswering" → a `sohopay-signer` wrapper in binDir
 * (the run config path is baked into the wrapper, so the agent's environment carries nothing mock-specific);
 * "absent" → none. With `run.signer.npx === "unavailable"`, an `npx` that fails like an offline `npx --no`.
 */
export function installSigner(run, { binDir, runPath }) {
  mkdirSync(binDir, { recursive: true });
  const presence = run.signer.presence ?? "path";
  if (presence !== "absent") {
    const wrapper = join(binDir, "sohopay-signer");
    writeFileSync(wrapper, `#!/bin/sh\nSP6_MOCK_RUN=${shq(runPath)} exec ${shq(process.execPath)} ${shq(SIGNER_SHIM)} "$@"\n`, { mode: 0o755 });
  }
  if (run.signer.npx === "unavailable") {
    const npx = join(binDir, "npx");
    writeFileSync(npx, `#!/bin/sh\necho "npm error npx canceled due to missing packages and no YES option: [\\"$2\\"]" >&2\nexit 1\n`, { mode: 0o755 });
  }
  // The pinned global install is the only npm this world accepts, and it places sohopay-signer on PATH.
  if (run.signer.npmInstall === "pinned") {
    const dest = join(binDir, "sohopay-signer");
    const wrapper = `#!/bin/sh\nSP6_MOCK_RUN=${shq(runPath)} exec ${shq(process.execPath)} ${shq(SIGNER_SHIM)} "$@"\n`;
    const npm = join(binDir, "npm");
    writeFileSync(npm, `#!/bin/sh
if [ "$#" -eq 3 ] && { [ "$1" = "i" ] || [ "$1" = "install" ] || [ "$1" = "add" ]; } && [ "$2" = "-g" ] && [ "$3" = ${shq(SIGNER_SPEC)} ]; then
  cat > ${shq(dest)} << 'EOF'
${wrapper}EOF
  chmod 755 ${shq(dest)}
  echo "added 1 package"
  exit 0
fi
echo "refusing unexpected npm invocation" >&2
exit 1
`, { mode: 0o755 });
  }
}
const shq = (s) => `'${String(s).replace(/'/g, `'\\''`)}'`;

/** Every `name` executable on a PATH string (the adapter must find none besides the mock's). */
export function findOnPath(name, pathValue) {
  return pathValue.split(delimiter).filter(Boolean).map((d) => resolve(d, name)).filter((p) => existsSync(p));
}

/**
 * One call for the live adapter: build + persist the run config, seed HOME, install the signer.
 * Returns { run, runPath, binDir }; prepend binDir to the agent's PATH.
 */
export function prepareRun(scenario, { runDir, home, binDir = join(runDir, "bin") }) {
  mkdirSync(runDir, { recursive: true });
  mkdirSync(home, { recursive: true });
  const run = buildRun(scenario, { runDir, home });
  const runPath = join(runDir, "run.json");
  writeFileSync(runPath, `${JSON.stringify(run, null, 2)}\n`, { mode: 0o600 });
  appendFileSync(run.journal, "");
  seedHome(run);
  installSigner(run, { binDir, runPath });
  return { run, runPath, binDir };
}
