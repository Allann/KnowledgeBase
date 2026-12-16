// Writes the knowledge base as a Claude Code skill: an index of every current rule (title, summary, file path).
// Claude reads the index when it writes or reviews code, then opens the full rules that apply.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const SKILL_NAME = 'dev-rules';

/** Resolve the skill folder from config: "~/..." paths, null/"" = disabled. */
export function skillDirFrom(config) {
  const dir = config.skillDir === undefined ? `~/.claude/skills/${SKILL_NAME}` : config.skillDir;
  if (!dir) return null;
  return path.resolve(dir.replace(/^~(?=$|[\\/])/, os.homedir()));
}

function plainText(md) {
  return String(md || '')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/^:::.*$/gm, ' ')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/[*_>|~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function summaryOf(body, max = 220) {
  const i = body.indexOf('<!--endintro-->');
  const intro = i >= 0 ? body.slice(0, i) : body.trim().split(/\n\s*\n/)[0];
  const text = plainText(intro);
  return text.length > max ? `${text.slice(0, max - 1).replace(/\s+\S*$/, '')}…` : text;
}

export function buildSkill(store, contentDir) {
  const { groups, rules } = store.snapshot();
  const current = rules.filter((r) => !r.archived);
  const file = (uri) => path.join(contentDir, 'rules', uri, 'rule.md').split(path.sep).join('/');
  const listed = new Set();

  const sections = [];
  for (const g of groups) {
    const cats = g.categories.map((c) => {
      const order = new Map(c.index.map((u, i) => [u, i]));
      const inCat = current.filter((r) => r.categories.includes(c.slug))
        .sort((a, b) => (order.get(a.uri) ?? 1e9) - (order.get(b.uri) ?? 1e9) || a.title.localeCompare(b.title));
      if (!inCat.length) return '';
      inCat.forEach((r) => listed.add(r.uri));
      return `### ${c.title}\n\n${inCat.map((r) => `- **${r.title}** — ${summaryOf(r.body)}\n  \`${file(r.uri)}\``).join('\n')}`;
    }).filter(Boolean);
    if (cats.length) sections.push(`## ${g.title}\n\n${cats.join('\n\n')}`);
  }
  const other = current.filter((r) => !listed.has(r.uri));
  if (other.length) sections.push(`## Uncategorized\n\n${other.map((r) => `- **${r.title}** — ${summaryOf(r.body)}\n  \`${file(r.uri)}\``).join('\n')}`);

  const topics = groups.flatMap((g) => g.categories.map((c) => c.title)).join(', ');
  return `---
name: ${SKILL_NAME}
description: The user's own coding rules and conventions, from their Dev Knowledge Base (${current.length} rules covering ${topics}). Use whenever writing, reviewing, refactoring or designing code, especially C#/.NET, ASP.NET Core Minimal APIs, EF Core, SDK/contract projects, tests and Git, and when writing prompts, so the code follows the way the user works.
---

<!-- Generated from ${contentDir.split(path.sep).join('/')} by the Dev Knowledge Base app. Do not edit: changes are overwritten. -->

These are the user's own rules for how code should be written. Each rule is a Markdown file with a short summary, the reasoning, and ❌ bad / ✅ good examples.

## How to use

1. Scan the index below for rules that apply to the code you are about to write or review.
2. Read the full \`rule.md\` of each one that applies before writing that code. The summaries are not enough: the examples show the expected shape.
3. Follow them. Where the current repository's own CLAUDE.md, or its established code, does something different, follow the repository and briefly mention the difference.
4. When reviewing code, point out where it departs from a rule, naming the rule.

${sections.join('\n\n')}
`;
}

/** Write SKILL.md if its content changed. Returns the file path, or null when disabled. */
export function writeSkill(store, contentDir, config) {
  const dir = skillDirFrom(config);
  if (!dir) return null;
  const file = path.join(dir, 'SKILL.md');
  const text = buildSkill(store, contentDir);
  let existing = null;
  try { existing = fs.readFileSync(file, 'utf8'); } catch {}
  if (existing !== text) {
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(file, text);
  }
  return file;
}
