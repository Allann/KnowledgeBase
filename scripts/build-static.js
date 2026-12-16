// Builds a read-only static copy of the knowledge base in ./dist, e.g. for GitHub Pages.
//   npm run build            then serve ./dist with any static file server
// Editing on the static site links to GitHub. The repository is taken from GITHUB_REPOSITORY / GITHUB_REF_NAME
// (set by GitHub Actions) or from the local "origin" remote.

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { ContentStore } from '../lib/content.js';
import { VENDOR } from '../lib/vendor.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const config = JSON.parse(fs.readFileSync(path.join(ROOT, 'config.json'), 'utf8'));
const CONTENT_DIR = path.resolve(ROOT, config.contentDir || 'content');
const OUT = path.join(ROOT, 'dist');

function git(...args) {
  try { return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return ''; }
}

function githubInfo() {
  let repo = process.env.GITHUB_REPOSITORY || '';
  let branch = process.env.GITHUB_REF_NAME || '';
  if (!repo) {
    const m = /github\.com[:/]([^/]+\/[^/]+?)(?:\.git)?$/.exec(git('remote', 'get-url', 'origin'));
    repo = m ? m[1] : '';
  }
  if (!branch) branch = git('rev-parse', '--abbrev-ref', 'HEAD') || 'main';
  const contentPath = path.relative(ROOT, CONTENT_DIR).split(path.sep).join('/');
  return repo ? { repo, branch, contentPath } : null;
}

function copyDir(src, dest, filter = () => true) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const from = path.join(src, entry.name), to = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(from, to, filter);
    else if (filter(from)) fs.copyFileSync(from, to);
  }
}

fs.rmSync(OUT, { recursive: true, force: true });
copyDir(path.join(ROOT, 'public'), OUT);
for (const [served, file] of Object.entries(VENDOR)) {
  fs.mkdirSync(path.dirname(path.join(OUT, served)), { recursive: true });
  fs.copyFileSync(path.join(ROOT, file), path.join(OUT, served));
}

// Images and other files that rules use (everything in a rule's folder except rule.md).
const rulesDir = path.join(CONTENT_DIR, 'rules');
copyDir(rulesDir, path.join(OUT, 'files', 'rules'), (f) => path.basename(f) !== 'rule.md');

const store = new ContentStore(CONTENT_DIR);
await store.load();
const github = githubInfo();
const data = { config: { title: config.title || 'Dev Knowledge Base', github }, version: 1, ...store.snapshot() };
fs.writeFileSync(path.join(OUT, 'data.json'), JSON.stringify(data));
fs.writeFileSync(path.join(OUT, '.nojekyll'), ''); // serve files as-is on GitHub Pages
fs.copyFileSync(path.join(OUT, 'index.html'), path.join(OUT, '404.html'));

console.log(`Built ${data.rules.length} rules into ${path.relative(ROOT, OUT)}/` + (github ? ` (edit links: github.com/${github.repo}, ${github.branch})` : ' (no GitHub remote: no edit links)'));
