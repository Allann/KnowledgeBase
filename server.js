// Dev Knowledge Base - local server.
// Serves the web app from ./public and the Markdown content from ./content.
// Listens on 127.0.0.1 only. Run with `node server.js` (add --open to open a browser window).

import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { ContentStore, isSlug } from './lib/content.js';
import { openAppWindow } from './lib/browser.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const config = loadConfig();
const PORT = Number(process.env.KB_PORT || config.port || 4747);
const CONTENT_DIR = path.resolve(ROOT, config.contentDir || 'content');
const PUBLIC_DIR = path.join(ROOT, 'public');
const IDLE_EXIT_SECONDS = Number(process.env.KB_IDLE_EXIT ?? config.idleExitSeconds ?? 45);
const OPEN = process.argv.includes('--open');
const URL_BASE = `http://localhost:${PORT}`;

const store = new ContentStore(CONTENT_DIR);

// Started from the launcher there is no console, so keep a log file.
if (OPEN) {
  const logFile = path.join(ROOT, 'server.log');
  for (const level of ['log', 'error']) {
    const original = console[level];
    console[level] = (...args) => {
      original(...args);
      try { fs.appendFileSync(logFile, `[${new Date().toISOString()}] ${args.join(' ')}\n`); } catch {}
    };
  }
}

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif',
  '.webp': 'image/webp', '.ico': 'image/x-icon', '.md': 'text/markdown; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
  '.pdf': 'application/pdf', '.mp4': 'video/mp4', '.map': 'application/json',
};

// Browser-side libraries are served straight from node_modules.
const VENDOR = {
  '/vendor/marked.esm.js': 'node_modules/marked/lib/marked.esm.js',
  '/vendor/highlight.min.js': 'node_modules/@highlightjs/cdn-assets/highlight.min.js',
  '/vendor/powershell.min.js': 'node_modules/@highlightjs/cdn-assets/languages/powershell.min.js',
  '/vendor/dockerfile.min.js': 'node_modules/@highlightjs/cdn-assets/languages/dockerfile.min.js',
  '/vendor/hl-light.css': 'node_modules/@highlightjs/cdn-assets/styles/github.min.css',
  '/vendor/hl-dark.css': 'node_modules/@highlightjs/cdn-assets/styles/github-dark.min.css',
};

function loadConfig() {
  try { return JSON.parse(fs.readFileSync(path.join(ROOT, 'config.json'), 'utf8')); } catch { return {}; }
}

// ---------- live updates (Server-Sent Events) ----------
const sseClients = new Set();
let lastClientSeen = Date.now();

function broadcast(event, data) {
  const msg = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of sseClients) res.write(msg);
}

let reloadTimer;
function scheduleReload() {
  clearTimeout(reloadTimer);
  reloadTimer = setTimeout(async () => {
    try { await store.load(); broadcast('change', { version: store.version }); }
    catch (err) { console.error('Reload failed:', err.message); }
  }, 250);
}

// ---------- helpers ----------
function send(res, status, body, headers = {}) {
  const isJson = typeof body !== 'string' && !Buffer.isBuffer(body);
  res.writeHead(status, { 'Content-Type': isJson ? MIME['.json'] : 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', ...headers });
  res.end(isJson ? JSON.stringify(body) : body);
}

async function sendFile(res, file) {
  try {
    const stat = await fsp.stat(file);
    if (!stat.isFile()) return send(res, 404, 'Not found');
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Content-Length': stat.size, 'Cache-Control': 'no-cache' });
    fs.createReadStream(file).pipe(res);
  } catch { send(res, 404, 'Not found'); }
}

/** Resolve a URL path inside a base directory, refusing anything that escapes it. */
function safeJoin(base, urlPath) {
  const target = path.resolve(base, '.' + path.posix.normalize('/' + decodeURIComponent(urlPath)));
  return target === base || target.startsWith(base + path.sep) ? target : null;
}

async function readBody(req, limit = 25 * 1024 * 1024) {
  const chunks = []; let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw Object.assign(new Error('Request too large'), { status: 413 });
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

async function readJson(req) {
  const buf = await readBody(req, 5 * 1024 * 1024);
  try { return JSON.parse(buf.toString('utf8')); } catch { throw Object.assign(new Error('Invalid JSON'), { status: 400 }); }
}

/** Blocks other websites (and DNS rebinding) from talking to this local server. */
function isTrustedRequest(req) {
  const host = (req.headers.host || '').toLowerCase();
  if (host !== `localhost:${PORT}` && host !== `127.0.0.1:${PORT}`) return false;
  if (req.method === 'GET' || req.method === 'HEAD') return true;
  const origin = req.headers.origin;
  if (origin && origin !== `http://localhost:${PORT}` && origin !== `http://127.0.0.1:${PORT}`) return false;
  return req.headers['x-kb'] === '1'; // custom header => cross-site requests need a (refused) CORS preflight
}

function openInEditor(file) {
  // Prefer VS Code; fall back to Explorer with the file selected.
  const child = spawn('code', [file], { shell: true, detached: true, stdio: 'ignore', windowsHide: true });
  child.on('error', () => {});
  child.on('exit', (code) => {
    if (code !== 0 && process.platform === 'win32') spawn('explorer.exe', ['/select,', file], { detached: true, stdio: 'ignore' }).unref();
  });
  child.unref();
}

// ---------- routes ----------
async function handleApi(req, res, url) {
  const parts = url.pathname.split('/').filter(Boolean).map(decodeURIComponent); // ['api', ...]
  const [, resource, id, sub] = parts;
  const method = req.method;

  if (resource === 'ping') return send(res, 200, { app: 'dev-knowledge-base', ok: true });

  if (resource === 'data' && method === 'GET') {
    return send(res, 200, { config: { title: config.title || 'Dev Knowledge Base' }, version: store.version, ...store.snapshot() });
  }

  if (resource === 'events' && method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive' });
    res.write(`event: hello\ndata: ${JSON.stringify({ version: store.version })}\n\n`);
    sseClients.add(res);
    const ping = setInterval(() => res.write(': ping\n\n'), 20000);
    req.on('close', () => { clearInterval(ping); sseClients.delete(res); lastClientSeen = Date.now(); });
    return;
  }

  if (resource === 'rules') {
    if (method === 'PUT' && id && !sub) {
      const saved = await store.saveRule(id, await readJson(req));
      return send(res, 200, saved);
    }
    if (method === 'DELETE' && id && !sub) {
      await store.deleteRule(id);
      return send(res, 200, { ok: true });
    }
    if (method === 'POST' && id && sub === 'files') {
      if (!isSlug(id)) return send(res, 400, { error: 'Save the rule with a valid URI first.' });
      const name = await store.saveRuleFile(id, url.searchParams.get('name') || 'image.png', await readBody(req));
      return send(res, 200, { name });
    }
    if (method === 'POST' && id && sub === 'open') {
      const file = store.ruleFile(id);
      if (!file) return send(res, 404, { error: 'Rule not found' });
      openInEditor(file);
      return send(res, 200, { ok: true });
    }
  }

  if (resource === 'categories') {
    if (method === 'PUT' && id) return send(res, 200, await store.saveCategory(id, await readJson(req)));
    if (method === 'DELETE' && id) { await store.deleteCategory(id); return send(res, 200, { ok: true }); }
  }

  if (resource === 'groups') {
    if (method === 'PUT' && id) return send(res, 200, await store.saveGroup(id, await readJson(req)));
    if (method === 'DELETE' && id) { await store.deleteGroup(id); return send(res, 200, { ok: true }); }
  }

  if (resource === 'open-content' && method === 'POST') {
    openInEditor(CONTENT_DIR);
    return send(res, 200, { ok: true });
  }

  send(res, 404, { error: 'Unknown API route' });
}

const server = http.createServer(async (req, res) => {
  try {
    if (!isTrustedRequest(req)) return send(res, 403, 'Forbidden');
    const url = new URL(req.url, URL_BASE);
    const p = url.pathname;

    if (p.startsWith('/api/')) return await handleApi(req, res, url);
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Method not allowed');

    if (VENDOR[p]) return await sendFile(res, path.join(ROOT, VENDOR[p]));
    if (p.startsWith('/files/')) {
      const file = safeJoin(CONTENT_DIR, p.slice('/files'.length));
      return file ? await sendFile(res, file) : send(res, 403, 'Forbidden');
    }
    const file = safeJoin(PUBLIC_DIR, p === '/' ? '/index.html' : p);
    if (!file) return send(res, 403, 'Forbidden');
    if (fs.existsSync(file)) return await sendFile(res, file);
    return await sendFile(res, path.join(PUBLIC_DIR, 'index.html'));
  } catch (err) {
    if (!res.headersSent) send(res, err.status || 500, { error: err.message });
    if (!err.status) console.error(err);
  }
});

// ---------- start ----------
async function alreadyRunning() {
  try {
    const r = await fetch(`${URL_BASE}/api/ping`, { signal: AbortSignal.timeout(1500) });
    return (await r.json()).app === 'dev-knowledge-base';
  } catch { return false; }
}

async function main() {
  if (await alreadyRunning()) {
    console.log(`Already running at ${URL_BASE}`);
    if (OPEN) openAppWindow(URL_BASE);
    return;
  }

  await store.load();
  fs.watch(CONTENT_DIR, { recursive: true }, (_e, filename) => {
    if (filename && !String(filename).startsWith('.trash')) scheduleReload();
  });

  server.listen(PORT, '127.0.0.1', () => {
    console.log(`Dev Knowledge Base running at ${URL_BASE}`);
    console.log(`Content folder: ${CONTENT_DIR}`);
    if (OPEN) openAppWindow(URL_BASE);
  });

  // When started by the launcher, stop automatically once every app window has been closed for a while.
  // (Run `npm start` instead to keep the server up without a window.)
  lastClientSeen = Date.now() + 30000; // extra grace while the browser starts
  if (OPEN && IDLE_EXIT_SECONDS > 0) {
    setInterval(() => {
      if (sseClients.size === 0 && Date.now() - lastClientSeen > IDLE_EXIT_SECONDS * 1000) {
        console.log('No open windows - shutting down.');
        process.exit(0);
      }
    }, 5000);
  }
}

main().catch((err) => { console.error(err); process.exit(1); });
