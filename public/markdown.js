// Markdown rendering for rules: GitHub-flavoured Markdown plus a few knowledge-base extras.
//
//   ::: good  Optional caption        ::: bad  ...         ::: ok  ...
//   ...example content...             (shown as ✅ / ❌ / 🙂 example figures)
//   :::
//
//   ::: info | tip | warning | note | greybox  Optional title
//   ...callout content...
//   :::
//
//   ![Figure: Caption text](screenshot.png)   relative images resolve to the rule's own folder
//   [See this rule](/other-rule-uri)            links to another rule by its URI
//   <!--endintro-->                             ends the summary shown in category lists

import { Marked } from '/vendor/marked.esm.js';

const EXAMPLES = {
  good: { icon: '✅', label: 'Good example' },
  bad: { icon: '❌', label: 'Bad example' },
  ok: { icon: '🙂', label: 'OK example' },
};
const CALLOUTS = {
  info: { icon: 'ℹ️', label: 'Info' },
  tip: { icon: '💡', label: 'Tip' },
  warning: { icon: '⚠️', label: 'Warning' },
  note: { icon: '📝', label: 'Note' },
  greybox: { icon: '', label: '' },
};

let fileBase = '';
let knownRules = new Set();
let currentRule = '';

/** Editor link for a rule that doesn't exist yet. `from` is the rule that links to it. */
export function newRuleHref(uri, from = '') {
  const params = new URLSearchParams({ uri });
  if (from) params.set('from', from);
  return `#/new?${params}`;
}

const escapeHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const isRelative = (href) => href && !/^([a-z][a-z0-9+.-]*:|\/|#)/i.test(href);
export const slugify = (s) => String(s).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
  .replace(/<[^>]+>/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

const container = {
  name: 'container',
  level: 'block',
  start(src) { return src.match(/^:::/m)?.index; },
  tokenizer(src) {
    const m = /^:::[ \t]*([a-z][\w-]*)[ \t]*([^\n]*)\n([\s\S]*?\n)?:::[ \t]*(?:\n+|$)/i.exec(src);
    if (!m) return undefined;
    const token = { type: 'container', raw: m[0], kind: m[1].toLowerCase(), caption: m[2].trim(), tokens: [] };
    this.lexer.blockTokens(m[3] || '', token.tokens);
    return token;
  },
  renderer(token) {
    const inner = this.parser.parse(token.tokens);
    const ex = EXAMPLES[token.kind];
    if (ex) {
      const text = `${ex.icon} Figure: ${ex.label}${token.caption ? ` – ${escapeHtml(token.caption)}` : ''}`;
      return `<figure class="example example-${token.kind}"><div class="example-body">${inner}</div><figcaption>${text}</figcaption></figure>\n`;
    }
    const c = CALLOUTS[token.kind] || CALLOUTS.note;
    const title = token.caption ? escapeHtml(token.caption) : c.label;
    return `<div class="callout callout-${escapeHtml(token.kind)}">${title ? `<div class="callout-title">${c.icon} ${title}</div>` : ''}${inner}</div>\n`;
  },
};

const marked = new Marked({ gfm: true });
marked.use({
  extensions: [container],
  walkTokens(token) {
    if (token.type === 'link') {
      const m = /^(\/?)([a-z0-9]+(?:-[a-z0-9]+)*)\/?(#.*)?$/.exec(token.href || '');
      if (m && knownRules.has(m[2])) { token.href = `#/r/${m[2]}`; return; }
      // "/some-uri" that isn't a rule yet: link to a pre-filled new rule instead.
      if (m && m[1] && m[2] !== currentRule) {
        token.href = newRuleHref(m[2], currentRule);
        token.missingRule = true;
        return;
      }
    }
    if ((token.type === 'image' || token.type === 'link') && isRelative(token.href) && fileBase) {
      token.href = fileBase + token.href;
    }
  },
  renderer: {
    heading({ tokens, depth, text }) {
      const id = slugify(text);
      return `<h${depth} id="h-${id}">${this.parser.parseInline(tokens)}</h${depth}>\n`;
    },
    image({ href, title, text }) {
      const img = `<img src="${escapeHtml(href)}" alt="${escapeHtml(text)}"${title ? ` title="${escapeHtml(title)}"` : ''} loading="lazy">`;
      if (/^figure:/i.test(text || '')) {
        return `<span class="figure">${img}<span class="figcaption">${escapeHtml(text)}</span></span>`;
      }
      return img;
    },
    link({ href, title, tokens, missingRule }) {
      const external = /^https?:/i.test(href);
      if (missingRule) title = 'This rule does not exist yet. Click to create it.';
      return `<a href="${escapeHtml(href)}"${missingRule ? ' class="missing-rule"' : ''}${title ? ` title="${escapeHtml(title)}"` : ''}${external ? ' target="_blank" rel="noopener"' : ''}>${this.parser.parseInline(tokens)}</a>`;
    },
  },
});

/** Render a rule's Markdown. ruleUri makes relative images/files resolve to that rule's folder. */
export function renderMarkdown(md, ruleUri = '') {
  currentRule = ruleUri;
  fileBase = ruleUri ? `/files/rules/${encodeURIComponent(ruleUri)}/` : '';
  return marked.parse(String(md || ''));
}

export function setKnownRules(set) { knownRules = set; }

/** The summary part of a rule: everything before <!--endintro-->, or the first paragraph. */
export function introOf(body) {
  const i = body.indexOf('<!--endintro-->');
  if (i >= 0) return body.slice(0, i);
  return body.trim().split(/\n\s*\n/)[0] || '';
}

/** Rough plain text of Markdown, for search. */
export function plainText(md) {
  return String(md || '')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/^:::.*$/gm, ' ')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/```[^\n]*\n/g, '').replace(/```/g, '')
    .replace(/[*_`>|~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}
