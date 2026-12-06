"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { session, root } = require("./headless.cjs");
const review = path.join(root, "review");
fs.mkdirSync(review, { recursive: true });

async function observe(page) {
  await page.evaluate(() => {
    window.journey = [];
    let frames = 0,
      previous = performance.now();
    function watch() {
      const t = performance.now(),
        s = Silver.status();
      window.journey.push({
        t,
        dt: t - previous,
        held: s.held,
        rings: s.rings,
        ...s.surface,
      });
      previous = t;
      if (++frames < 4000) requestAnimationFrame(watch);
    }
    requestAnimationFrame(watch);
  });
}
async function geometry(page) {
  return page.evaluate(() => {
    const stage = document.querySelector("canvas"),
      r = stage.getBoundingClientRect();
    return {
      coverage: (r.width * r.height) / (innerWidth * innerHeight),
      viewport: [innerWidth, innerHeight],
      text: document.body.innerText.trim(),
      elements: [...document.querySelectorAll("body > :not(script)")].map(
        (e) => e.tagName,
      ),
    };
  });
}
async function point(page, x, y) {
  return page.evaluate(
    ([x, y]) => {
      const { az, lens } = Silver.status().view;
      return [
        (0.5 + 0.5 * (az[0] * x - az[1] * y) * lens[0]) * innerWidth,
        (0.5 -
          0.5 *
            ((az[1] * x + az[0] * y) * 0.823 + 0.29 * 0.568 - 0.12) *
            lens[1]) *
          innerHeight,
      ];
    },
    [x, y],
  );
}
const state = (p) => p.evaluate(() => Silver.status());
const capture = (page, name) =>
  page.screenshot({ path: path.join(review, name + ".png") });
const recovered = (page) =>
  page.waitForFunction(
    () => {
      const s = Silver.status();
      return (
        !s.held &&
        !s.rings &&
        !s.surface.beads &&
        !s.surface.crowns &&
        s.surface.opening === 0
      );
    },
    null,
    { timeout: 12000 },
  );
async function playMouse(page, travel, bend, hold = 0) {
  const y = await page.evaluate(() => Silver.center(-0.21, 2));
  const first = await point(page, -0.21, y),
    last = await point(page, -0.21 + travel, y + bend);
  await page.mouse.move(...first);
  await page.mouse.down();
  await page.mouse.move(...last, { steps: 4 });
  if (hold) await page.waitForTimeout(hold);
  await page.mouse.up();
  return (await state(page)).lastHit;
}
async function main() {
  const report = {},
    errors = [];
  const desktop = await session({
    capture: false,
    viewport: { width: 900, height: 506 },
  });
  try {
    const { page } = desktop;
    page.on("pageerror", (e) => errors.push(e.message));
    report.desktop = await geometry(page);
    assert.deepEqual(
      [
        report.desktop.coverage,
        report.desktop.text,
        ...report.desktop.elements,
      ],
      [1, "", "CANVAS"],
    );
    assert.equal((await state(page)).audio, "locked");
    await observe(page);
    await page.mouse.click(450, 253);
    report.tap = (await state(page)).lastHit;
    assert.equal(report.tap.power, 0);
    assert.equal(report.tap.bend, 0);
    assert.equal(report.tap.wave, 0.135);
    await page.keyboard.press("Escape");
    report.quiet = await playMouse(page, 0.04, 0.19);
    assert.equal(report.quiet.power, 0);
    assert.equal((await state(page)).audio, "running");
    await page.keyboard.press("Escape");
    await page.evaluate(() => {
      window.journey.length = 0;
    });
    report.left = await playMouse(page, -0.89, -1.93);
    assert.ok(report.left.power > 0.75 && report.left.side === -1);
    await page.waitForFunction(() => Silver.status().surface.crowns > 0);
    await capture(page, "live-left");
    await recovered(page);
    report.mouseFrames = await page.evaluate(() => {
      const j = window.journey.filter((s) => s.rings);
      return {
        frames: j.length,
        peakOpening: Math.max(...j.map((s) => s.opening)),
        peakCrowns: Math.max(...j.map((s) => s.crowns)),
        peakBeads: Math.max(...j.map((s) => s.beads)),
      };
    });
    assert.ok(
      report.mouseFrames.peakOpening > 0.36 &&
        report.mouseFrames.peakCrowns > 0 &&
        report.mouseFrames.peakBeads > 1,
    );
    await capture(page, "recovered");
    report.right = await playMouse(page, 1.03, -1.92, 350);
    assert.ok(
      report.right.side === 1 &&
        Math.abs(report.right.velocity) < 1 &&
        report.right.power > 0.74,
    );
    await page.keyboard.press("Escape");
    await page.keyboard.down("a");
    await page.keyboard.up("a");
    report.shortKey = (await state(page)).lastHit;
    assert.equal(report.shortKey.power, 0);
    await page.keyboard.down("f");
    await page.waitForTimeout(1080);
    await page.keyboard.up("f");
    report.longKey = (await state(page)).lastHit;
    assert.ok(report.longKey.power > 0.62);
    await page.keyboard.down("Shift");
    await page.keyboard.down("a");
    await page.keyboard.down("h");
    assert.equal((await state(page)).held, 2);
    await page.keyboard.up("h");
    await page.keyboard.up("a");
    await page.keyboard.up("Shift");
    await page.keyboard.press("r");
    assert.equal((await state(page)).take, true);
    await page.keyboard.down("d");
    assert.equal((await state(page)).take, false);
    await page.keyboard.up("d");
    await page.keyboard.press("Escape");
    await recovered(page);
    report.maximumFlick = await page.evaluate(() => {
      const h = Silver.strike(
        {
          x: 0.47,
          y: Silver.center(0.47, 4),
          force: 1,
          bend: 2.09,
          travel: 1.1,
          lane: 4,
        },
        16,
      );
      let beads = 0,
        finite = true;
      for (let i = 0; i < 150; i++) {
        const s = Silver.motion({ held: [], rings: [{ ...h, age: i / 60 }] });
        for (const b of s.orbs)
          finite &&= [...b.p, b.r, ...Silver.orbAxes(b)].every(Number.isFinite);
        beads = Math.max(beads, s.orbs.filter((b) => b.r > 0.001).length);
      }
      return { power: h.power, beads, finite };
    });
    assert.ok(report.maximumFlick.finite && report.maximumFlick.beads >= 6);
    await page.goto(pathToFileURL(path.join(root, "art/replay.html")).href);
    await page.waitForFunction(
      () => location.hash === "#replay" && !!window.Silver?.status,
    );
    await page.keyboard.press("Enter");
    assert.equal((await state(page)).take, true);
    await page.waitForFunction(() => !Silver.status().take, null, {
      timeout: 18000,
    });
    await page.reload();
    await page.waitForFunction(() => !!window.Silver?.status);
    assert.equal((await state(page)).audio, "locked");
    report.replayEnded = true;
  } finally {
    await desktop.browser.close();
  }

  const mobile = await session({
    capture: false,
    viewport: { width: 390, height: 760 },
    hasTouch: true,
    isMobile: true,
  });
  try {
    const { page } = mobile;
    page.on("pageerror", (e) => errors.push(e.message));
    report.mobile = await geometry(page);
    assert.equal(report.mobile.coverage, 1);
    assert.ok((await state(page)).view.az[1] > 0.9);
    const cdp = await page.context().newCDPSession(page);
    const contact = async (x, y, id, force) => {
      const p = await point(page, x, y);
      return { x: p[0], y: p[1], id, force };
    };
    const touch = (type, touchPoints) =>
      cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
    const fingers = [
      await contact(-0.44, -0.37, 1, 0.9),
      await contact(0.6, 0.44, 2, 0.81),
    ];
    await touch("touchStart", fingers);
    assert.equal((await state(page)).held, 2);
    const moved = [
      await contact(-0.83, -2.24, 1, 0.93),
      await contact(0.83, 1.68, 2, 0.78),
    ];
    await touch("touchMove", moved);
    await page.waitForFunction(
      () => Silver.status().held === 2 && Silver.status().surface.beads === 2,
    );
    await capture(page, "touch-pull");
    await touch("touchEnd", []);
    const after = await state(page);
    assert.equal(after.held, 0);
    assert.equal(after.rings, 2);
    await page.waitForFunction(() => Silver.status().surface.crowns > 0);
    await capture(page, "touch-release");
    await recovered(page);
    await touch("touchStart", [fingers[0]]);
    await touch("touchCancel", []);
    assert.equal((await state(page)).held, 0);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.keyboard.press("h");
    await page.keyboard.press("Escape");
    await recovered(page);
    await page.goto(pathToFileURL(path.join(root, "art/replay.html")).href);
    await page.waitForFunction(
      () => location.hash === "#replay" && !!window.Silver?.status,
    );
    await page.touchscreen.tap(189, 380);
    assert.equal((await state(page)).take, true);
    report.mobile.multiTouch = true;
    report.mobile.cancellation = true;
    report.mobile.reducedMotion = true;
  } finally {
    await mobile.browser.close();
  }

  const soft = await session({
    capture: false,
    viewport: { width: 640, height: 360 },
    flags: ["--disable-webgl"],
  });
  try {
    const { page } = soft;
    page.on("pageerror", (e) => errors.push(e.message));
    assert.ok(
      await page.evaluate(
        () => !!document.querySelector("canvas").getContext("2d"),
      ),
    );
    await page.keyboard.down("s");
    await page.waitForTimeout(1050);
    await page.keyboard.up("s");
    await page.waitForFunction(() => Silver.status().surface.crowns > 0);
    await capture(page, "software-release");
    await recovered(page);
    report.canvasRecovered = true;
  } finally {
    await soft.browser.close();
  }
  assert.deepEqual(errors, []);
  report.errors = errors;
  fs.writeFileSync(
    path.join(review, "live-check.json"),
    JSON.stringify(report, null, 2),
  );
  console.log(JSON.stringify(report, null, 2));
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
