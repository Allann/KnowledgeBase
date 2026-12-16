// Regenerates the Claude Code skill (~/.claude/skills/dev-rules/SKILL.md) from the knowledge base.
//   npm run skill
// The app does this automatically while it runs; use this after editing files with the app closed.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ContentStore } from '../lib/content.js';
import { writeSkill } from '../lib/skill.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const config = JSON.parse(fs.readFileSync(path.join(ROOT, 'config.json'), 'utf8'));
const CONTENT_DIR = path.resolve(ROOT, config.contentDir || 'content');

const store = new ContentStore(CONTENT_DIR);
await store.load();
const file = writeSkill(store, CONTENT_DIR, config);
console.log(file ? `Wrote ${file} (${store.snapshot().rules.filter((r) => !r.archived).length} rules)` : 'Skill export is disabled (config.json "skillDir" is empty).');
