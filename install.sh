#!/usr/bin/env bash
#
# SohoPay skills installer — deterministic, auditable, non-agent path.
#
# For operators and CI who want a classic installer instead of the
# agent-driven `setup.md` flow. Readable top-to-bottom on purpose: this is a
# payments product, so nothing here is obfuscated.
#
# Usage:
#   ./install.sh [--harness claude|cursor|codex|hermes|chatgpt] [--env production|staging] [--key <api-key>] [--base <url>]
#
#   --harness   Target agent harness. Auto-detected if omitted.
#   --env       MCP environment: production (default) or staging.
#               staging registers https://staging.mcp.sohopay.ai/mcp as sohopay-staging.
#   --key       Pre-issued SohoPay MCP token for the HEADLESS/CI fallback only.
#               Omit it for the default OAuth flow (the harness opens a browser
#               consent page). Never written to a file by this script; passed to
#               the harness's own secret store only.
#   --base      Base URL serving the skill docs.
#               Default:       https://agents.sohopay.xyz/skills/v1
#               Last-resort:   https://raw.githubusercontent.com/sohopay/skills/main
#
# Idempotent: safe to re-run. Existing skills are refreshed; an already-registered
# MCP server is left in place (with a warning when its URL is not the current one).

set -euo pipefail

# --- Configuration -----------------------------------------------------------

CDN_HOST="https://agents.sohopay.xyz"
CDN_BASE="${CDN_HOST}/skills/v1"
GH_BASE="https://raw.githubusercontent.com/sohopay/skills/main"
DEFAULT_BASE="$CDN_BASE"
MIN_NODE_MAJOR=22
MIN_NODE_MINOR=13
MIN_NPM_MAJOR=10

HARNESS=""
ENV="production"
KEY="${SOHO_TOKEN:-}"
BASE="$DEFAULT_BASE"

# --- Helpers -----------------------------------------------------------------

err()  { printf 'ERROR: %s\n' "$*" >&2; }
info() { printf '==> %s\n' "$*"; }
warn() { printf 'WARN: %s\n' "$*" >&2; }
die()  { err "$*"; exit 1; }

usage() {
  sed -n '2,24p' "$0" | sed 's/^# \{0,1\}//'
  exit "${1:-0}"
}

# --- Parse flags -------------------------------------------------------------

while [[ $# -gt 0 ]]; do
  case "$1" in
    --harness) HARNESS="${2:-}"; shift 2 ;;
    --env)     ENV="${2:-}"; shift 2 ;;
    --key)     KEY="${2:-}"; shift 2 ;;
    --base)    BASE="${2:-}"; shift 2 ;;
    -h|--help) usage 0 ;;
    *) err "unknown argument: $1"; usage 1 ;;
  esac
done

BASE="${BASE%/}"   # strip trailing slash

case "$ENV" in
  production)
    MCP_SERVER_ID="sohopay"
    MCP_URL="https://mcp.sohopay.xyz"
    MCP_ORIGIN="https://mcp.sohopay.xyz"
    MCP_CONNECT_DOC="mcp-connect.md"
    CHATGPT_NAME="SohoPay"
    ;;
  staging)
    MCP_SERVER_ID="sohopay-staging"
    MCP_URL="https://staging.mcp.sohopay.ai/mcp"
    MCP_ORIGIN="https://staging.mcp.sohopay.ai"
    MCP_CONNECT_DOC="mcp-connect-staging.md"
    CHATGPT_NAME="SohoPay Staging"
    ;;
  *)
    die "Unsupported --env: $ENV (expected production|staging)."
    ;;
esac
info "Environment: $ENV (MCP $MCP_URL)"

# --- Step 1: prerequisites ---------------------------------------------------

info "Checking prerequisites"

command -v node >/dev/null 2>&1 || die "Node.js >= ${MIN_NODE_MAJOR}.${MIN_NODE_MINOR}.0 is required."
command -v npm  >/dev/null 2>&1 || die "npm >= ${MIN_NPM_MAJOR} is required."
command -v curl >/dev/null 2>&1 || die "curl is required."

node_ver="$(node -p 'process.versions.node')"
node_major="${node_ver%%.*}"
node_rest="${node_ver#*.}"; node_minor="${node_rest%%.*}"
if (( node_major < MIN_NODE_MAJOR )) || { (( node_major == MIN_NODE_MAJOR )) && (( node_minor < MIN_NODE_MINOR )); }; then
  die "Node.js ${node_ver} is too old; need >= ${MIN_NODE_MAJOR}.${MIN_NODE_MINOR}.0."
fi

npm_ver="$(npm -v)"
if (( ${npm_ver%%.*} < MIN_NPM_MAJOR )); then
  die "npm ${npm_ver} is too old; need >= ${MIN_NPM_MAJOR}."
fi

# --- Step 2: detect harness --------------------------------------------------

if [[ -z "$HARNESS" ]]; then
  info "Detecting agent harness"
  detected=()
  command -v claude >/dev/null 2>&1 && detected+=("claude")
  [[ -d "$HOME/.cursor" ]]          && detected+=("cursor")
  command -v codex  >/dev/null 2>&1 && detected+=("codex")
  { command -v hermes >/dev/null 2>&1 || [[ -d "$HOME/.hermes" ]]; } && detected+=("hermes")

  if [[ ${#detected[@]} -eq 1 ]]; then
    HARNESS="${detected[0]}"
  elif [[ ${#detected[@]} -eq 0 ]]; then
    die "No harness detected. Re-run with --harness claude|cursor|codex|hermes|chatgpt (chatgpt is a GUI app and is never auto-detected)."
  else
    die "Multiple harnesses detected (${detected[*]}). Re-run with --harness to disambiguate."
  fi
fi

case "$HARNESS" in
  claude|cursor|codex|hermes|chatgpt) ;;
  *) die "Unsupported harness: $HARNESS (expected claude|cursor|codex|hermes|chatgpt)." ;;
esac
info "Harness: $HARNESS"

# ChatGPT is a GUI MCP client (Developer Mode connectors) — no CLI, no config file,
# and no local skill-doc store. This installer cannot auto-configure it, so print the
# manual connector steps and stop before the CLI-only install/register machinery.
if [[ "$HARNESS" == "chatgpt" ]]; then
  cat <<EOF
==> ChatGPT is configured in the app, not by this installer.
    Requires a paid plan (Plus/Pro/Business/Enterprise/Edu) with Developer Mode.
      1. Enable Developer Mode:  Settings -> Apps/Connectors -> Advanced settings
      2. Settings -> Connectors -> Create:
           Name:  $CHATGPT_NAME
           URL:   $MCP_URL
           Auth:  OAuth   (approve the browser consent page on first use)
    ChatGPT reads tools from the MCP server, so no local skill docs are installed
    (--base has no effect for this harness). Connector creation is web-only, at
    https://chatgpt.com; the desktop app uses the connector once it exists.
    Details and current UI notes: $MCP_CONNECT_DOC
EOF
  exit 0
fi

# --- Step 3: skills directory ------------------------------------------------
# TODO(confirm): exact per-harness global skills directory for current versions.

case "$HARNESS" in
  claude) SKILLS_DIR="$HOME/.claude/skills/sohopay" ;;
  cursor) SKILLS_DIR="$HOME/.cursor/skills/sohopay" ;;
  codex)  SKILLS_DIR="$HOME/.codex/skills/sohopay" ;;
  hermes) SKILLS_DIR="$HOME/.hermes/skills/sohopay" ;;
esac

info "Skills directory: $SKILLS_DIR"
mkdir -p "$SKILLS_DIR"

# --- Step 4: download skill docs ---------------------------------------------

info "Fetching skill index"
# CDN index lives at host root; GitHub index is repo-relative. --base override
# still tries BASE/.well-known first, then the two canonical locations.
index_json=""
for index_url in \
  "${BASE}/.well-known/agent-skills/index.json" \
  "${CDN_HOST}/.well-known/agent-skills/index.json" \
  "${GH_BASE}/.well-known/agent-skills/index.json"
do
  if index_json="$(curl -fsSL "$index_url")"; then
    info "Skill index: $index_url"
    break
  fi
  index_json=""
done
[[ -n "$index_json" ]] || die "Could not fetch skill index from CDN or GitHub raw"

# Derive the skill filenames from the index (node is guaranteed present).
# Portable read loop — mapfile is bash 4+ and macOS ships bash 3.2.
skill_files=()
while IFS= read -r line; do
  [[ -n "$line" ]] && skill_files+=("$line")
done < <(printf '%s' "$index_json" \
  | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{for(const k of JSON.parse(s).skills)console.log(k.name+".md")})')

[[ ${#skill_files[@]} -gt 0 ]] || die "Skill index contained no skills."

downloaded=()
for f in "${skill_files[@]}"; do
  info "Downloading $f"
  dest="${SKILLS_DIR}/${f}"
  fetched=""
  for file_url in "${BASE}/${f}" "${CDN_BASE}/${f}" "${GH_BASE}/${f}"; do
    if curl -fsSL "$file_url" -o "$dest"; then
      fetched="$file_url"
      break
    fi
  done
  [[ -n "$fetched" ]] || die "Failed to download $f from CDN or GitHub raw"
  downloaded+=("$f")
done

# --- Signer (before MCP registration; ChatGPT exited above) ------------------
# Key generation refuses npx. This script runs without a repo checkout, so the pin
# is a literal here; INV-pin-sync keeps it equal to scripts/signer-pin.mjs.

SIGNER_SPEC="@sohopay/agent-signer@0.4.0"
SIGNER_PIN="${SIGNER_SPEC##*@}"

# Prints implementation_version; exits nonzero when the signer gives no readable version.
signer_version() {
  sohopay-signer capabilities --output json 2>/dev/null \
    | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{let v;try{v=JSON.parse(s).implementation_version}catch{}if(!v)process.exit(1);process.stdout.write(String(v))})'
}

# Exit 0 when the first version is older than the second.
version_older() {
  node -e '
    const parse = (v) => String(v).split(".").map((n) => parseInt(n, 10) || 0);
    const [a, b] = [parse(process.argv[1]), parse(process.argv[2])];
    const len = Math.max(a.length, b.length);
    for (let i = 0; i < len; i++) {
      const d = (a[i] || 0) - (b[i] || 0);
      if (d < 0) process.exit(0);
      if (d > 0) process.exit(1);
    }
    process.exit(1);
  ' "$1" "$2"
}

need_signer=0
if ! command -v sohopay-signer >/dev/null 2>&1; then
  need_signer=1
elif version_older "$(signer_version)" "$SIGNER_PIN"; then
  need_signer=1
fi
if [[ "$need_signer" -eq 1 ]]; then
  info "Installing $SIGNER_SPEC"
  npm i -g "$SIGNER_SPEC" || warn "Could not install $SIGNER_SPEC (permission denied, or a scoped registry returned 401). MCP registration will continue. Install it yourself: npm i -g $SIGNER_SPEC"
fi
if command -v sohopay-signer >/dev/null 2>&1; then
  SIGNER_NOTE="$(signer_version)" || SIGNER_NOTE="unknown"
else
  SIGNER_NOTE="not installed"
fi
if [[ "$SIGNER_NOTE" == "not installed" ]] || [[ "$SIGNER_NOTE" == "unknown" ]] || version_older "$SIGNER_NOTE" "$SIGNER_PIN"; then
  warn "sohopay-signer is missing or older than $SIGNER_PIN (reported: $SIGNER_NOTE). An older binary may be earlier on PATH. Install $SIGNER_SPEC and put that binary first on PATH."
fi
info "Signer: $SIGNER_NOTE"

# --- Step 5: register MCP server ---------------------------------------------
# Default path is OAuth: the harness discovers the server's protected-resource
# metadata and runs the browser consent flow itself — no token is handled here. A
# token is used only when explicitly supplied via --key / $SOHO_TOKEN (headless/CI
# fallback), and even then is never written to a file.

register_note=""
case "$HARNESS" in
  claude)
    if existing="$(claude mcp get "$MCP_SERVER_ID" 2>/dev/null)"; then
      if [[ "$existing" == *"$MCP_URL"* ]]; then
        register_note="already registered (left in place)"
      else
        # Registered under this id with another URL (e.g. a retired host). Left in
        # place, but say so: a stale URL fails at connect time, not here.
        register_note="STALE — $MCP_SERVER_ID is registered with a different URL; run 'claude mcp remove $MCP_SERVER_ID' then 'claude mcp add $MCP_SERVER_ID --transport http $MCP_URL' and log in again"
        warn "$MCP_SERVER_ID is already registered, but not at $MCP_URL. It was left in place; re-register it (see summary)."
      fi
    elif [[ -n "$KEY" ]]; then
      # Headless fallback: explicit token → bearer header.
      claude mcp add "$MCP_SERVER_ID" --transport http "$MCP_URL" \
        --header "Authorization: Bearer ${KEY}"
      register_note="registered with token (headless fallback)"
    else
      # Default: register header-less so OAuth discovery engages.
      claude mcp add "$MCP_SERVER_ID" --transport http "$MCP_URL"
      register_note="registered; run '/mcp' (or 'claude mcp login $MCP_SERVER_ID') to approve in your browser"
    fi
    ;;
  cursor)
    register_note="add { \"url\": \"$MCP_URL\" } under mcpServers.$MCP_SERVER_ID in ~/.cursor/mcp.json (no headers), then approve the OAuth 'Needs Login' prompt — see $MCP_CONNECT_DOC"
    ;;
  codex)
    register_note="add [mcp_servers.$MCP_SERVER_ID] url + auth = \"oauth\" to ~/.codex/config.toml, then run 'codex mcp login $MCP_SERVER_ID' — see $MCP_CONNECT_DOC"
    ;;
  hermes)
    register_note="add $MCP_SERVER_ID under mcp_servers: in ~/.hermes/config.yaml with auth: oauth (or 'hermes mcp add $MCP_SERVER_ID --url $MCP_URL --auth oauth'), then 'hermes mcp login $MCP_SERVER_ID' — see $MCP_CONNECT_DOC"
    ;;
esac

# --- Step 6: read-only verification ------------------------------------------

info "Verifying MCP reachability (read-only)"
verify_note=""
if curl -fsSL --max-time 10 "${MCP_ORIGIN}/health" -o /dev/null 2>/dev/null; then
  verify_note="health OK at ${MCP_ORIGIN}/health"
else
  verify_note="SKIP — ${MCP_ORIGIN}/health not reachable yet (expected before MCP go-live)"
fi

# --- Step 7: summary ---------------------------------------------------------

cat <<SUMMARY

------------------------------------------------------------
SohoPay install summary
------------------------------------------------------------
Harness:        $HARNESS
Environment:    $ENV
Skills base:    $BASE
Skills dir:     $SKILLS_DIR
Skills written: ${downloaded[*]}
MCP server id:  $MCP_SERVER_ID
MCP server:     $MCP_URL
MCP register:   $register_note
Signer:         $SIGNER_NOTE
Verification:   $verify_note

Next: open borrower-onboard.md in the skills dir and complete
onboarding. Repayment is due weekly, on Sunday, settled by the operator.
The MCP token was not written to any file by this script.
------------------------------------------------------------
SUMMARY
