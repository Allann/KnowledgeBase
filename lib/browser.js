// Opens the app in a chromeless "app mode" window (Edge or Chrome), falling back to the default browser.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

function candidates() {
  if (process.platform !== 'win32') return ['microsoft-edge', 'google-chrome', 'chromium'];
  const roots = [process.env['ProgramFiles(x86)'], process.env.ProgramFiles, process.env.LOCALAPPDATA].filter(Boolean);
  return roots.flatMap((r) => [
    path.join(r, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
    path.join(r, 'Google', 'Chrome', 'Application', 'chrome.exe'),
  ]).filter((p) => fs.existsSync(p));
}

export function openAppWindow(url) {
  const browser = process.env.KB_BROWSER || candidates()[0];
  if (browser) {
    spawn(browser, [`--app=${url}`, '--window-size=1280,900'], { detached: true, stdio: 'ignore' }).unref();
    return;
  }
  const opener = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]]
    : process.platform === 'darwin' ? ['open', [url]] : ['xdg-open', [url]];
  spawn(opener[0], opener[1], { detached: true, stdio: 'ignore' }).unref();
}
