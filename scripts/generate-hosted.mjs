/**
 * Emit root hosted *.md + .well-known/agent-skills/index.json from registry skill dirs.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import {
  HOSTED_BASE,
  HOSTED_HEADER,
  loadHostedSkills,
  ROOT,
} from './lib/skills.mjs';

function skillMap(skills) {
  const byDir = new Map();
  for (const s of skills) {
    byDir.set(s.dirName, {
      hosted: s.data.metadata?.hosted_name,
      slugs: new Set(s.references.map((r) => r.name.replace(/\.md$/, ''))),
    });
  }
  return byDir;
}

function lookupSkill(byDir, name) {
  const target = byDir.get(name);
  if (!target?.hosted) {
    throw new Error(`Unknown {SKILL:${name}} — add metadata.hosted_name or drop the token`);
  }
  return target;
}

/** Fail the build rather than publish a link to an anchor that does not exist. */
function hostedAnchor(byDir, name, slug) {
  if (!lookupSkill(byDir, name).slugs.has(slug)) {
    throw new Error(
      `${name} has no references/${slug}.md — fix the name, or put {SKILL:<owner>} directly before the path`,
    );
  }
  return `#hosted-reference-${slug}`;
}

const CROSS_SKILL_PATH = /`\{SKILL:([a-z0-9-]+)\}`\s+`references\/([^`]+?)\.md`/g;
const MARKDOWN_LINK = /\[[^\]]*\]\(([^)]*)\)/g;

/**
 * A `{SKILL:x}` token that shares a line with a path it does not directly precede is ambiguous:
 * two skills can have a reference with the same name, so the path could resolve to the wrong one.
 */
function assertUnambiguous(body, dirName) {
  const rest = body.replace(CROSS_SKILL_PATH, '').replace(MARKDOWN_LINK, '');
  const line = rest.split('\n').find((l) => l.includes('{SKILL:') && /references\/[\w-]+\.md/.test(l));
  if (line) {
    throw new Error(`${dirName}: put {SKILL:<owner>} directly before the path: ${line.trim()}`);
  }
}

/** Catch any path form the rewrites missed. Link text may name a file; link targets may not. */
function assertNoPathsLeft(out, dirName) {
  const rest = out.replace(MARKDOWN_LINK, '($1)').replace(/https?:\/\/[^\s)]+/g, '');
  const left = rest.match(/[^\s()`]*references\/[^\s()`]*\.md[^\s()`]*/);
  if (left) throw new Error(`${dirName}: unpublished path left in hosted output: ${left[0]}`);
}

/**
 * Hosted docs have no `references/` directory, so every path must become an anchor.
 * Order matters: cross-skill pairs, then lone skill tokens, then same-skill paths.
 */
function rewriteBody(body, byDir, dirName) {
  assertUnambiguous(body, dirName);
  const out = body
    .replace(
      CROSS_SKILL_PATH,
      (_, name, slug) =>
        `\`{SKILLS_BASE}/${lookupSkill(byDir, name).hosted}.md${hostedAnchor(byDir, name, slug)}\``,
    )
    .replace(
      /\{SKILL:([a-z0-9-]+)\}/g,
      (_, name) => `{SKILLS_BASE}/${lookupSkill(byDir, name).hosted}.md`,
    )
    .replace(
      /\]\((?:\.\/)?references\/([\w-]+)\.md\)/g,
      (_, slug) => `](${hostedAnchor(byDir, dirName, slug)})`,
    )
    // Bare mentions, e.g. inside code blocks. Link text (`[references/x.md]`) is left alone.
    .replace(/(?<![[\w./-])references\/([\w-]+)\.md(?!#)/g, (_, slug) =>
      hostedAnchor(byDir, dirName, slug),
    );
  assertNoPathsLeft(out, dirName);
  return out;
}

function hostedMarkdown(skill, byDir) {
  const title = skill.data.metadata?.title || skill.data.name;
  const parts = [
    HOSTED_HEADER,
    `\n# Skill: ${title}\n`,
    '\n**Substitute SKILLS_BASE into every fetch URL below** — replace `{SKILLS_BASE}` with the value on the line above before running any `curl`.\n',
    rewriteBody(skill.body, byDir, skill.dirName),
  ];
  if (skill.references.length) {
    parts.push('\n---\n\n## Hosted references (load only when the skill says to)\n');
    parts.push(
      '\nNative Agent Skills read these from `references/` on demand. This hosted export inlines them so `curl -fsSL` bootstrap still works.\n',
    );
    for (const ref of skill.references) {
      const slug = ref.name.replace(/\.md$/, '');
      parts.push(`\n<a id="hosted-reference-${slug}"></a>\n\n`);
      parts.push(`### Hosted reference: ${ref.name}\n\n`);
      parts.push(rewriteBody(ref.content, byDir, skill.dirName));
      parts.push('\n');
    }
  }
  return parts.join('');
}

function buildIndex(skills) {
  return {
    version: '1.0',
    name: 'SohoPay Agent Skills',
    description:
      'Skill index for AI agents integrating with the SohoPay MCP gateway, merchant-as-settler x402, and credit settlement.',
    dev_base: 'https://raw.githubusercontent.com/sohopay/skills/main',
    skills: skills.map((s) => {
      const hosted = s.data.metadata?.hosted_name;
      if (!hosted) throw new Error(`${s.dirName} missing metadata.hosted_name`);
      return {
        name: hosted,
        title: s.data.metadata?.title || s.data.name,
        description: s.data.description,
        url: `${HOSTED_BASE}/skills/v1/${hosted}.md`,
      };
    }),
    fullContext: `${HOSTED_BASE}/skills/v1/llms-full.txt`,
    mcpServer: 'https://mcp.sohopay.xyz',
    mcpServerStaging: 'https://staging.mcp.sohopay.ai/mcp',
    openApi: 'https://api.sohopay.xyz/api/docs',
  };
}

const skills = loadHostedSkills();
const byDir = skillMap(skills);

for (const skill of skills) {
  const hosted = skill.data.metadata?.hosted_name;
  if (!hosted) throw new Error(`${skill.dirName} missing metadata.hosted_name`);
  const dest = join(ROOT, `${hosted}.md`);
  writeFileSync(dest, hostedMarkdown(skill, byDir), 'utf8');
  console.log(`Wrote ${hosted}.md`);
}

const index = buildIndex(skills);
const indexPath = join(ROOT, '.well-known/agent-skills/index.json');
mkdirSync(dirname(indexPath), { recursive: true });
writeFileSync(indexPath, `${JSON.stringify(index, null, 2)}\n`, 'utf8');
console.log('Wrote .well-known/agent-skills/index.json');
