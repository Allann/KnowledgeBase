# Dev Knowledge Base

A local, file-based knowledge base of developer rules, inspired by the way [SSW Rules](https://www.ssw.com.au/rules) organises its content: groups → categories → rules, each rule with a short summary and ✅ good / ❌ bad examples.

Everything is plain Markdown in the `content` folder, so it works well with git and any editor.

## Start it

| | |
|---|---|
| **Double-click** | `Knowledge Base.vbs`, or the desktop icon |
| **Create the desktop / Start menu icon** | double-click `Create Desktop Shortcut.cmd` once |
| **From a terminal** | `npm start` (stays running), then open http://localhost:4747 |

The launcher starts a small server on `localhost` only, then opens the app in its own window (Edge or Chrome "app mode", no browser bars). When you close the window, the server stops by itself about 45 seconds later. Requires [Node.js](https://nodejs.org) 20+; the first launch runs `npm install` if needed.

## Features

- Home page with groups and categories, plus the latest rules
- Category pages that show titles, summaries or everything
- Rule pages with a table of contents, related rules, previous/next and the other rules in the category
- Instant full-text search (`Ctrl+K` or `/`)
- Built-in editor with live preview, toolbar, paste/drop images, `Ctrl+S` to save
- Edit files in VS Code (the **Open file** button) and the app reloads automatically
- Archived rules, rules by author, light/dark theme
- Deleted rules go to `content/.trash`, not straight to oblivion

## Content layout

```text
content/
  categories/
    <group>/index.md          group: title, order
    <group>/<category>.md     category: title, order, optional `index:` list of rule URIs to set the order
  rules/
    <uri>/rule.md             the rule
    <uri>/*.png               its images
```

Rule frontmatter:

```yaml
---
title: Do you write meaningful commit messages?
uri: meaningful-commit-messages     # same as the folder name
categories: [git]
authors: [Alex Smith]
related: [small-pull-requests]
archived: ""                        # set a reason to retire the rule
---
Summary paragraph shown in lists.

<!--endintro-->

The rest of the rule…
```

Markdown extras:

```markdown
::: good Optional caption       ::: bad …       ::: ok …
:::

::: info | tip | warning | note   Optional title
:::

![Figure: Caption](image.png)     relative to the rule folder
[another rule](/other-rule-uri)   link by URI
```

See the rule *"Do you know how to write a rule?"* in the app for the full guide.

## Publish as a static site (GitHub Pages)

`npm run build` writes a read-only copy of the knowledge base to `dist/`: the same app, reading a generated `data.json` instead of the local server. Browsing and search work as normal. Editing controls are replaced by **Edit on GitHub** links, and links to rules that don't exist yet open GitHub's "new file" page with the frontmatter filled in.

`.github/workflows/pages.yml` builds and deploys it on every push to `main`. One-time setup: in the repository, **Settings → Pages → Source: GitHub Actions**. Note that GitHub Pages sites are public.

## Use the rules in Claude Code

The app keeps a personal Claude Code skill, `dev-rules`, in `~/.claude/skills/dev-rules/SKILL.md`. It holds an index of every rule that isn't archived: the title, a one-line summary and the path to the rule file. Claude loads it when writing, reviewing or refactoring code, then reads the full rules that apply.

The server rewrites the skill whenever the content changes. To rebuild it without the app running, use `npm run skill`. To turn it off, set `skillDir` to `null`.

## Settings

`config.json`:

| Key | Default | |
|---|---|---|
| `title` | `Dev Knowledge Base` | Shown in the header and window title |
| `port` | `4747` | Local port |
| `contentDir` | `content` | Point this at another folder (e.g. a separate git repo or a synced folder) |
| `idleExitSeconds` | `45` | How long after the last window closes before the server stops (`0` = never) |
| `skillDir` | `~/.claude/skills/dev-rules` | Where the Claude Code skill is written (`null` = don't write it) |

## Project files

- `server.js` is the HTTP server and API, `lib/content.js` reads and writes the Markdown files
- `public/` is the web app (no build step)
- `Knowledge Base.vbs` is the double-click launcher, and `scripts/create-shortcut.ps1` makes the icons
