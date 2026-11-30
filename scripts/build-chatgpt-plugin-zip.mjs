#!/usr/bin/env node
/**
 * Builds and validates an upload-ready OpenAI Agent Plugins submission ZIP.
 *
 * Targets:
 *   - default / --target=production -> plugins/chatgpt-sohopay         -> dist/sohopay-chatgpt-plugin.zip
 *   - --target=sandbox              -> plugins/chatgpt-sohopay-sandbox -> dist/sohopay-chatgpt-sandbox-plugin.zip
 *
 * Includes ONLY public submission files (`plugin.json`, `mcp.json`, referenced
 * `assets/*`, and `skills/*`). Strictly excludes `README.md`,
 * `sandbox-testing.json`, secrets, and reviewer credentials.
 */
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

const targetArg = process.argv.find((a) => a.startsWith('--target='))?.split('=')[1] ?? 'production';
if (targetArg !== 'production' && targetArg !== 'sandbox') {
  console.error(`ERROR: Unsupported --target=${targetArg}. Expected "production" or "sandbox".`);
  process.exit(1);
}

const PKG_DIR = join(
  ROOT,
  targetArg === 'sandbox' ? 'plugins/chatgpt-sohopay-sandbox' : 'plugins/chatgpt-sohopay',
);
const DIST_DIR = join(ROOT, 'dist');
const OUT_ZIP = join(
  DIST_DIR,
  targetArg === 'sandbox' ? 'sohopay-chatgpt-sandbox-plugin.zip' : 'sohopay-chatgpt-plugin.zip',
);
const EXPECTED_URL =
  targetArg === 'sandbox' ? 'https://sandbox.mcp.sohopay.xyz/mcp' : 'https://mcp.sohopay.xyz/mcp';

function fail(msg) {
  console.error(`ERROR: ${msg}`);
  process.exit(1);
}

function assertFile(relPath) {
  const full = join(PKG_DIR, relPath);
  if (!existsSync(full)) fail(`Missing required plugin file: ${relPath}`);
  return full;
}

const pluginRaw = readFileSync(assertFile('plugin.json'), 'utf8');
const mcpRaw = readFileSync(assertFile('mcp.json'), 'utf8');

if (/plugin_asdk_app_6ae704ae61e0819191b56bbbf4e3b243/.test(pluginRaw + mcpRaw)) {
  fail('Plugin package must NEVER contain a Versine plugin ID.');
}
if (/sk_instinct_ro_|clientSecret|test_credentials|reviewer_instructions/i.test(pluginRaw + mcpRaw)) {
  fail('Plugin package must NEVER embed secrets, clientSecret, test_credentials, or reviewer_instructions.');
}

const plugin = JSON.parse(pluginRaw);
const mcp = JSON.parse(mcpRaw);

if (plugin.$schema !== 'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json') {
  fail('plugin.json $schema must be https://agent-plugins.org/schemas/1.0.0/plugin.schema.json');
}
if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(plugin.name ?? '') || plugin.name.length > 64) {
  fail('plugin.json name must be lowercase alphanumeric/hyphen <= 64 chars.');
}

const openai = plugin.extensions?.['com.openai'];
if (!openai?.interface) fail('plugin.json must define extensions["com.openai"].interface.');

const iface = openai.interface;
if (!iface.displayName || iface.displayName.length > 30) {
  fail('interface.displayName is required and must be <= 30 chars.');
}
if (!iface.shortDescription || iface.shortDescription.length > 30) {
  fail('interface.shortDescription is required and must be <= 30 chars.');
}
if (!iface.longDescription || iface.longDescription.length > 4000) {
  fail('interface.longDescription is required and must be <= 4000 chars.');
}
for (const urlField of ['websiteURL', 'supportURL', 'privacyPolicyURL', 'termsOfServiceURL']) {
  const value = iface[urlField];
  if (typeof value !== 'string' || !value.startsWith('https://')) {
    fail(`interface.${urlField} must be an HTTPS URL.`);
  }
}
if (!Array.isArray(iface.defaultPrompt) || iface.defaultPrompt.length === 0 || iface.defaultPrompt.length > 3) {
  fail('interface.defaultPrompt must have 1 to 3 entries.');
}
for (const prompt of iface.defaultPrompt) {
  if (typeof prompt !== 'string' || prompt.length === 0 || prompt.length > 128 || prompt.includes('@')) {
    fail(`Invalid defaultPrompt entry (<=128 chars, no @mentions): ${prompt}`);
  }
}

const positive = openai.review?.test_cases?.positive;
const negative = openai.review?.test_cases?.negative;
if (!Array.isArray(positive) || positive.length !== 5) {
  fail('OpenAI MCP review requires exactly 5 positive test cases.');
}
if (!Array.isArray(negative) || negative.length !== 3) {
  fail('OpenAI MCP review requires exactly 3 negative test cases.');
}
for (const tc of positive) {
  if (!tc.description || !tc.prompt || !tc.tools_triggered || !tc.expected_behavior) {
    fail('Each positive test case requires description, prompt, tools_triggered, and expected_behavior.');
  }
}
for (const tc of negative) {
  if (!tc.description || !tc.prompt) {
    fail('Each negative test case requires description and prompt.');
  }
}
const demoUrl = openai.review?.demo_recording_url;
if (demoUrl !== undefined && demoUrl !== null) {
  if (typeof demoUrl !== 'string' || !demoUrl.startsWith('https://') || /example\.com/i.test(demoUrl)) {
    fail('review.demo_recording_url must be a real HTTPS URL (not example.com) when present.');
  }
}

if (mcp.$schema !== 'https://agent-plugins.org/schemas/1.0.0/mcp.schema.json') {
  fail('mcp.json $schema must be https://agent-plugins.org/schemas/1.0.0/mcp.schema.json');
}
const servers = Object.entries(mcp.mcpServers ?? {});
if (servers.length !== 1) {
  fail('mcp.json must declare exactly one remote MCP server for plugin submission.');
}
const [, serverDef] = servers[0];
if (serverDef?.type !== 'streamable-http' || serverDef?.url !== EXPECTED_URL) {
  fail(`mcp.json server for target=${targetArg} must use type "streamable-http" and url "${EXPECTED_URL}".`);
}
if (serverDef.headers && Object.keys(serverDef.headers).length > 0) {
  fail('Public OpenAI submission rejects nonempty server headers in mcp.json.');
}

const filesToPack = ['plugin.json', 'mcp.json'];
for (const rel of [iface.logo, iface.composerIcon, openai.onboardingSkill]) {
  if (typeof rel !== 'string' || !rel.startsWith('./')) {
    fail(`Referenced asset/skill path must start with "./": ${rel}`);
  }
  const normalized = rel.slice(2);
  const abs = assertFile(normalized);
  const size = statSync(abs).size;
  if (size === 0 || size > 5 * 1024 * 1024) {
    fail(`File ${normalized} has invalid size (${size} bytes).`);
  }
  if (!filesToPack.includes(normalized)) filesToPack.push(normalized);
}

mkdirSync(DIST_DIR, { recursive: true });
rmSync(OUT_ZIP, { force: true });

execFileSync('zip', ['-X', '-q', OUT_ZIP, ...filesToPack], { cwd: PKG_DIR, stdio: 'inherit' });

const zipBytes = readFileSync(OUT_ZIP);
const sha256 = createHash('sha256').update(zipBytes).digest('hex');
let gitCommit = 'unknown';
try {
  gitCommit = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim();
} catch {
  // ignore outside git checkout
}

console.log(`Built ${OUT_ZIP}`);
console.log(`  target:  ${targetArg}`);
console.log(`  version: ${plugin.version}`);
console.log(`  size:    ${zipBytes.length} bytes`);
console.log(`  sha256:  ${sha256}`);
console.log(`  source:  ${gitCommit}`);
console.log(`  files (${filesToPack.length}):`);
for (const f of filesToPack) {
  console.log(`    - ${f}`);
}
