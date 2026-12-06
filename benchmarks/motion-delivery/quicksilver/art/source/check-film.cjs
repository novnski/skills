"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const { createHash } = require("node:crypto");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { execFileSync } = require("node:child_process");
const { root, work, session } = require("./headless.cjs");
const movie = path.join(root, "art", "film.mp4");
const review = path.join(root, "review");
fs.mkdirSync(review, { recursive: true });
const options = {
  env: { PATH: process.env.PATH, TMPDIR: process.env.TMPDIR },
  maxBuffer: 16 * 1024 * 1024,
};
const run = (exe, args) => execFileSync(exe, args, options);
const probe = (args) =>
  JSON.parse(
    run("ffprobe", [
      "-v",
      "error",
      "-threads",
      "2",
      ...args,
      "-of",
      "json",
      movie,
    ]),
  );
const decode = (args) =>
  run("ffmpeg", [
    "-nostdin",
    "-v",
    "error",
    "-threads",
    "2",
    "-filter_threads",
    "2",
    "-filter_complex_threads",
    "2",
    "-i",
    movie,
    ...args,
  ]);
async function main() {
  const { streams, format } = probe(["-show_streams", "-show_format"]);
  const video = streams.find((s) => s.codec_type === "video"),
    audio = streams.find((s) => s.codec_type === "audio");
  assert.deepEqual(
    [
      video.codec_name,
      video.width,
      video.height,
      video.avg_frame_rate,
      video.pix_fmt,
    ],
    ["h264", 1280, 720, "60/1", "yuv420p"],
  );
  assert.deepEqual(
    [audio.codec_name, audio.channels, audio.channel_layout, audio.sample_rate],
    ["aac", 2, "stereo", "48000"],
  );
  for (const s of [video, audio, format]) assert.equal(Number(s.duration), 10);
  const { frames } = probe([
    "-select_streams",
    "v:0",
    "-show_frames",
    "-show_entries",
    "frame=best_effort_timestamp_time",
  ]);
  assert.equal(frames.length, 600);
  frames.forEach((f, i) =>
    assert.ok(Math.abs(+f.best_effort_timestamp_time - i / 60) < 0.000001),
  );
  // Every encoded image is decoded and fingerprinted. The final bank still moves
  // after the resonant wave, so adjacent images should all be distinct.
  const digests = decode([
    "-map",
    "0:v:0",
    "-an",
    "-threads",
    "2",
    "-f",
    "framemd5",
    "-",
  ])
    .toString()
    .split("\n")
    .filter((line) => /^0,/.test(line))
    .map((line) => line.split(",").at(-1).trim());
  assert.equal(digests.length, 600);
  assert.equal(new Set(digests).size, 600);
  const pcm = decode([
    "-map",
    "0:a:0",
    "-vn",
    "-ar",
    "48000",
    "-ac",
    "2",
    "-threads",
    "2",
    "-f",
    "f32le",
    "-",
  ]);
  const floats = new Float32Array(
    pcm.buffer,
    pcm.byteOffset,
    pcm.byteLength / 4,
  );
  assert.ok(floats.length >= 960000);
  const sandbox = {
    Math,
    Float32Array,
    Float64Array,
    Int16Array,
    Uint32Array,
    Set,
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  for (const f of ["geometry", "performance", "response", "sound"])
    vm.runInContext(
      fs.readFileSync(path.join(__dirname, f + ".js"), "utf8"),
      sandbox,
    );
  const original = sandbox.Silver.audio.scoreAudio();
  let ll = 0,
    rr = 0,
    difference = 0,
    peak = 0,
    ab = 0,
    bb = 0,
    abRight = 0,
    bbRight = 0;
  for (let i = 0; i < 480000; i++) {
    const l = floats[2 * i],
      r = floats[2 * i + 1],
      ref = original[i * 2] / 32768;
    peak = Math.max(peak, Math.abs(l), Math.abs(r));
    ll += l * l;
    rr += r * r;
    difference += (l - r) ** 2;
    ab += l * ref;
    bb += ref * ref;
    const refRight = original[i * 2 + 1] / 32768;
    abRight += r * refRight;
    bbRight += refRight * refRight;
  }
  const correlation = ab / Math.sqrt(bb * ll);
  const rightCorrelation = abRight / Math.sqrt(bbRight * rr);
  assert.ok(
    peak < 1 &&
      peak > 0.25 &&
      difference / (ll + rr) > 0.005 &&
      Math.min(correlation, rightCorrelation) > 0.985,
  );
  function rmsDb(time, duration) {
    let power = 0;
    const start = Math.round(time * 48000),
      n = Math.floor(duration * 48000);
    for (let i = start; i < start + n; i++)
      power += floats[2 * i] ** 2 + floats[2 * i + 1] ** 2;
    return 10 * Math.log10(power / (2 * n));
  }
  const quietPluck = rmsDb(0.31, 0.12),
    doubleRelease = rmsDb(7.15, 0.12);
  assert.ok(doubleRelease > quietPluck + 4);
  const { browser, page } = await session();
  const frameError = {};
  let playback;
  try {
    for (const f of [0, 20, 145, 416, 422, 438, 464, 473, 489, 535, 599]) {
      const rendered = await page.evaluate((f) => {
        Silver.captureFrame(f);
        return document
          .querySelector("canvas")
          .toDataURL("image/png")
          .split(",")[1];
      }, f);
      // Convert both samples to RGB at full size, then use the same area
      // filter. Browser canvas downsampling has a different kernel.
      const resize = "format=rgb24,scale=240:135:flags=area";
      const source = execFileSync(
        "ffmpeg",
        [
          "-nostdin",
          "-v",
          "error",
          "-threads",
          "2",
          "-filter_threads",
          "2",
          "-f",
          "image2pipe",
          "-c:v",
          "png",
          "-i",
          "pipe:0",
          "-vf",
          resize,
          "-frames:v",
          "1",
          "-threads",
          "2",
          "-pix_fmt",
          "rgb24",
          "-f",
          "rawvideo",
          "-",
        ],
        { ...options, input: Buffer.from(rendered, "base64") },
      );
      const pixels = decode([
        "-vf",
        "select=eq(n\\," + f + ")," + resize,
        "-frames:v",
        "1",
        "-an",
        "-threads",
        "2",
        "-pix_fmt",
        "rgb24",
        "-f",
        "rawvideo",
        "-",
      ]);
      assert.equal(source.length, pixels.length);
      let error = 0;
      for (let i = 0; i < source.length; i++)
        error += Math.abs(source[i] - pixels[i]);
      frameError[f] = Number((error / source.length).toFixed(3));
      assert.ok(frameError[f] < 3);
    }
    const test = path.join(work, "film-check.html");
    fs.writeFileSync(
      test,
      '<!doctype html><meta charset="utf-8"><style>*{margin:0}video{display:block;width:100vw;height:100vh}</style><video muted playsinline preload="auto" src="../art/film.mp4"></video>',
    );
    await page.goto(pathToFileURL(test).href);
    playback = await page.evaluate(async () => {
      const v = document.querySelector("video");
      if (!v.canPlayType('video/mp4; codecs="avc1.640020, mp4a.40.2"'))
        return "Decoder unavailable in shell";
      const ended = new Promise((resolve, reject) => {
        let last = -1,
          stalled = 0;
        const watchdog = setInterval(() => {
          stalled = v.currentTime > last ? 0 : stalled + 1;
          last = v.currentTime;
          if (stalled >= 4) {
            clearInterval(watchdog);
            reject(Error("Playback stalled at " + last));
          }
        }, 5000);
        v.addEventListener(
          "ended",
          () => {
            clearInterval(watchdog);
            resolve();
          },
          { once: true },
        );
        v.addEventListener(
          "error",
          () => {
            clearInterval(watchdog);
            reject(Error("Video decode failed"));
          },
          { once: true },
        );
      });
      await v.play();
      await ended;
      return {
        ended: v.ended,
        time: v.currentTime,
        frames: v.getVideoPlaybackQuality().totalVideoFrames,
      };
    });
    if (typeof playback === "object") {
      assert.equal(playback.ended, true);
      assert.equal(playback.time, 10);
      assert.equal(playback.frames, 600);
    }
  } finally {
    await browser.close();
  }
  const receipt = {
    duration: 10,
    frames: 600,
    size: [1280, 720],
    codec: video.codec_name,
    fps: video.avg_frame_rate,
    sha256: createHash("sha256").update(fs.readFileSync(movie)).digest("hex"),
    source: "art/index.html#capture",
    networkMode: "offline",
    tools: {
      node: process.version,
      ffmpeg: run("ffmpeg", ["-version"]).toString().split("\n")[0],
    },
    distinctFrames: new Set(digests).size,
    audio: {
      codec: audio.codec_name,
      channels: 2,
      sampleRate: 48000,
      peakDBFS: 20 * Math.log10(peak),
      referenceCorrelation: [correlation, rightCorrelation],
      quietPluckRmsDBFS: quietPluck,
      doubleReleaseRmsDBFS: doubleRelease,
    },
    frameMeanAbsoluteError: frameError,
    playback,
  };
  fs.writeFileSync(
    path.join(review, "film-check.json"),
    JSON.stringify(receipt, null, 2),
  );
  console.log(JSON.stringify(receipt, null, 2));
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
