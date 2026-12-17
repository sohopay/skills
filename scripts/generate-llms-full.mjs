#!/usr/bin/env node
/** Concatenate hosted skill bodies into llms-full.txt for bulk agent context fetch. */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './lib/skills.mjs';

/**
 * Skills can share a reference file name, so their anchors collide once concatenated.
 * Prefix this document's ids and same-doc links; `<file>.md#…` links still target the
 * hosted files, which keep the unprefixed ids.
 */
function namespaceAnchors(body, name) {
  const ids = new Set([...body.matchAll(/<a id="(hosted-reference-[\w-]+)">/g)].map((m) => m[1]));
  return body
    .replace(/<a id="(hosted-reference-[\w-]+)">/g, `<a id="${name}--$1">`)
    .replace(/(?<!\.md)#(hosted-reference-[\w-]+)/g, (_, id) => {
      if (!ids.has(id)) throw new Error(`${name}.md links to #${id}, which it does not define`);
      return `#${name}--${id}`;
    });
}

const index = JSON.parse(
  readFileSync(join(ROOT, '.well-known/agent-skills/index.json'), 'utf8'),
);

const parts = [`# ${index.name}\n`, `${index.description}\n`];

for (const skill of index.skills) {
  const file = join(ROOT, `${skill.name}.md`);
  const body = readFileSync(file, 'utf8');
  parts.push(`\n\n---\n\n# ${skill.title}\n\n`, namespaceAnchors(body, skill.name));
}

writeFileSync(join(ROOT, 'llms-full.txt'), parts.join(''), 'utf8');
console.log(`Wrote llms-full.txt (${parts.join('').length} bytes)`);
