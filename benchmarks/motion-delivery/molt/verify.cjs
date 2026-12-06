const fs = require("fs"),
  path = require("path"),
  assert = require("assert/strict"),
  crypto = require("crypto"),
  { pathToFileURL } = require("url"),
  { chromium } = require(process.env.PLAYWRIGHT_PATH);
const sha = (b) => crypto.createHash("sha256").update(b).digest("hex");
async function run() {
  const b = await chromium.launch({
    headless: true,
    executablePath: process.env.MOTION_SHELL,
    args: [
      "--enable-unsafe-swiftshader",
      "--use-angle=swiftshader",
      "--disable-background-networking",
    ],
  });
  const report = { errors: [], sizes: [] },
    url = process.argv[2] || pathToFileURL(path.resolve("art/index.html")).href;
  try {
    for (const phone of [false, true]) {
      const width = phone ? 390 : 1280,
        height = phone ? 844 : 720;
      const p = await b.newPage({
        viewport: { width, height },
        hasTouch: phone,
        isMobile: phone,
        reducedMotion: phone ? "reduce" : "no-preference",
      });
      p.on("pageerror", (e) => report.errors.push(e.message));
      p.on("requestfailed", (r) => report.errors.push(r.url()));
      await p.goto(url);
      await p.locator("canvas").waitFor();
      const settle = () =>
        p.evaluate(
          () =>
            new Promise((r) =>
              requestAnimationFrame(() =>
                requestAnimationFrame(() =>
                  requestAnimationFrame(() => r(true)),
                ),
              ),
            ),
        );
      const snap = async (name) => {
        await settle();
        return sha(await p.screenshot({ path: "evidence/" + name + ".png" }));
      };
      const bounds = await p.locator("canvas").boundingBox();
      assert.deepEqual(bounds, { x: 0, y: 0, width, height });
      assert.equal(await p.locator("body").innerText(), "");
      let opening = await snap("opening-" + width),
        next = await snap("next-" + width);
      if (phone) {
        assert.equal(opening, next);
        await p.touchscreen.tap(192, 355);
      } else {
        assert.notEqual(opening, next);
        await p.mouse.move(412, 355, { steps: 5 });
      }
      let moved = await snap("move-" + width);
      assert.notEqual(moved, opening);
      if (!phone) {
        await p.mouse.click(530, 330);
        await p.waitForTimeout(520);
        let burst = await snap("burst");
        assert.notEqual(burst, moved);
        await p.keyboard.press("p");
        await settle();
        const a = await snap("pause");
        assert.equal(a, await snap("paused-again"));
        await p.keyboard.press("p");
      }
      await p.keyboard.press("ArrowRight");
      await p.keyboard.press("Space");
      assert.notEqual(moved, await snap("keyboard-" + width));
      await p.setViewportSize({ width: height, height: width });
      await settle();
      assert.equal(
        await p.evaluate(() => document.querySelector("canvas").clientWidth),
        height,
      );
      report.sizes.push({ width, height, opening, moved });
      await p.close();
    }
    const p = await b.newPage();
    await p.goto(url + "?render");
    const hashes = await p.evaluate(() =>
      [2.3, 5.2, 2.3].map((t) => {
        window.renderFrame(t, 640, 360);
        return document.querySelector("canvas").toDataURL();
      }),
    );
    assert.equal(hashes[0], hashes[2]);
    assert.notEqual(hashes[0], hashes[1]);
    report.seek = true;
    const lost = await p.evaluate(() => {
      const ext = document
        .querySelector("canvas")
        .getContext("webgl2")
        .getExtension("WEBGL_lose_context");
      if (!ext) return false;
      ext.loseContext();
      setTimeout(() => ext.restoreContext(), 100);
      return true;
    });
    if (lost) {
      await p.waitForEvent("load", { timeout: 12000 });
      await p.waitForFunction(() => !!window.renderFrame);
      report.restore = true;
    }
    await p.close();
    assert.deepEqual(report.errors, []);
    report.passed = true;
  } finally {
    await b.close();
    fs.writeFileSync(
      "evidence/interaction.json",
      JSON.stringify(report, null, 2),
    );
    console.log(report);
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
