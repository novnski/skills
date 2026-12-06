"use strict";
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const root = path.resolve(__dirname, "../..");
if (!process.env.MOTION_SHELL || !process.env.PLAYWRIGHT_PATH)
  throw Error(
    "Set MOTION_SHELL and PLAYWRIGHT_PATH to the dedicated offline installations.",
  );
const work = path.join(root, ".work");
fs.mkdirSync(path.join(work, "tmp"), { recursive: true, mode: 0o700 });
process.env.TMPDIR = path.join(work, "tmp");
const { chromium } = require(process.env.PLAYWRIGHT_PATH);
async function session(options = {}) {
  const env = {
    PATH: process.env.PATH,
    TMPDIR: process.env.TMPDIR,
    XDG_CACHE_HOME: path.join(work, "cache"),
    XDG_CONFIG_HOME: path.join(work, "config"),
  };
  const browser = await chromium.launch({
    executablePath: process.env.MOTION_SHELL,
    headless: true,
    env,
    args: [
      "--use-gl=angle",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
      "--disable-gpu-watchdog",
      "--disable-gpu-rasterization",
      "--disable-accelerated-2d-canvas",
      "--disable-accelerated-video-decode",
      "--disable-background-networking",
      "--disable-extensions",
      "--disable-component-update",
      "--disable-sync",
      "--disable-breakpad",
      "--disable-crash-reporter",
      "--mute-audio",
      "--no-default-browser-check",
      "--disable-features=MediaRouter,OptimizationHints",
      ...(options.flags || []),
    ],
  });
  const page = await browser.newPage({
    viewport: options.viewport || { width: 1280, height: 720 },
    deviceScaleFactor: 1,
    offline: true,
    hasTouch: !!options.hasTouch,
    isMobile: !!options.isMobile,
    reducedMotion: options.reducedMotion || "no-preference",
    serviceWorkers: "block",
  });
  page.on("pageerror", (e) => console.error(e.message));
  await page.route(/^https?:/, (r) => r.abort());
  const url = pathToFileURL(path.join(root, "art/index.html")).href;
  try {
    await page.goto(url + (options.capture === false ? "" : "#capture"));
    await page.waitForFunction(
      () => !!window.Silver?.status,
      {},
      { timeout: 20000 },
    );
  } catch (e) {
    await browser.close();
    throw e;
  }
  return { browser, page, work, root };
}
module.exports = { session, root, work };
