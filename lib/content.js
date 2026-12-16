// Reads and writes the Markdown content folder.
//
// content/
//   categories/<group>/index.md        a top-level group (frontmatter: title, order)
//   categories/<group>/<category>.md   a category inside the group (title, order, index)
//   rules/<uri>/rule.md                a rule (title, uri, categories, authors, related, created, updated, archived)
//   rules/<uri>/*.png ...              images and files used by that rule
//   .trash/                            deleted rules end up here

import fs from 'node:fs/promises';
import path from 'node:path';
import * as yaml from 'js-yaml';

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const isSlug = (s) => typeof s === 'string' && SLUG.test(s);

const RULE_KEYS = ['title', 'uri', 'categories', 'authors', 'related', 'created', 'updated', 'archived'];

function httpError(status, message) { return Object.assign(new Error(message), { status }); }

export function parseFrontmatter(text) {
  const m = /^﻿?---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)([\s\S]*)$/.exec(text);
  if (!m) return { data: {}, body: text };
  let data = {};
  try { data = yaml.load(m[1]) || {}; } catch (err) { data = { _error: `Invalid frontmatter: ${err.message}` }; }
  return { data, body: m[2] };
}

export function stringifyFrontmatter(data, body) {
  const clean = Object.fromEntries(Object.entries(data).filter(([, v]) =>
    v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && v.length === 0)));
  const fm = yaml.dump(clean, { lineWidth: -1, noRefs: true }).trimEnd();
  return `---\n${fm}\n---\n\n${String(body || '').replace(/\r\n/g, '\n').trim()}\n`;
}

const toList = (v) => (Array.isArray(v) ? v : v == null || v === '' ? [] : String(v).split(','))
  .map((x) => String(x).trim()).filter(Boolean);

const toDate = (v) => {
  if (!v) return null;
  const d = v instanceof Date ? v : new Date(v);
  return isNaN(d) ? null : d.toISOString();
};

async function exists(p) { try { await fs.access(p); return true; } catch { return false; } }

async function readDirSafe(dir) {
  try { return await fs.readdir(dir, { withFileTypes: true }); } catch { return []; }
}

export class ContentStore {
  constructor(dir) {
    this.dir = dir;
    this.rulesDir = path.join(dir, 'rules');
    this.catDir = path.join(dir, 'categories');
    this.version = 0;
    this.groups = [];
    this.rules = new Map();
  }

  async load() {
    await fs.mkdir(this.rulesDir, { recursive: true });
    await fs.mkdir(this.catDir, { recursive: true });

    const groups = [];
    for (const g of await readDirSafe(this.catDir)) {
      if (!g.isDirectory() || g.name.startsWith('.')) continue;
      const gdir = path.join(this.catDir, g.name);
      let meta = { data: {}, body: '' };
      try { meta = parseFrontmatter(await fs.readFile(path.join(gdir, 'index.md'), 'utf8')); } catch {}
      const group = {
        slug: g.name, title: meta.data.title || g.name, order: Number(meta.data.order ?? 100),
        description: meta.body.trim(), categories: [],
      };
      for (const f of await readDirSafe(gdir)) {
        if (!f.isFile() || !f.name.endsWith('.md') || f.name === 'index.md') continue;
        const { data, body } = parseFrontmatter(await fs.readFile(path.join(gdir, f.name), 'utf8'));
        group.categories.push({
          slug: f.name.slice(0, -3), group: g.name, title: data.title || f.name.slice(0, -3),
          order: Number(data.order ?? 100), index: toList(data.index), description: body.trim(),
        });
      }
      group.categories.sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
      groups.push(group);
    }
    groups.sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));

    const rules = new Map();
    for (const r of await readDirSafe(this.rulesDir)) {
      if (!r.isDirectory()) continue;
      const file = path.join(this.rulesDir, r.name, 'rule.md');
      let text;
      try { text = await fs.readFile(file, 'utf8'); } catch { continue; }
      const stat = await fs.stat(file);
      const { data, body } = parseFrontmatter(text);
      rules.set(r.name, {
        uri: r.name,
        title: data.title || r.name,
        categories: toList(data.categories),
        authors: toList(data.authors),
        related: toList(data.related),
        created: toDate(data.created) || stat.birthtime.toISOString(),
        updated: toDate(data.updated) || stat.mtime.toISOString(),
        archived: data.archived ? String(data.archived) : '',
        error: data._error || '',
        body: body.replace(/\r\n/g, '\n').replace(/^\s*\n/, ''),
      });
    }

    this.groups = groups;
    this.rules = rules;
    this.version++;
  }

  snapshot() {
    return { groups: this.groups, rules: [...this.rules.values()] };
  }

  ruleFile(uri) {
    return this.rules.has(uri) ? path.join(this.rulesDir, uri, 'rule.md') : null;
  }

  findCategory(slug) {
    for (const g of this.groups) for (const c of g.categories) if (c.slug === slug) return c;
    return null;
  }

  // ---------- rules ----------
  async saveRule(originalUri, input) {
    const uri = String(input.uri || '').trim();
    const title = String(input.title || '').trim();
    if (!isSlug(uri)) throw httpError(400, 'URI must be lower-case letters, numbers and dashes, e.g. "use-meaningful-commit-messages".');
    if (!title) throw httpError(400, 'Title is required.');

    const isNew = !!input.isNew || !this.rules.has(originalUri);
    const targetDir = path.join(this.rulesDir, uri);
    if ((isNew || uri !== originalUri) && await exists(path.join(targetDir, 'rule.md'))) {
      throw httpError(409, `A rule with the URI "${uri}" already exists.`);
    }

    let data = {};
    let created = new Date().toISOString();
    if (!isNew) {
      const oldDir = path.join(this.rulesDir, originalUri);
      data = parseFrontmatter(await fs.readFile(path.join(oldDir, 'rule.md'), 'utf8')).data;
      created = toDate(data.created) || this.rules.get(originalUri).created;
      if (uri !== originalUri) await fs.rename(oldDir, targetDir);
    }
    // Keep any extra frontmatter keys that were added by hand, put the known keys first.
    const extra = Object.fromEntries(Object.entries(data).filter(([k]) => !RULE_KEYS.includes(k) && k !== '_error'));
    const fm = {
      title, uri,
      categories: toList(input.categories),
      authors: toList(input.authors),
      related: toList(input.related).filter((r) => r !== uri),
      created: created.slice(0, 10),
      updated: new Date().toISOString().slice(0, 10),
      archived: String(input.archived || '').trim(),
      ...extra,
    };
    await fs.mkdir(targetDir, { recursive: true });
    await fs.writeFile(path.join(targetDir, 'rule.md'), stringifyFrontmatter(fm, input.body));

    // Keep "related" links pointing at the renamed rule.
    if (!isNew && uri !== originalUri) {
      for (const r of this.rules.values()) {
        if (r.uri !== originalUri && r.related.includes(originalUri)) {
          await this.#patchRuleFrontmatter(r.uri, (d) => { d.related = toList(d.related).map((x) => (x === originalUri ? uri : x)); });
        }
      }
      for (const c of this.groups.flatMap((g) => g.categories)) {
        if (c.index.includes(originalUri)) {
          await this.#patchCategory(c, (d) => { d.index = toList(d.index).map((x) => (x === originalUri ? uri : x)); });
        }
      }
    }
    await this.load();
    return this.rules.get(uri);
  }

  async deleteRule(uri) {
    if (!isSlug(uri) || !this.rules.has(uri)) throw httpError(404, 'Rule not found.');
    const trash = path.join(this.dir, '.trash');
    await fs.mkdir(trash, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    await fs.rename(path.join(this.rulesDir, uri), path.join(trash, `${uri}--${stamp}`));
    await this.load();
  }

  async saveRuleFile(uri, name, buffer) {
    const ext = path.extname(name).toLowerCase();
    const allowed = ['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.pdf', '.mp4', '.txt', '.zip'];
    if (!allowed.includes(ext)) throw httpError(400, `File type ${ext || '(none)'} is not allowed.`);
    const base = path.basename(name, path.extname(name)).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'file';
    const dir = path.join(this.rulesDir, uri);
    await fs.mkdir(dir, { recursive: true });
    let candidate = `${base}${ext}`;
    for (let i = 2; await exists(path.join(dir, candidate)); i++) candidate = `${base}-${i}${ext}`;
    await fs.writeFile(path.join(dir, candidate), buffer);
    return candidate;
  }

  async #patchRuleFrontmatter(uri, mutate) {
    const file = path.join(this.rulesDir, uri, 'rule.md');
    const { data, body } = parseFrontmatter(await fs.readFile(file, 'utf8'));
    mutate(data);
    await fs.writeFile(file, stringifyFrontmatter(data, body));
  }

  async #patchCategory(cat, mutate) {
    const file = path.join(this.catDir, cat.group, `${cat.slug}.md`);
    const { data, body } = parseFrontmatter(await fs.readFile(file, 'utf8'));
    mutate(data);
    await fs.writeFile(file, stringifyFrontmatter(data, body));
  }

  // ---------- categories ----------
  async saveCategory(originalSlug, input) {
    const slug = String(input.slug || '').trim();
    const group = String(input.group || '').trim();
    const title = String(input.title || '').trim();
    if (!isSlug(slug)) throw httpError(400, 'Category slug must be lower-case letters, numbers and dashes.');
    if (!title) throw httpError(400, 'Title is required.');
    if (!this.groups.some((g) => g.slug === group)) throw httpError(400, 'Pick a group for the category.');

    const existing = this.findCategory(originalSlug);
    if ((!existing || slug !== originalSlug) && this.findCategory(slug)) throw httpError(409, `A category "${slug}" already exists.`);

    let data = {};
    if (existing) {
      const oldFile = path.join(this.catDir, existing.group, `${existing.slug}.md`);
      data = parseFrontmatter(await fs.readFile(oldFile, 'utf8')).data;
      await fs.unlink(oldFile);
    }
    data.title = title;
    data.order = Number(input.order ?? data.order ?? 100);
    await fs.writeFile(path.join(this.catDir, group, `${slug}.md`), stringifyFrontmatter(data, input.description));

    if (existing && slug !== originalSlug) {
      for (const r of this.rules.values()) {
        if (r.categories.includes(originalSlug)) {
          await this.#patchRuleFrontmatter(r.uri, (d) => { d.categories = toList(d.categories).map((x) => (x === originalSlug ? slug : x)); });
        }
      }
    }
    await this.load();
    return this.findCategory(slug);
  }

  async deleteCategory(slug) {
    const cat = this.findCategory(slug);
    if (!cat) throw httpError(404, 'Category not found.');
    const used = [...this.rules.values()].filter((r) => r.categories.includes(slug)).length;
    if (used) throw httpError(409, `${used} rule(s) still use this category. Move them first.`);
    await fs.unlink(path.join(this.catDir, cat.group, `${slug}.md`));
    await this.load();
  }

  // ---------- groups ----------
  async saveGroup(originalSlug, input) {
    const slug = String(input.slug || '').trim();
    const title = String(input.title || '').trim();
    if (!isSlug(slug)) throw httpError(400, 'Group slug must be lower-case letters, numbers and dashes.');
    if (!title) throw httpError(400, 'Title is required.');
    const existing = this.groups.find((g) => g.slug === originalSlug);
    if ((!existing || slug !== originalSlug) && this.groups.some((g) => g.slug === slug)) throw httpError(409, `A group "${slug}" already exists.`);

    const dir = path.join(this.catDir, slug);
    if (existing && slug !== originalSlug) await fs.rename(path.join(this.catDir, originalSlug), dir);
    await fs.mkdir(dir, { recursive: true });
    let data = {};
    try { data = parseFrontmatter(await fs.readFile(path.join(dir, 'index.md'), 'utf8')).data; } catch {}
    data.title = title;
    data.order = Number(input.order ?? data.order ?? 100);
    await fs.writeFile(path.join(dir, 'index.md'), stringifyFrontmatter(data, input.description));
    await this.load();
    return this.groups.find((g) => g.slug === slug);
  }

  async deleteGroup(slug) {
    const group = this.groups.find((g) => g.slug === slug);
    if (!group) throw httpError(404, 'Group not found.');
    if (group.categories.length) throw httpError(409, 'Delete or move the categories in this group first.');
    await fs.rm(path.join(this.catDir, slug), { recursive: true });
    await this.load();
  }
}
