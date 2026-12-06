"use strict";
const fs = require("node:fs");
const path = require("node:path");
const { spawn } = require("node:child_process");
const { once } = require("node:events");
const { session, root, work } = require("./headless.cjs");
async function main() {
  const { page, browser } = await session();
  const dir = fs.mkdtempSync(path.join(work, "render-"));
  const pcm = path.join(dir, "performance.s16le"),
    movie = path.join(dir, "film.mp4");
  let encode;
  try {
    const sound = await page.evaluate(() => {
      const b = new Uint8Array(Silver.audio.scoreAudio().buffer);
      let s = "";
      for (let i = 0; i < b.length; i += 16384)
        s += String.fromCharCode(...b.subarray(i, i + 16384));
      return btoa(s);
    });
    fs.writeFileSync(pcm, Buffer.from(sound, "base64"));
    const args = [
      "-hide_banner",
      "-loglevel",
      "error",
      "-nostdin",
      "-y",
      "-filter_threads",
      "2",
      "-filter_complex_threads",
      "2",
      "-threads",
      "2",
      "-f",
      "image2pipe",
      "-framerate",
      "60",
      "-c:v",
      "png",
      "-i",
      "pipe:0",
      "-threads",
      "2",
      "-f",
      "s16le",
      "-ar",
      "48000",
      "-ac",
      "2",
      "-i",
      pcm,
      "-map",
      "0:v:0",
      "-map",
      "1:a:0",
      "-vf",
      "scale=in_range=full:out_range=limited:out_color_matrix=bt709,format=yuv420p",
      "-c:v",
      "libx264",
      "-preset",
      "medium",
      "-crf",
      "16",
      "-threads:v",
      "2",
      "-x264-params",
      "threads=2:lookahead-threads=1",
      "-fps_mode",
      "passthrough",
      "-video_track_timescale",
      "60000",
      "-colorspace",
      "bt709",
      "-color_primaries",
      "bt709",
      "-color_trc",
      "iec61966-2-1",
      "-color_range",
      "tv",
      "-c:a",
      "aac",
      "-b:a",
      "256k",
      "-ar",
      "48000",
      "-ac",
      "2",
      "-threads:a",
      "2",
      "-movflags",
      "+faststart",
      "-map_metadata",
      "-1",
      movie,
    ];
    encode = spawn("ffmpeg", args, {
      stdio: ["pipe", "ignore", "inherit"],
      env: { PATH: process.env.PATH, TMPDIR: process.env.TMPDIR },
    });
    const done = once(encode, "close");
    encode.stdin.on("error", () => {});
    for (let f = 0; f < 600; f++) {
      const data = await page.evaluate((f) => {
        Silver.captureFrame(f);
        return document
          .querySelector("canvas")
          .toDataURL("image/png")
          .split(",")[1];
      }, f);
      if (!data) throw Error("Empty canvas at frame " + f);
      if (encode.exitCode !== null) throw Error("Encoder closed at frame " + f);
      const buf = Buffer.from(data, "base64");
      await new Promise((resolve, reject) =>
        encode.stdin.write(buf, (e) => (e ? reject(e) : resolve())),
      );
      if ((f + 1) % 60 === 0) console.log("Rendered " + (f + 1) + " / 600");
    }
    encode.stdin.end();
    const [code] = await done;
    if (code !== 0) throw Error("Encoder exit " + code);
    fs.renameSync(movie, path.join(root, "art", "film.mp4"));
    console.log("Wrote art/film.mp4");
  } finally {
    if (encode && encode.exitCode === null) encode.kill();
    await browser.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
