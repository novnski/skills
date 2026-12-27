import { AnimationMixer, LoopOnce, Object3D, OrthographicCamera, WebGLRenderer } from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { createPoseAsset, type PoseData, type PoseModule, type PosePlayer } from "./pose";

interface Fixture extends PoseData {
  version: number;
  names: string[];
  samples: { seconds: number; loop: boolean }[];
  captureIndices: number[];
}

function check(ok: boolean, reason: string): asserts ok {
  if (!ok) throw new Error(reason);
}

function reject(attempt: () => unknown, reason: string) {
  try { attempt(); } catch { return; }
  throw new Error(reason);
}

function error(a: ArrayLike<number>, b: ArrayLike<number>, where: string) {
  check(a.length === b.length, where + " length");
  let maximum = 0;
  for (let i = 0; i < a.length; ++i) {
    const delta = Math.abs(a[i] - b[i]);
    check(delta <= 2e-5, where + "[" + i + "] differs by " + delta);
    maximum = Math.max(maximum, delta);
  }
  return maximum;
}

// This fixture has exactly one occurrence of each source node in one scene.
function bind(gltf: GLTF, data: Fixture) {
  const count = data.parents.length;
  const nodes = new Array<Object3D>(count);
  const { parser, scene } = gltf;
  check(data.version === 1 && count === parser.json.nodes.length &&
    count === data.names.length && new Set(data.names).size === count, "fixture mismatch");
  scene.traverse(node => {
    const i = parser.associations.get(node)?.nodes;
    if (i === undefined) return;
    check(i < count && !nodes[i] && parser.json.nodes[i].name === data.names[i], "ambiguous binding");
    nodes[i] = node;
  });
  function validate() {
    for (let i = 0; i < count; ++i) {
      const parent = data.parents[i];
      check(!!nodes[i] && parser.associations.get(nodes[i])?.nodes === i &&
        nodes[i].parent === (parent === -1 ? scene : nodes[parent]), "stale binding " + i);
    }
  }
  validate();
  return {
    nodes,
    read: () => ({
      local: nodes.flatMap(node => node.matrix.elements),
      world: nodes.flatMap(node => node.matrixWorld.elements),
    }),
    apply(player: PosePlayer) {
      const local = player.local();
      check(local.length === 16 * count && local.every(Number.isFinite), "invalid matrix buffer");
      validate(); // No partial writes on a stale binding.
      for (let i = 0; i < count; ++i) {
        nodes[i].matrixAutoUpdate = false;
        nodes[i].matrix.fromArray(local, i * 16);
      }
      scene.updateMatrixWorld(true);
    },
  };
}

function measure(step: (seconds: number) => void) {
  const batch = 2048;
  for (let i = 0; i < 256; ++i) step(i / 60);
  const us = [];
  for (let j = 0; j < 9; ++j) {
    const start = performance.now();
    for (let i = 0; i < batch; ++i) step(i / 60);
    us.push((performance.now() - start) * 1000 / batch);
  }
  return { batch, medianUs: us.slice().sort((a, b) => a - b)[4], batchMeansUs: us };
}

async function renderPass(draw: (seconds: number) => void, bytes: () => number) {
  const next = () => new Promise<number>(resolve => requestAnimationFrame(resolve));
  const warmup = 15;
  const count = 120;
  for (let i = 0; i < warmup; ++i) {
    await next();
    draw(i / 60);
  }
  const beforeRender = bytes();
  const intervalsUsec: number[] = [];
  let previous = 0;
  for (let i = 0; i <= count; ++i) {
    const timestamp = Math.round((await next()) * 1000);
    check(Number.isFinite(timestamp) && (i === 0 || timestamp > previous), "invalid frame timestamp");
    if (i > 0) intervalsUsec.push(timestamp - previous);
    previous = timestamp;
    draw(i / 60);
  }
  const afterRender = bytes();
  const sorted = intervalsUsec.slice().sort((a, b) => a - b);
  const quantile = (p: number) => sorted[Math.ceil(p * count) - 1];
  const totalUsec = intervalsUsec.reduce((sum, interval) => sum + interval, 0);
  const render = { warmup, count, totalUsec, p50Usec: quantile(0.5), p95Usec: quantile(0.95),
    maxUsec: sorted[count - 1], intervalsUsec };
  return { render, beforeRender, afterRender };
}

export async function run() {
  const url = "./core.mjs";
  const wasm: PoseModule = await (await import(url)).default();
  const data: Fixture = await (await fetch("./mobile.json")).json();
  const loader = new GLTFLoader();
  const actual = await loader.loadAsync("./mobile.glb");
  const control = await loader.loadAsync("./mobile.glb");
  const scene = bind(actual, data);
  const reference = bind(control, data);
  const [clip] = control.animations;
  check(control.animations.length === 1 && clip.duration > 0, "missing animation");
  const mixer = new AnimationMixer(control.scene);
  const action = mixer.clipAction(clip).setLoop(LoopOnce, 1);
  action.clampWhenFinished = true;
  function seek(seconds: number, loop: boolean) {
    const d = clip.duration;
    action.reset().play();
    mixer.setTime(loop ? ((seconds % d) + d) % d : Math.min(d, Math.max(seconds, 0)));
    control.scene.updateMatrixWorld(true);
  }

  const bytes = () => wasm.HEAPU8.byteLength;
  const initial = bytes();
  reject(() => createPoseAsset(Object.assign(Object.create(wasm), { _p3_version: () => 0 }), data), "ABI");
  reject(() => createPoseAsset(wasm, { ...data, values: data.values.slice(1) }), "truncated values");
  reject(() => createPoseAsset(wasm, { ...data, tracks: [2 ** 32, ...data.tracks.slice(1)] }), "wrapped index");
  reject(() => createPoseAsset(wasm, { ...data, rest: [NaN, ...data.rest.slice(1)] }), "NaN rest");

  const asset = createPoseAsset(wasm, data);
  const a = asset.createPlayer();
  const b = asset.createPlayer();
  asset.dispose();
  asset.dispose();
  reject(() => asset.createPlayer(), "released asset");
  check(a.count === data.names.length, "wrong node count");
  actual.scene.updateMatrixWorld(true);
  const rest = scene.read();
  error(a.local(), rest.local, "rest local");
  error(a.world(), rest.world, "rest world");
  b.sample(0.5);
  const held = b.local().slice();
  check(held.some((v, i) => Math.abs(v - rest.local[i]) > 1e-4), "motion absent");
  a.sample(1);
  error(b.local(), held, "shared player");
  reject(() => b.sample(Infinity), "invalid time");
  error(b.local(), held, "failed seek");
  a.reset();
  error(a.world(), rest.world, "reset");

  const last = scene.nodes.length - 1;
  const saved = scene.nodes[last];
  scene.nodes[last] = scene.nodes[0];
  reject(() => scene.apply(b), "duplicate binding");
  scene.nodes[last] = saved;
  const parent = saved.parent!;
  saved.removeFromParent();
  reject(() => scene.apply(b), "stale parent");
  parent.add(saved);
  error(scene.read().local, rest.local, "partial write");

  const renderer = new WebGLRenderer({ antialias: false });
  renderer.setClearColor(0x101820);
  document.body.style.margin = "0";
  renderer.domElement.style.display = "block";
  document.body.append(renderer.domElement);
  const frames: Record<string, string> = {};
  function configure(width: number, height: number) {
    const h = Math.max(5, 8 * height / width) / 2;
    const w = h * width / height;
    const camera = new OrthographicCamera(-w, w, h, -h, 0.1, 50);
    camera.position.set(0, 1.65, 9);
    camera.lookAt(0, 1.65, 0);
    renderer.setSize(width, height);
    return camera;
  }
  function capture(name: string, width = 960, height = 600) {
    renderer.render(actual.scene, configure(width, height));
    frames[name] = renderer.domElement.toDataURL("image/png");
  }

  let samplerError = 0;
  let mixerError = 0;
  const samples = data.samples.map(({ seconds, loop }, i) => {
    a.sample(seconds, loop);
    scene.apply(a);
    seek(seconds, loop);
    const read = scene.read();
    const expected = reference.read();
    samplerError = Math.max(samplerError, error(read.local, a.local(), "applied local " + i),
      error(read.world, a.world(), "applied world " + i));
    mixerError = Math.max(mixerError, error(read.local, expected.local, "mixer local " + i),
      error(read.world, expected.world, "mixer world " + i));
    const index = data.captureIndices.indexOf(i);
    if (index >= 0) capture("frame-" + index + ".png");
    if (index === 1) capture("narrow.png", 360, 480);
    return read;
  });
  check(Object.keys(frames).length === 6 && new Set(Object.values(frames)).size >= 3, "missing frames");
  const beforeTiming = bytes();
  const timing = {
    sample: measure(t => a.sample(t, true)),
    sampleApplyWorld: measure(t => { a.sample(t, true); scene.apply(a); }),
    mixerSeekWorld: measure(t => seek(t, true)),
  };
  const afterTiming = bytes();
  const camera = configure(960, 600);
  const { render, beforeRender, afterRender } = await renderPass(t => {
    a.sample(t);
    scene.apply(a);
    renderer.render(actual.scene, camera);
  }, bytes);
  check(!renderer.getContext().isContextLost() && renderer.info.render.calls > 0, "rendering stopped");
  const oldView = b.local();
  const block = wasm._malloc(afterRender + 64);
  check(!!block && bytes() > afterRender, "heap growth missing");
  wasm._free(block);
  check(oldView.buffer !== b.local().buffer, "obsolete view reused");
  error(b.local(), held, "after growth");
  b.sample(0.5);
  scene.apply(b);
  error(scene.read().local, held, "replay after growth");
  error(scene.read().world, b.world(), "world after growth");
  a.dispose();
  b.dispose();
  b.dispose();
  reject(() => b.local(), "released view");
  reject(() => a.sample(0), "released player");
  renderer.dispose();
  const heapBytes = { initial, beforeTiming, afterTiming, beforeRender, afterRender, afterForcedGrowth: bytes() };
  return { frames, result: { samples, samplerError, mixerError, timing, render, heapBytes } };
}
