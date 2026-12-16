import { renderMarkdown, introOf, plainText, slugify, setKnownRules, newRuleHref } from './markdown.js';

// ---------- small helpers ----------
const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const enc = encodeURIComponent;
const isSlug = (s) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s);
const plural = (n, word, many = `${word}s`) => `${n} ${n === 1 ? word : many}`;
const ruleSlug = (title) => slugify(title).replace(/^do-you-(know-)?/, '');
const titleFromUri = (uri) => (uri ? uri.charAt(0).toUpperCase() + uri.slice(1).replace(/-/g, ' ') : '');

function timeAgo(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const days = Math.floor((Date.now() - d) / 86400000);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 30) return `${days} days ago`;
  if (days < 365) return `${Math.floor(days / 30)} month${days < 60 ? '' : 's'} ago`;
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}
const fmtDate = (iso) => (iso ? new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '');

async function api(path, opts = {}) {
  const headers = { 'X-KB': '1', ...(opts.headers || {}) };
  let body = opts.body;
  if (opts.json !== undefined) { headers['Content-Type'] = 'application/json'; body = JSON.stringify(opts.json); }
  const res = await fetch(path, { method: opts.method || 'GET', headers, body });
  const isJson = (res.headers.get('content-type') || '').includes('json');
  const data = isJson ? await res.json() : await res.text();
  if (!res.ok) throw new Error((isJson && data.error) || data || res.statusText);
  return data;
}

function toast(msg, kind = 'ok') {
  const el = $('#toast');
  el.textContent = msg;
  el.className = `toast show ${kind}`;
  clearTimeout(toast.t);
  toast.t = setTimeout(() => { el.className = 'toast'; }, 3200);
}

// ---------- state ----------
const UNCATEGORIZED = '_uncategorized';
const state = { static: false, config: {}, version: 0, groups: [], rules: new Map(), cats: new Map(), byCat: new Map(), dirty: false, onSave: null };

async function fetchData() {
  if (!state.static) {
    try {
      const res = await fetch('api/data', { headers: { 'X-KB': '1' } });
      if (res.ok && (res.headers.get('content-type') || '').includes('json')) return await res.json();
    } catch { /* no local server */ }
  }
  // Static export (e.g. GitHub Pages): read-only, editing happens on GitHub.
  const res = await fetch('data.json', { cache: 'no-cache' });
  if (!res.ok) throw new Error('Could not load the knowledge base data.');
  state.static = true;
  document.body.classList.add('static');
  return res.json();
}

async function loadData() {
  const d = await fetchData();
  state.config = d.config;
  state.version = d.version;
  state.groups = d.groups;
  state.rules = new Map(d.rules.map((r) => [r.uri, r]));
  state.cats = new Map();
  for (const g of d.groups) for (const c of g.categories) state.cats.set(c.slug, { ...c, groupTitle: g.title });
  state.byCat = new Map([...state.cats.keys()].map((k) => [k, []]));
  state.byCat.set(UNCATEGORIZED, []);
  for (const r of state.rules.values()) {
    r._plain = plainText(r.body);
    r._lower = `${r.title} ${r._plain} ${r.authors.join(' ')}`.toLowerCase();
    const valid = r.categories.filter((c) => state.cats.has(c));
    (valid.length ? valid : [UNCATEGORIZED]).forEach((c) => state.byCat.get(c).push(r));
  }
  for (const [slug, list] of state.byCat) {
    const order = new Map((state.cats.get(slug)?.index || []).map((u, i) => [u, i]));
    list.sort((a, b) => (order.get(a.uri) ?? 1e9) - (order.get(b.uri) ?? 1e9) || a.title.localeCompare(b.title));
  }
  setKnownRules(new Set(state.rules.keys()));
  $('#brand-title').textContent = state.config.title;
}

// ---------- GitHub links (static site) ----------
function githubUrl(action, filePath = '', query = '') {
  const g = state.config.github;
  if (!g) return '';
  const p = [g.contentPath, filePath].filter(Boolean).join('/');
  return `https://github.com/${g.repo}/${action}/${g.branch}/${p}${query ? `?${query}` : ''}`;
}
const editOnGitHub = (uri) => githubUrl('edit', `rules/${uri}/rule.md`);

/** GitHub "new file" link with the rule's frontmatter filled in. */
function newOnGitHub(uri, from) {
  const fm = ['---', `title: ${JSON.stringify(titleFromUri(uri) || 'Do you ...?')}`, `uri: ${uri || 'your-rule-uri'}`];
  const cats = from ? from.categories : [];
  if (cats.length) fm.push('categories:', ...cats.map((c) => `  - ${c}`));
  if (from) fm.push('related:', `  - ${from.uri}`);
  fm.push('---', '', NEW_RULE_TEMPLATE);
  const query = new URLSearchParams({ filename: `${uri || 'your-rule-uri'}/rule.md`, value: fm.join('\n') });
  return githubUrl('new', 'rules', query.toString());
}

function viewOnGitHub(view, route, arg, params) {
  const local = '<p class="muted">Or run the knowledge base locally (double-click the app icon) to edit in the app.</p>';
  let title, text, href, label;
  if (route === 'edit') {
    const r = state.rules.get(arg);
    title = r ? `Edit “${r.title}”` : 'Edit rule';
    text = 'This copy of the knowledge base is read-only. Edit the rule’s Markdown file on GitHub; the site updates a minute or so after the change is committed.';
    href = editOnGitHub(arg); label = 'Edit on GitHub';
  } else if (route === 'manage') {
    title = 'Groups & categories';
    text = 'Groups and categories are Markdown files in the content/categories folder.';
    href = githubUrl('tree', 'categories'); label = 'Open on GitHub';
  } else {
    const uri = slugify(params.get('uri') || '');
    title = uri ? `Create “${titleFromUri(uri)}”` : 'New rule';
    text = uri ? 'This rule doesn’t exist yet. Create it on GitHub: the file name and frontmatter are filled in for you.'
      : 'Create a new rule on GitHub. Rename “your-rule-uri” in the file name and in the frontmatter.';
    href = newOnGitHub(uri, state.rules.get(params.get('from') || '')); label = 'Create on GitHub';
  }
  view.innerHTML = `<div class="page empty-state"><h1>${esc(title)}</h1><p>${esc(text)}</p>
    ${href ? `<a class="btn primary" href="${esc(href)}" target="_blank" rel="noopener">${label}</a> ` : '<p class="muted">No GitHub repository is configured for this site.</p>'}
    <a class="btn" href="#/">Go home</a>${local}</div>`;
}

const activeRules = () => [...state.rules.values()].filter((r) => !r.archived);

// ---------- search ----------
function searchRules(query) {
  const q = query.trim().toLowerCase();
  const terms = q.split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  const results = [];
  for (const r of state.rules.values()) {
    const title = r.title.toLowerCase();
    let score = 0;
    let matched = true;
    for (const term of terms) {
      const inTitle = title.includes(term);
      let count = 0;
      for (let i = r._lower.indexOf(term); i >= 0 && count < 5; i = r._lower.indexOf(term, i + term.length)) count++;
      if (!inTitle && !count && !r.uri.includes(term)) { matched = false; break; }
      score += (inTitle ? 10 : 0) + count + (new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).test(title) ? 5 : 0);
    }
    if (!matched) continue;
    if (title.includes(q)) score += 15;
    if (r.archived) score *= 0.4;
    results.push({ rule: r, score });
  }
  return results.sort((a, b) => b.score - a.score);
}

function highlight(text, query) {
  const terms = query.trim().split(/\s+/).filter(Boolean).map((t) => esc(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const html = esc(text);
  return terms.length ? html.replace(new RegExp(`(${terms.join('|')})`, 'gi'), '<mark>$1</mark>') : html;
}

function snippet(rule, query, len = 160) {
  const lower = rule._plain.toLowerCase();
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  let at = Math.min(...terms.map((t) => { const i = lower.indexOf(t); return i < 0 ? Infinity : i; }));
  if (!isFinite(at)) at = 0;
  const start = Math.max(0, at - 50);
  const text = (start > 0 ? '…' : '') + rule._plain.slice(start, start + len) + (start + len < rule._plain.length ? '…' : '');
  return highlight(text, query);
}

function attachSearch(input) {
  const pop = document.createElement('div');
  pop.className = 'search-pop';
  pop.hidden = true;
  input.parentElement.appendChild(pop);
  let results = [];
  let sel = -1;

  const draw = () => {
    const q = input.value.trim();
    if (!q) { pop.hidden = true; return; }
    pop.hidden = false;
    pop.innerHTML = results.length
      ? results.map(({ rule }, i) => `<a href="#/r/${enc(rule.uri)}" class="${i === sel ? 'active' : ''}">
          <span class="sp-title">${highlight(rule.title, q)}${rule.archived ? ' <span class="badge badge-archived">Archived</span>' : ''}</span>
          <span class="sp-snippet">${snippet(rule, q, 110)}</span></a>`).join('')
        + `<a class="sp-all" href="#/search?q=${enc(q)}">See all results for “${esc(q)}” ↵</a>`
      : `<div class="sp-empty">No rules match “${esc(q)}”.</div>`;
  };
  const go = (hash) => { location.hash = hash; input.value = ''; input.blur(); pop.hidden = true; };

  input.addEventListener('input', () => { results = searchRules(input.value).slice(0, 7); sel = -1; draw(); });
  input.addEventListener('focus', draw);
  input.addEventListener('blur', () => setTimeout(() => { pop.hidden = true; }, 150));
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { sel = Math.min(sel + 1, results.length - 1); draw(); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { sel = Math.max(sel - 1, -1); draw(); e.preventDefault(); }
    else if (e.key === 'Enter') {
      const q = input.value.trim();
      if (sel >= 0 && results[sel]) go(`#/r/${enc(results[sel].rule.uri)}`);
      else if (q) go(`#/search?q=${enc(q)}`);
    } else if (e.key === 'Escape') { input.value = ''; input.blur(); pop.hidden = true; }
  });
  pop.addEventListener('mousedown', (e) => e.preventDefault()); // keep focus so the click lands
  pop.addEventListener('click', (e) => { const a = e.target.closest('a'); if (a) { e.preventDefault(); go(a.getAttribute('href')); } });
}

// ---------- shared bits of markup ----------
const crumbs = (items) => `<nav class="crumbs"><a href="#/">Home</a>${items.map((i) => ` <span>›</span> ${i.href ? `<a href="${i.href}">${esc(i.label)}</a>` : `<span class="here">${esc(i.label)}</span>`}`).join('')}</nav>`;

function ruleList(rules, mode, { numbered = true, showDate = false } = {}) {
  if (!rules.length) return '<p class="muted empty">No rules here yet.</p>';
  return `<ol class="rule-list ${numbered ? '' : 'plain'}">${rules.map((r, i) => `
    <li class="rule-item">
      ${numbered ? `<span class="num">${i + 1}</span>` : ''}
      <div class="rule-item-body">
        <a class="rule-link" href="#/r/${enc(r.uri)}">${esc(r.title)}</a>
        ${r.archived ? '<span class="badge badge-archived">Archived</span>' : ''}
        ${showDate ? `<span class="muted small"> · updated ${timeAgo(r.updated)}</span>` : ''}
        ${mode === 'blurb' ? `<div class="md blurb">${renderMarkdown(introOf(r.body), r.uri)}</div>` : ''}
        ${mode === 'all' ? `<div class="md full">${renderMarkdown(r.body, r.uri)}</div>` : ''}
      </div>
    </li>`).join('')}</ol>`;
}

// Plain-text blocks always wrap. Code blocks wrap only when "Wrap" is switched on (remembered for all code blocks).
const TEXT_LANGS = new Set(['', 'text', 'txt', 'plain', 'plaintext', 'markdown', 'md', 'console', 'output', 'log', 'shell-session']);
const wrapCode = () => localStorage.getItem('kb-wrap-code') === 'on';

function applyCodeWrap(root = document) {
  for (const pre of $$('.md pre[data-kind="code"]', root)) {
    pre.classList.toggle('wrap', wrapCode());
    const btn = $('.wrap-btn', pre);
    if (btn) { btn.classList.toggle('on', wrapCode()); btn.title = wrapCode() ? 'Stop wrapping long lines in code blocks' : 'Wrap long lines in code blocks'; }
  }
}

function enhance(el) {
  for (const code of $$('pre code', el)) {
    const pre = code.parentElement;
    if (pre.querySelector('.code-tools')) continue;
    const lang = (/(?:^|\s)language-(\S+)/.exec(code.className)?.[1] || '').toLowerCase();
    const isText = TEXT_LANGS.has(lang);
    pre.dataset.kind = isText ? 'text' : 'code';
    if (isText) pre.classList.add('wrap');
    else if (window.hljs && !code.dataset.highlighted) window.hljs.highlightElement(code);

    const tools = document.createElement('div');
    tools.className = 'code-tools';
    if (!isText) {
      const wrap = document.createElement('button');
      wrap.className = 'wrap-btn';
      wrap.textContent = 'Wrap';
      wrap.onclick = () => { localStorage.setItem('kb-wrap-code', wrapCode() ? 'off' : 'on'); applyCodeWrap(); };
      tools.appendChild(wrap);
    }
    const copy = document.createElement('button');
    copy.textContent = 'Copy';
    copy.onclick = async () => { await navigator.clipboard.writeText(code.innerText); copy.textContent = 'Copied'; setTimeout(() => { copy.textContent = 'Copy'; }, 1200); };
    tools.appendChild(copy);
    pre.appendChild(tools);
  }
  applyCodeWrap(el);
}

// ---------- views ----------
function viewHome(view) {
  const active = activeRules();
  const latest = [...active].sort((a, b) => b.updated.localeCompare(a.updated)).slice(0, 8);
  const countIn = (slug) => (state.byCat.get(slug) || []).filter((r) => !r.archived).length;
  const uncategorized = countIn(UNCATEGORIZED);
  const archivedCount = state.rules.size - active.length;

  const groupsHtml = state.groups.length ? state.groups.map((g) => `
    <section class="group">
      <h2>${esc(g.title)}</h2>
      ${g.description ? `<div class="md group-desc">${renderMarkdown(g.description)}</div>` : ''}
      <div class="cat-grid">
        ${g.categories.map((c) => `
          <a class="cat-card" href="#/c/${enc(c.slug)}">
            <span class="cat-title">${esc(c.title)}</span>
            <span class="cat-desc">${esc(plainText(c.description.split(/\n\s*\n/)[0]).slice(0, 110))}</span>
            <span class="cat-count">${plural(countIn(c.slug), 'rule')}</span>
          </a>`).join('') || '<p class="muted">No categories in this group yet.</p>'}
      </div>
    </section>`).join('')
    : `<div class="empty-state"><h2>Let's get started</h2><p>Create a group and a category, then add your first rule.</p><a class="btn primary" href="#/manage">Set up categories</a></div>`;

  view.innerHTML = `
    <section class="hero">
      <h1>${esc(state.config.title)}</h1>
      <p>${plural(active.length, 'rule')} across ${plural(state.cats.size, 'category', 'categories')}</p>
      <div class="hero-search search-wrap"><input id="hero-search" type="search" placeholder="Search rules, code, authors…" autocomplete="off"></div>
    </section>
    <div class="layout">
      <div class="main-col">
        ${groupsHtml}
        ${uncategorized ? `<section class="group"><h2>Uncategorized</h2><div class="cat-grid"><a class="cat-card" href="#/c/${UNCATEGORIZED}"><span class="cat-title">Uncategorized</span><span class="cat-desc">Rules without a category</span><span class="cat-count">${plural(uncategorized, 'rule')}</span></a></div></section>` : ''}
      </div>
      <aside class="side-col">
        <div class="panel">
          <h3>Latest rules</h3>
          ${latest.length ? `<ul class="latest">${latest.map((r) => `<li><a href="#/r/${enc(r.uri)}">${esc(r.title)}</a><span class="muted small">${timeAgo(r.updated)}</span></li>`).join('')}</ul><a class="more" href="#/latest">All by date →</a>` : '<p class="muted">Nothing yet.</p>'}
        </div>
        <div class="panel">
          <h3>Quick links</h3>
          <ul class="links">
            <li class="edit-only"><a href="#/new">+ Write a new rule</a></li>
            <li class="edit-only"><a href="#/manage">Manage groups &amp; categories</a></li>
            <li><a href="#/archived">Archived rules (${archivedCount})</a></li>
            <li class="edit-only"><a href="#" id="open-content">Open content folder</a></li>
          </ul>
        </div>
      </aside>
    </div>`;
  attachSearch($('#hero-search'));
  $('#open-content').onclick = (e) => { e.preventDefault(); api('api/open-content', { method: 'POST' }).catch((err) => toast(err.message, 'error')); };
  setTimeout(() => $('#hero-search')?.focus(), 0);
}

function viewCategory(view, slug) {
  const cat = slug === UNCATEGORIZED
    ? { slug, title: 'Uncategorized', description: 'Rules that are not in any existing category.', groupTitle: '' }
    : state.cats.get(slug);
  if (!cat) return viewNotFound(view, `There is no category called “${slug}”.`);
  const all = state.byCat.get(slug) || [];
  const active = all.filter((r) => !r.archived);
  const archived = all.filter((r) => r.archived);
  const mode = localStorage.getItem('kb-list-mode') || 'blurb';

  view.innerHTML = `
    <div class="page">
      ${crumbs([...(cat.groupTitle ? [{ label: cat.groupTitle }] : []), { label: cat.title }])}
      <header class="page-head">
        <div>
          <h1>${esc(cat.title)}</h1>
          ${cat.description ? `<div class="md lead">${renderMarkdown(cat.description)}</div>` : ''}
          <p class="muted">${plural(active.length, 'rule')}</p>
        </div>
        <div class="actions">
          ${slug !== UNCATEGORIZED && !state.static ? `<a class="btn primary" href="#/new?category=${enc(slug)}">+ New rule</a><button class="btn" id="edit-cat">Edit category</button>` : ''}
        </div>
      </header>
      <div class="segmented" role="group" aria-label="Show">
        ${[['titles', 'Titles'], ['blurb', 'Summaries'], ['all', 'Everything']].map(([m, l]) => `<button data-mode="${m}" class="${m === mode ? 'on' : ''}">${l}</button>`).join('')}
      </div>
      ${ruleList(active, mode)}
      ${archived.length ? `<details class="archived"><summary>Archived rules (${archived.length})</summary>${ruleList(archived, 'titles')}</details>` : ''}
    </div>`;
  for (const b of $$('.segmented button', view)) b.onclick = () => { localStorage.setItem('kb-list-mode', b.dataset.mode); render({ keepScroll: true }); };
  const edit = $('#edit-cat', view);
  if (edit) edit.onclick = () => editCategoryDialog(state.cats.get(slug));
}

function viewRule(view, uri) {
  const r = state.rules.get(uri);
  if (!r) return viewNotFound(view, `There is no rule with the URI “${uri}” yet.`, slugify(uri || ''));
  const cats = r.categories.map((c) => state.cats.get(c)).filter(Boolean);
  const cat = cats[0];
  const siblings = cat ? state.byCat.get(cat.slug).filter((x) => !x.archived) : [];
  const pos = siblings.findIndex((x) => x.uri === uri);
  const prev = pos > 0 ? siblings[pos - 1] : null;
  const next = pos >= 0 && pos < siblings.length - 1 ? siblings[pos + 1] : null;
  const related = r.related.map((u) => state.rules.get(u)).filter(Boolean);
  const authors = r.authors.map((a) => `<a href="#/author/${enc(a)}">${esc(a)}</a>`).join(', ');

  view.innerHTML = `
    <div class="layout rule-layout">
      <div class="main-col">
        ${crumbs(cat ? [{ label: cat.groupTitle }, { label: cat.title, href: `#/c/${enc(cat.slug)}` }] : [{ label: 'Uncategorized', href: `#/c/${UNCATEGORIZED}` }])}
        <header class="rule-head">
          <h1>${esc(r.title)}</h1>
          <div class="rule-meta">
            <span>Updated ${timeAgo(r.updated)}</span>
            ${authors ? `<span>· by ${authors}</span>` : ''}
            <span class="spacer"></span>
            ${state.static
              ? (editOnGitHub(r.uri) ? `<a class="btn small primary" href="${esc(editOnGitHub(r.uri))}" target="_blank" rel="noopener">Edit on GitHub</a>` : '')
              : `<button class="btn small" id="open-editor" title="Open rule.md in VS Code">Open file</button>
            <a class="btn small primary" href="#/edit/${enc(r.uri)}">Edit</a>`}
          </div>
        </header>
        ${r.archived ? `<div class="callout callout-warning"><div class="callout-title">⚠️ This rule has been archived</div><p>${esc(r.archived)}</p></div>` : ''}
        ${r.error ? `<div class="callout callout-warning"><div class="callout-title">⚠️ Problem reading this file</div><p>${esc(r.error)}</p></div>` : ''}
        <article class="md rule-content" id="rule-content">${renderMarkdown(r.body, r.uri)}</article>
        ${related.length ? `<section class="related"><h2>Related rules</h2><ul>${related.map((x) => `<li><a href="#/r/${enc(x.uri)}">${esc(x.title)}</a></li>`).join('')}</ul></section>` : ''}
        <footer class="rule-foot">
          <div class="chips">${cats.map((c) => `<a class="chip" href="#/c/${enc(c.slug)}">${esc(c.title)}</a>`).join('')}</div>
          <p class="muted small">Created ${fmtDate(r.created)} · Last updated ${fmtDate(r.updated)} · <code>${esc(r.uri)}</code></p>
          <nav class="prevnext">
            ${prev ? `<a href="#/r/${enc(prev.uri)}"><span class="muted small">← Previous</span>${esc(prev.title)}</a>` : '<span></span>'}
            ${next ? `<a class="next" href="#/r/${enc(next.uri)}"><span class="muted small">Next →</span>${esc(next.title)}</a>` : '<span></span>'}
          </nav>
        </footer>
      </div>
      <aside class="side-col sticky">
        <div class="panel toc-panel" id="toc" hidden><h3>On this page</h3><ul></ul></div>
        ${cat ? `<div class="panel"><h3><a href="#/c/${enc(cat.slug)}">${esc(cat.title)}</a></h3><ol class="siblings">${siblings.map((x) => `<li class="${x.uri === uri ? 'current' : ''}"><a href="#/r/${enc(x.uri)}">${esc(x.title)}</a></li>`).join('')}</ol></div>` : ''}
      </aside>
    </div>`;

  const headings = $$('#rule-content h2, #rule-content h3', view);
  if (headings.length > 1) {
    const toc = $('#toc', view);
    toc.hidden = false;
    $('ul', toc).innerHTML = headings.map((h) => `<li class="lvl-${h.tagName.toLowerCase()}"><a href="#" data-target="${h.id}">${esc(h.textContent)}</a></li>`).join('');
    toc.onclick = (e) => { const a = e.target.closest('a[data-target]'); if (a) { e.preventDefault(); document.getElementById(a.dataset.target)?.scrollIntoView({ behavior: 'smooth' }); } };
  }
  const openBtn = $('#open-editor', view);
  if (openBtn) openBtn.onclick = () => api(`api/rules/${enc(uri)}/open`, { method: 'POST' }).catch((err) => toast(err.message, 'error'));
}

function viewSearch(view, q) {
  const results = searchRules(q || '');
  view.innerHTML = `
    <div class="page">
      ${crumbs([{ label: 'Search' }])}
      <h1>Search</h1>
      <div class="search-wrap big"><input id="search-page" type="search" value="${esc(q)}" placeholder="Search rules…" autocomplete="off"></div>
      <p class="muted">${q ? `${plural(results.length, 'result')} for “${esc(q)}”` : 'Type to search.'}</p>
      <ol class="results">${results.map(({ rule }) => `
        <li><a class="rule-link" href="#/r/${enc(rule.uri)}">${highlight(rule.title, q)}</a>
          ${rule.archived ? '<span class="badge badge-archived">Archived</span>' : ''}
          <div class="muted small">${rule.categories.map((c) => esc(state.cats.get(c)?.title || c)).join(' · ')}</div>
          <p class="snippet">${snippet(rule, q)}</p></li>`).join('')}</ol>
    </div>`;
  const input = $('#search-page', view);
  let t;
  input.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => history.replaceState(null, '', `#/search?q=${enc(input.value)}`) || render({ keepScroll: true, focus: '#search-page' }), 200); });
}

function viewListing(view, title, rules, note = '') {
  view.innerHTML = `<div class="page">${crumbs([{ label: title }])}<h1>${esc(title)}</h1>${note ? `<p class="muted">${note}</p>` : ''}${ruleList(rules, 'titles', { numbered: false, showDate: true })}</div>`;
}

function viewManage(view) {
  view.innerHTML = `
    <div class="page">
      ${crumbs([{ label: 'Groups & categories' }])}
      <header class="page-head">
        <div><h1>Groups &amp; categories</h1><p class="muted">Groups are the headings on the home page. Each rule can belong to one or more categories.</p></div>
        <div class="actions"><button class="btn primary" id="new-group">+ New group</button></div>
      </header>
      ${state.groups.map((g) => `
        <section class="manage-group">
          <div class="manage-row head">
            <strong>${esc(g.title)}</strong> <code class="muted">${esc(g.slug)}</code>
            <span class="spacer"></span>
            <button class="btn small" data-new-cat="${esc(g.slug)}">+ Category</button>
            <button class="btn small" data-edit-group="${esc(g.slug)}">Edit</button>
          </div>
          ${g.categories.map((c) => `
            <div class="manage-row">
              <a href="#/c/${enc(c.slug)}">${esc(c.title)}</a> <code class="muted">${esc(c.slug)}</code>
              <span class="muted small">${plural((state.byCat.get(c.slug) || []).length, 'rule')}</span>
              <span class="spacer"></span>
              <button class="btn small" data-edit-cat="${esc(c.slug)}">Edit</button>
            </div>`).join('') || '<div class="manage-row muted">No categories yet.</div>'}
        </section>`).join('') || '<p class="muted">No groups yet. Create one to get started.</p>'}
    </div>`;
  $('#new-group', view).onclick = () => editGroupDialog(null);
  for (const b of $$('[data-edit-group]', view)) b.onclick = () => editGroupDialog(state.groups.find((g) => g.slug === b.dataset.editGroup));
  for (const b of $$('[data-new-cat]', view)) b.onclick = () => editCategoryDialog(null, b.dataset.newCat);
  for (const b of $$('[data-edit-cat]', view)) b.onclick = () => editCategoryDialog(state.cats.get(b.dataset.editCat));
}

function viewNotFound(view, msg = 'That page does not exist.', createUri = '') {
  const create = createUri ? `<a class="btn primary" href="${esc(newRuleHref(createUri))}">Create this rule</a> ` : '';
  view.innerHTML = `<div class="page empty-state"><h1>Not found</h1><p>${esc(msg)}</p>${create}<a class="btn" href="#/">Go home</a></div>`;
}

// ---------- dialogs ----------
function formDialog({ title, fields, submitLabel = 'Save', onSubmit, onDelete }) {
  const dlg = document.createElement('dialog');
  dlg.className = 'dialog';
  dlg.innerHTML = `<form method="dialog">
      <h2>${esc(title)}</h2>
      ${fields.map((f) => `<label class="field"><span>${esc(f.label)}</span>${
        f.type === 'textarea' ? `<textarea name="${f.name}" rows="4"></textarea>`
        : f.type === 'select' ? `<select name="${f.name}">${f.options.map((o) => `<option value="${esc(o.value)}">${esc(o.label)}</option>`).join('')}</select>`
        : `<input name="${f.name}" type="${f.type || 'text'}">`}${f.hint ? `<small class="muted">${esc(f.hint)}</small>` : ''}</label>`).join('')}
      <p class="form-error" hidden></p>
      <div class="dialog-actions">
        ${onDelete ? '<button type="button" class="btn danger" data-act="delete">Delete</button>' : ''}
        <span class="spacer"></span>
        <button type="button" class="btn" data-act="cancel">Cancel</button>
        <button type="submit" class="btn primary">${esc(submitLabel)}</button>
      </div>
    </form>`;
  document.body.appendChild(dlg);
  const form = $('form', dlg);
  for (const f of fields) form.elements[f.name].value = f.value ?? '';
  const err = $('.form-error', dlg);
  const fail = (e) => { err.hidden = false; err.textContent = e.message; };
  const close = () => { dlg.close(); dlg.remove(); };
  $('[data-act=cancel]', dlg).onclick = close;
  dlg.addEventListener('cancel', () => setTimeout(() => dlg.remove(), 0));
  if (onDelete) $('[data-act=delete]', dlg).onclick = async () => { try { if (await onDelete()) close(); } catch (e) { fail(e); } };
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const values = Object.fromEntries(fields.map((f) => [f.name, form.elements[f.name].value.trim()]));
    try { await onSubmit(values); close(); } catch (ex) { fail(ex); }
  });
  // Fill the slug from the title until the slug is edited by hand.
  const titleEl = form.elements.title, slugEl = form.elements.slug;
  if (titleEl && slugEl && !slugEl.value) {
    let touched = false;
    slugEl.addEventListener('input', () => { touched = true; });
    titleEl.addEventListener('input', () => { if (!touched) slugEl.value = slugify(titleEl.value); });
  }
  dlg.showModal();
  form.elements[fields[0].name].focus();
}

function editGroupDialog(group) {
  formDialog({
    title: group ? 'Edit group' : 'New group',
    fields: [
      { name: 'title', label: 'Title', value: group?.title },
      { name: 'slug', label: 'Slug (folder name)', value: group?.slug },
      { name: 'order', label: 'Order on home page', type: 'number', value: group?.order ?? 100, hint: 'Lower numbers come first.' },
      { name: 'description', label: 'Description (Markdown)', type: 'textarea', value: group?.description },
    ],
    onSubmit: async (v) => {
      await api(`api/groups/${enc(group?.slug || v.slug || '_')}`, { method: 'PUT', json: v });
      await loadData(); render({ keepScroll: true }); toast('Group saved');
    },
    onDelete: group && (async () => {
      if (!confirm(`Delete the group “${group.title}”?`)) return false;
      await api(`api/groups/${enc(group.slug)}`, { method: 'DELETE' });
      await loadData(); render({ keepScroll: true }); toast('Group deleted'); return true;
    }),
  });
}

function editCategoryDialog(cat, groupSlug) {
  if (!state.groups.length) { toast('Create a group first.', 'error'); return; }
  formDialog({
    title: cat ? 'Edit category' : 'New category',
    fields: [
      { name: 'title', label: 'Title', value: cat?.title },
      { name: 'slug', label: 'Slug', value: cat?.slug },
      { name: 'group', label: 'Group', type: 'select', value: cat?.group || groupSlug || state.groups[0].slug, options: state.groups.map((g) => ({ value: g.slug, label: g.title })) },
      { name: 'order', label: 'Order within group', type: 'number', value: cat?.order ?? 100, hint: 'Lower numbers come first.' },
      { name: 'description', label: 'Description (Markdown)', type: 'textarea', value: cat?.description },
    ],
    onSubmit: async (v) => {
      const saved = await api(`api/categories/${enc(cat?.slug || v.slug || '_')}`, { method: 'PUT', json: v });
      await loadData();
      if (cat && location.hash === `#/c/${enc(cat.slug)}` && saved.slug !== cat.slug) location.hash = `#/c/${enc(saved.slug)}`;
      else render({ keepScroll: true });
      toast('Category saved');
    },
    onDelete: cat && (async () => {
      if (!confirm(`Delete the category “${cat.title}”?`)) return false;
      await api(`api/categories/${enc(cat.slug)}`, { method: 'DELETE' });
      await loadData();
      if (location.hash.startsWith('#/c/')) location.hash = '#/'; else render({ keepScroll: true });
      toast('Category deleted'); return true;
    }),
  });
}

// ---------- editor ----------
const NEW_RULE_TEMPLATE = `A one or two sentence summary of the rule. This is what people see in the category list.

<!--endintro-->

## Why it matters

Explain the problem this rule solves.

::: bad
\`\`\`csharp
// what not to do
\`\`\`
:::

::: good
\`\`\`csharp
// the better way
\`\`\`
:::
`;

const TOOLBAR = [
  ['B', 'Bold', { wrap: ['**', '**'], placeholder: 'bold text' }],
  ['I', 'Italic', { wrap: ['_', '_'], placeholder: 'italic text' }],
  ['H2', 'Heading', { line: '## ', placeholder: 'Heading' }],
  ['•', 'Bulleted list', { line: '- ', placeholder: 'item' }],
  ['`', 'Inline code', { wrap: ['`', '`'], placeholder: 'code' }],
  ['{ }', 'Code block', { block: '```csharp\n', end: '\n```', placeholder: '// code' }],
  ['Link', 'Link', { wrap: ['[', '](https://)'], placeholder: 'link text' }],
  '|',
  ['✅ Good', 'Good example', { block: '::: good\n', end: '\n:::', placeholder: 'Example' }],
  ['❌ Bad', 'Bad example', { block: '::: bad\n', end: '\n:::', placeholder: 'Example' }],
  ['ℹ️', 'Info box', { block: '::: info\n', end: '\n:::', placeholder: 'Something worth knowing' }],
  ['⚠️', 'Warning box', { block: '::: warning\n', end: '\n:::', placeholder: 'Be careful' }],
  ['Intro ⏎', 'End of summary marker', { insert: '\n<!--endintro-->\n\n' }],
  '|',
  ['🖼 Image', 'Insert image', { image: true }],
];

function applyFormat(ta, fmt) {
  const { selectionStart: s, selectionEnd: e, value } = ta;
  const selected = value.slice(s, e);
  let before = value.slice(0, s), after = value.slice(e), text, cursorStart, cursorEnd;
  if (fmt.wrap) {
    text = fmt.wrap[0] + (selected || fmt.placeholder) + fmt.wrap[1];
    cursorStart = s + fmt.wrap[0].length; cursorEnd = cursorStart + (selected || fmt.placeholder).length;
  } else if (fmt.line) {
    const lineStart = before.lastIndexOf('\n') + 1;
    const lines = (value.slice(lineStart, s) + (selected || fmt.placeholder)).split('\n').map((l) => fmt.line + l).join('\n');
    before = value.slice(0, lineStart); text = lines;
    cursorStart = lineStart; cursorEnd = lineStart + lines.length;
  } else if (fmt.block) {
    const pad = before && !before.endsWith('\n\n') ? (before.endsWith('\n') ? '\n' : '\n\n') : '';
    text = pad + fmt.block + (selected || fmt.placeholder) + fmt.end + '\n';
    cursorStart = s + pad.length + fmt.block.length; cursorEnd = cursorStart + (selected || fmt.placeholder).length;
  } else {
    text = fmt.insert; cursorStart = cursorEnd = s + text.length;
  }
  ta.focus();
  ta.value = before + text + after;
  ta.setSelectionRange(cursorStart, cursorEnd);
  ta.dispatchEvent(new Event('input'));
}

function insertAtCursor(ta, text) {
  const { selectionStart: s, selectionEnd: e, value } = ta;
  ta.value = value.slice(0, s) + text + value.slice(e);
  ta.setSelectionRange(s + text.length, s + text.length);
  ta.dispatchEvent(new Event('input'));
}

function viewEditor(view, uri, params) {
  const existing = uri ? state.rules.get(uri) : null;
  if (uri && !existing) return viewNotFound(view, `There is no rule with the URI “${uri}”.`);
  // A link to a rule that doesn't exist yet arrives as #/new?uri=...&from=<linking rule>.
  const linkedUri = slugify(params.get('uri') || '');
  if (linkedUri && state.rules.has(linkedUri)) { location.replace(`#/r/${enc(linkedUri)}`); return; }
  const from = state.rules.get(params.get('from') || '');
  const draft = existing || {
    title: params.get('title') || titleFromUri(linkedUri),
    uri: linkedUri,
    categories: params.get('category') ? [params.get('category')] : from ? from.categories.filter((c) => state.cats.has(c)) : [],
    authors: localStorage.getItem('kb-author')
      ? localStorage.getItem('kb-author').split(',').map((s) => s.trim()).filter(Boolean)
      : from?.authors || [],
    related: from ? [from.uri] : [], archived: '', body: NEW_RULE_TEMPLATE,
  };
  const related = [...draft.related];

  view.innerHTML = `
    <div class="editor">
      ${crumbs(existing ? [{ label: existing.title, href: `#/r/${enc(existing.uri)}` }, { label: 'Edit' }] : [{ label: 'New rule' }])}
      <div class="editor-head">
        <input id="ed-title" class="ed-title" placeholder="Rule title, e.g. Do you use meaningful commit messages?" autocomplete="off">
        <div class="actions">
          ${existing ? '<button class="btn danger-ghost" id="ed-delete">Delete</button>' : ''}
          <a class="btn" href="${existing ? `#/r/${enc(existing.uri)}` : '#/'}">Cancel</a>
          <button class="btn primary" id="ed-save">Save <kbd>Ctrl S</kbd></button>
        </div>
      </div>
      <div class="ed-meta">
        <label class="field"><span>URI</span><input id="ed-uri" autocomplete="off" placeholder="use-meaningful-commit-messages"><small class="muted">The rule's folder name and address.</small></label>
        <label class="field"><span>Authors</span><input id="ed-authors" autocomplete="off" placeholder="Comma separated names"></label>
        <label class="field"><span>Archived reason</span><input id="ed-archived" autocomplete="off" placeholder="Leave empty unless the rule is retired"></label>
        <div class="field ed-cats"><span>Categories</span>
          <div class="cat-pick">${state.groups.map((g) => `<div class="cat-pick-group"><em>${esc(g.title)}</em>${g.categories.map((c) => `<label class="check"><input type="checkbox" value="${esc(c.slug)}" ${draft.categories.includes(c.slug) ? 'checked' : ''}> ${esc(c.title)}</label>`).join('')}</div>`).join('') || '<span class="muted">No categories yet. <a href="#/manage">Create one</a>.</span>'}</div>
        </div>
        <div class="field ed-related"><span>Related rules</span>
          <div class="chips" id="ed-related-chips"></div>
          <div class="search-wrap"><input id="ed-related-input" placeholder="Type to find a rule to link…" autocomplete="off"><div class="search-pop" id="ed-related-pop" hidden></div></div>
        </div>
      </div>
      <div class="ed-toolbar">${TOOLBAR.map((t, i) => (t === '|' ? '<span class="sep"></span>' : `<button type="button" data-tool="${i}" title="${esc(t[1])}">${esc(t[0])}</button>`)).join('')}
        <span class="spacer"></span>
        <div class="segmented small" id="ed-layout">${[['split', 'Split'], ['write', 'Write'], ['preview', 'Preview']].map(([m, l]) => `<button data-layout="${m}">${l}</button>`).join('')}</div>
      </div>
      <div class="ed-panes" id="ed-panes">
        <textarea id="ed-body" spellcheck="true"></textarea>
        <div class="ed-preview md rule-content" id="ed-preview"></div>
      </div>
      <p class="muted small">Paste or drop images into the editor to add them to this rule. Link to another rule with <code>[text](/rule-uri)</code>. Text before <code>&lt;!--endintro--&gt;</code> is the summary.</p>
      <input type="file" id="ed-file" accept="image/*,.pdf" multiple hidden>
    </div>`;

  const title = $('#ed-title', view), uriEl = $('#ed-uri', view), authors = $('#ed-authors', view);
  const archived = $('#ed-archived', view), body = $('#ed-body', view), preview = $('#ed-preview', view);
  title.value = draft.title; uriEl.value = draft.uri; authors.value = draft.authors.join(', ');
  archived.value = draft.archived; body.value = draft.body;
  let uriTouched = !!existing || !!linkedUri; // keep the URI other rules already link to

  const markDirty = () => { state.dirty = true; };
  const editorEl = $('.editor', view);
  editorEl.addEventListener('input', (e) => { if (e.target !== $('#ed-related-input', view)) markDirty(); });
  editorEl.addEventListener('change', (e) => { if (e.target !== $('#ed-related-input', view)) markDirty(); });
  title.addEventListener('input', () => { if (!uriTouched) uriEl.value = ruleSlug(title.value); });
  uriEl.addEventListener('input', () => { uriTouched = true; });
  uriEl.addEventListener('blur', () => { uriEl.value = slugify(uriEl.value); });

  let pt;
  const updatePreview = () => {
    preview.innerHTML = renderMarkdown(body.value, uriEl.value);
    enhance(preview);
  };
  body.addEventListener('input', () => { clearTimeout(pt); pt = setTimeout(updatePreview, 150); });
  uriEl.addEventListener('change', updatePreview);
  updatePreview();

  // Layout (split / write / preview)
  const setLayout = (m) => {
    $('#ed-panes', view).dataset.layout = m;
    for (const b of $$('#ed-layout button', view)) b.classList.toggle('on', b.dataset.layout === m);
    localStorage.setItem('kb-editor-layout', m);
  };
  for (const b of $$('#ed-layout button', view)) b.onclick = () => setLayout(b.dataset.layout);
  setLayout(localStorage.getItem('kb-editor-layout') || 'split');

  // Related-rules picker
  const chips = $('#ed-related-chips', view), relInput = $('#ed-related-input', view), relPop = $('#ed-related-pop', view);
  const drawChips = () => {
    chips.innerHTML = related.map((u) => `<span class="chip">${esc(state.rules.get(u)?.title || u)}<button type="button" data-remove="${esc(u)}" title="Remove">×</button></span>`).join('');
  };
  chips.onclick = (e) => { const b = e.target.closest('[data-remove]'); if (b) { related.splice(related.indexOf(b.dataset.remove), 1); drawChips(); markDirty(); } };
  relInput.addEventListener('input', () => {
    const found = searchRules(relInput.value).map((x) => x.rule).filter((r) => r.uri !== uriEl.value && !related.includes(r.uri)).slice(0, 6);
    relPop.hidden = !relInput.value.trim();
    relPop.innerHTML = found.map((r) => `<a href="#" data-add="${esc(r.uri)}"><span class="sp-title">${esc(r.title)}</span></a>`).join('') || '<div class="sp-empty">No match</div>';
  });
  relInput.addEventListener('blur', () => setTimeout(() => { relPop.hidden = true; }, 150));
  relPop.addEventListener('mousedown', (e) => e.preventDefault());
  relPop.onclick = (e) => {
    const a = e.target.closest('[data-add]');
    if (!a) return;
    e.preventDefault();
    related.push(a.dataset.add); drawChips(); markDirty();
    relInput.value = ''; relPop.hidden = true;
  };
  drawChips();

  // Images: paste, drop or pick
  const upload = async (files) => {
    const target = slugify(uriEl.value);
    if (!isSlug(target)) { toast('Give the rule a title or URI before adding images.', 'error'); return; }
    for (const file of files) {
      try {
        const ext = (file.type.split('/')[1] || 'png').replace('jpeg', 'jpg').replace('svg+xml', 'svg');
        const name = file.name && file.name !== 'image.png' ? file.name : `screenshot-${Date.now()}.${ext}`;
        const res = await api(`api/rules/${enc(target)}/files?name=${enc(name)}`, { method: 'POST', body: file, headers: { 'Content-Type': 'application/octet-stream' } });
        const isImage = file.type.startsWith('image/');
        insertAtCursor(body, isImage ? `![Figure: Describe the screenshot](${res.name})\n` : `[${res.name}](${res.name})`);
        updatePreview();
      } catch (err) { toast(err.message, 'error'); }
    }
  };
  body.addEventListener('paste', (e) => {
    const files = [...(e.clipboardData?.files || [])];
    if (files.length) { e.preventDefault(); upload(files); }
  });
  body.addEventListener('dragover', (e) => { e.preventDefault(); body.classList.add('drop'); });
  body.addEventListener('dragleave', () => body.classList.remove('drop'));
  body.addEventListener('drop', (e) => {
    body.classList.remove('drop');
    const files = [...(e.dataTransfer?.files || [])];
    if (files.length) { e.preventDefault(); upload(files); }
  });
  const filePick = $('#ed-file', view);
  filePick.onchange = () => { upload([...filePick.files]); filePick.value = ''; };

  for (const b of $$('[data-tool]', view)) {
    b.onclick = () => {
      const fmt = TOOLBAR[b.dataset.tool][2];
      if (fmt.image) filePick.click(); else applyFormat(body, fmt);
    };
  }
  body.addEventListener('keydown', (e) => {
    if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); insertAtCursor(body, '  '); }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') { e.preventDefault(); applyFormat(body, TOOLBAR[0][2]); }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'i') { e.preventDefault(); applyFormat(body, TOOLBAR[1][2]); }
  });

  const save = async () => {
    const payload = {
      isNew: !existing,
      title: title.value.trim(),
      uri: slugify(uriEl.value),
      authors: authors.value,
      archived: archived.value,
      categories: $$('.cat-pick input:checked', view).map((c) => c.value),
      related,
      body: body.value,
    };
    if (!payload.title) { toast('Give the rule a title.', 'error'); title.focus(); return; }
    if (!payload.categories.length && !confirm('This rule has no category, so it will show under "Uncategorized". Save anyway?')) return;
    try {
      $('#ed-save', view).disabled = true;
      const saved = await api(`api/rules/${enc(existing ? existing.uri : payload.uri)}`, { method: 'PUT', json: payload });
      if (!localStorage.getItem('kb-author') && payload.authors.trim()) localStorage.setItem('kb-author', payload.authors.split(',')[0].trim());
      state.dirty = false;
      await loadData();
      location.hash = `#/r/${enc(saved.uri)}`;
      toast('Saved');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      const btn = $('#ed-save', view);
      if (btn) btn.disabled = false;
    }
  };
  $('#ed-save', view).onclick = save;
  state.onSave = save;

  const del = $('#ed-delete', view);
  if (del) del.onclick = async () => {
    if (!confirm(`Delete “${existing.title}”?\n\nThe folder is moved to content/.trash, so you can get it back. Consider archiving instead.`)) return;
    try {
      await api(`api/rules/${enc(existing.uri)}`, { method: 'DELETE' });
      state.dirty = false;
      await loadData();
      location.hash = '#/';
      toast('Rule moved to content/.trash');
    } catch (err) { toast(err.message, 'error'); }
  };

  if (existing) body.focus();
  else { title.focus(); if (linkedUri) title.select(); } // the title is only a guess from the URI
}

// ---------- router ----------
function parseHash() {
  const h = location.hash.slice(1) || '/';
  const [p, qs] = h.split('?');
  return { parts: p.split('/').filter(Boolean).map(decodeURIComponent), params: new URLSearchParams(qs || '') };
}

function render({ keepScroll = false, focus } = {}) {
  const view = $('#view');
  const { parts, params } = parseHash();
  const [route, arg] = parts;
  const scroll = window.scrollY;
  state.onSave = null;
  document.body.dataset.route = route || 'home';

  switch (route) {
    case undefined: viewHome(view); break;
    case 'c': viewCategory(view, arg); break;
    case 'r': viewRule(view, arg); break;
    case 'new': state.static ? viewOnGitHub(view, route, arg, params) : viewEditor(view, null, params); break;
    case 'edit': state.static ? viewOnGitHub(view, route, arg, params) : viewEditor(view, arg, params); break;
    case 'search': viewSearch(view, params.get('q') || ''); break;
    case 'latest': viewListing(view, 'Latest rules', activeRules().sort((a, b) => b.updated.localeCompare(a.updated))); break;
    case 'archived': viewListing(view, 'Archived rules', [...state.rules.values()].filter((r) => r.archived), 'Rules that are no longer current, kept for reference.'); break;
    case 'author': viewListing(view, `Rules by ${arg}`, [...state.rules.values()].filter((r) => r.authors.includes(arg))); break;
    case 'manage': state.static ? viewOnGitHub(view, route, arg, params) : viewManage(view); break;
    default: viewNotFound(view);
  }
  enhance(view);
  const titleText = $('h1', view)?.textContent;
  document.title = route && titleText ? `${titleText} – ${state.config.title}` : state.config.title;
  if (keepScroll) window.scrollTo(0, scroll); else window.scrollTo(0, 0);
  if (focus) { const el = $(focus); el?.focus(); el?.setSelectionRange?.(el.value.length, el.value.length); }
}

let currentHash = location.hash;
let ignoreNextHash = false;
window.addEventListener('hashchange', () => {
  if (ignoreNextHash) { ignoreNextHash = false; return; }
  if (state.dirty && !confirm('You have unsaved changes. Leave without saving?')) {
    ignoreNextHash = true;
    location.hash = currentHash;
    return;
  }
  state.dirty = false;
  currentHash = location.hash;
  render();
});
window.addEventListener('beforeunload', (e) => { if (state.dirty) { e.preventDefault(); e.returnValue = ''; } });

// ---------- theme ----------
function applyTheme() {
  const pref = localStorage.getItem('kb-theme');
  const dark = pref ? pref === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  $('#hl-light').disabled = dark;
  $('#hl-dark').disabled = !dark;
}
$('#theme-btn').onclick = () => {
  localStorage.setItem('kb-theme', document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
  applyTheme();
};
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
applyTheme();

// ---------- keyboard ----------
document.addEventListener('keydown', (e) => {
  const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName);
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); $('#top-search').focus(); }
  else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { if (state.onSave) { e.preventDefault(); state.onSave(); } }
  else if (e.key === '/' && !typing) { e.preventDefault(); $('#top-search').focus(); }
});

// ---------- live updates from the server ----------
function connectEvents() {
  const es = new EventSource('api/events');
  let downTimer;
  es.addEventListener('hello', async (e) => {
    clearTimeout(downTimer);
    $('#banner').hidden = true;
    if (JSON.parse(e.data).version !== state.version) await refresh();
  });
  es.addEventListener('change', () => refresh());
  es.onerror = () => {
    clearTimeout(downTimer);
    downTimer = setTimeout(() => { if (es.readyState !== EventSource.OPEN) $('#banner').hidden = false; }, 3000);
  };
}

async function refresh() {
  await loadData();
  const route = parseHash().parts[0];
  if (route === 'new' || route === 'edit') { toast('Content changed on disk. Your edits are kept.', 'info'); return; }
  if (document.querySelector('dialog[open]')) return;
  render({ keepScroll: true });
}

// ---------- start ----------
attachSearch($('#top-search'));
try {
  await loadData();
  render();
  if (!state.static) connectEvents();
} catch (err) {
  $('#view').innerHTML = `<div class="page empty-state"><h1>Can't load the knowledge base</h1><p>${esc(err.message)}</p><p>Start it with the desktop icon, or run <code>npm start</code> in the app folder.</p></div>`;
}
