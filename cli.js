#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');

const USAGE = `geocitiesize - view any web page as if it were 1997

Usage:
  geocitiesize <url> [options]

Options:
  --screenshot <file>   save a full-page PNG and exit (runs headless)
  --no-music            do not autoplay the "MIDI"
  --theme <name>        light, dark or auto (default: auto, follows your system)
  -h, --help            show this help

The page opens in a separate, throwaway browser profile: it does not touch
your normal browser, cookies or logins. Close the window to quit.`;

function parseArgs(argv) {
  const args = { url: null, screenshot: null, music: true, theme: 'auto', help: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') args.help = true;
    else if (arg === '--no-music') args.music = false;
    else if (arg === '--theme') {
      args.theme = argv[++i];
      if (!['light', 'dark', 'auto'].includes(args.theme)) {
        throw new Error('--theme must be light, dark or auto');
      }
    } else if (arg === '--screenshot') {
      args.screenshot = argv[++i];
      if (!args.screenshot) throw new Error('--screenshot needs a file name');
    } else if (arg.startsWith('-')) throw new Error(`Unknown option: ${arg}`);
    else if (!args.url) args.url = arg;
    else throw new Error(`Unexpected argument: ${arg}`);
  }
  return args;
}

function normalizeUrl(input) {
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(input) ? input : `https://${input}`;
  const url = new URL(withScheme);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error(`Only http and https URLs are supported, got ${url.protocol}`);
  }
  return url.href;
}

// Prefer Playwright's own Chromium; fall back to an installed Chrome or Edge
// so that most people can skip the browser download. Either way Playwright
// starts it with a fresh temporary profile.
async function launchBrowser(chromium, options) {
  const attempts = [{}, { channel: 'chrome' }, { channel: 'msedge' }];
  let lastError;
  for (const extra of attempts) {
    try {
      return await chromium.launch({ ...options, ...extra });
    } catch (error) {
      lastError = error;
    }
  }
  throw new Error(
    'Could not start a browser. Install one with:\n  npx playwright install chromium\n\n' +
      lastError.message
  );
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help || !args.url) {
    console.log(USAGE);
    process.exit(args.help ? 0 : 1);
  }
  const url = normalizeUrl(args.url);
  const headless = Boolean(args.screenshot);
  const music = args.music && !headless;

  const { chromium } = require('playwright');
  const source = fs.readFileSync(path.join(__dirname, 'inject.js'), 'utf8');

  // Runs in every new document, before the page's own scripts. Top frame only.
  const initScript = `(function () {
    if (window.top !== window) return;
    window.__GEOCITIESIZE_OPTS = ${JSON.stringify({ music })};
    function go() {
      ${source}
    }
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', go);
    } else {
      go();
    }
  })();`;

  const browser = await launchBrowser(chromium, {
    headless,
    args: music ? ['--autoplay-policy=no-user-gesture-required'] : []
  });

  try {
    const context = await browser.newContext({
      bypassCSP: true,
      // null turns off emulation, so the page follows the system setting
      colorScheme: args.theme === 'auto' ? null : args.theme,
      viewport: headless ? { width: 1024, height: 768 } : null
    });
    await context.addInitScript({ content: initScript });
    const page = await context.newPage();

    if (headless) {
      await page.goto(url, { waitUntil: 'load', timeout: 60000 });
      await page.waitForTimeout(500);
      await page.screenshot({ path: args.screenshot, fullPage: true });
      console.log(`Saved ${args.screenshot}`);
      return;
    }

    page.on('close', () => browser.close().catch(() => {}));
    const closed = new Promise((resolve) => browser.on('disconnected', resolve));
    console.log(`Opening ${url} - close the browser window to quit.`);
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch((error) => {
      if (browser.isConnected()) console.error(`Could not load ${url}: ${error.message}`);
    });
    await closed;
  } finally {
    await browser.close().catch(() => {});
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
