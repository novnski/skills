const { chromium } = require(process.env.PLAYWRIGHT_PATH),
  fs = require("fs"),
  assert = require("assert/strict"),
  { pathToFileURL } = require("url"),
  path = require("path");
(async () => {
  const b = await chromium.launch({
    headless: true,
    executablePath: process.env.MOTION_SHELL,
    args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
  });
  try {
    const p = await b.newPage({ viewport: { width: 960, height: 540 } }),
      url = pathToFileURL(path.resolve("art/index.html")).href;
    await p.goto(url + "?render");
    const points = await p.evaluate(() =>
      [
        [4.249, 0.39, -0.44],
        [8.159, -0.63, 0.19],
      ].map(([t, x, y]) => {
        renderFrame(t, 960, 540);
        let near = [];
        for (let i = -3; i <= 3; i++)
          for (let j = -3; j <= 3; j++)
            if (contactAt(x + i * 0.08, y + j * 0.08, 6))
              near.push([x + i * 0.08, y + j * 0.08]);
        return {
          t,
          hit: contactAt(x, y, 12),
          near: near
            .sort(
              (a, b) =>
                Math.hypot(a[0] - x, a[1] - y) - Math.hypot(b[0] - x, b[1] - y),
            )
            .slice(0, 3),
          empty: contactAt(-1.7, 0.93, 6),
        };
      }),
    );
    console.log(points.map((x) => JSON.stringify(x)));
    fs.writeFileSync("evidence/contact.json", JSON.stringify(points));
    assert(points.every((x) => !x.empty));
    await p.emulateMedia({ reducedMotion: "reduce" });
    await p.goto(url);
    await p.waitForFunction(
      () => document.querySelector("canvas")?.width === 960,
    );
    const snap = async () => {
      await p.evaluate(
        () =>
          new Promise((r) =>
            requestAnimationFrame(() => requestAnimationFrame(r)),
          ),
      );
      return p.evaluate(() => document.querySelector("canvas").toDataURL());
    };
    await p.mouse.move(4, 4);
    const start = await snap();
    await p.mouse.click(4, 4);
    assert.equal(
      (await snap()) === start,
      true,
      "empty-space click changed shape",
    );
    await p.mouse.move(365, 240);
    const before = await snap();
    await p.mouse.click(365, 240);
    assert.equal((await snap()) !== before, true, "direct hit missed");
    console.log("Empty tap leaves shape intact. Direct hit changes shape.");
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
