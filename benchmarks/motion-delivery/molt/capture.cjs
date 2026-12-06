const fs = require("fs"),
  path = require("path"),
  { pathToFileURL } = require("url"),
  { chromium } = require(process.env.PLAYWRIGHT_PATH);
async function run() {
  const w = +(process.env.W || 960),
    h = +(process.env.H || 540),
    dir = process.argv[2];
  fs.mkdirSync(dir, { recursive: true });
  const b = await chromium.launch({
    headless: true,
    executablePath: process.env.MOTION_SHELL,
    args: [
      "--enable-unsafe-swiftshader",
      "--use-angle=swiftshader",
      "--disable-background-networking",
    ],
  });
  try {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    p.on("pageerror", (e) => console.error(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") console.error(m.text().slice(0, 400));
    });
    await p.goto(
      pathToFileURL(path.resolve("art/index.html")).href +
        "?render" +
        (process.env.SPIRAL ? "&spiral" : ""),
    );
    const fps = Number(process.env.FPS || 30),
      start = Number(process.env.START || 0),
      end = Number(process.env.END || 0);
    const samples = end
      ? Array.from({ length: end - start }, (_, i) => [
          (i + start) / fps,
          "frame-" + String(i + start).padStart(4, "0"),
        ])
      : process.argv.slice(3).map((s) => [+s, s]);
    const before = Date.now();
    for (const [t, id] of samples) {
      const f = dir + "/" + id + ".png";
      if (fs.existsSync(f)) continue;
      const r = await p.evaluate(
        ([t, w, h]) => {
          const status = window.renderFrame(t, w, h);
          return {
            status,
            png: document.querySelector("canvas").toDataURL().split(",")[1],
          };
        },
        [t, w, h],
      );
      if (r.status.error) throw Error(JSON.stringify(r.status));
      fs.writeFileSync(f, Buffer.from(r.png, "base64"));
      if (!end || Math.round(t * fps) % 15 === 0)
        console.log(id, r.status, Date.now() - before);
    }
  } finally {
    await b.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
