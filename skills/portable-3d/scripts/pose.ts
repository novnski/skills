// wasm32, one Emscripten module per address space. Pointers stay inside this adapter.
export interface PoseModule {
  readonly HEAPU8: Uint8Array<ArrayBuffer>;
  _malloc(bytes: number): number;
  _free(pointer: number): void;
  _p3_version(): number;
  _p3_asset_create(parents: number, nodes: number, rest: number, floats: number,
    tracks: number, words: number, times: number, keys: number,
    values: number, components: number, out: number): number;
  _p3_asset_destroy(asset: number): void;
  _p3_player_create(asset: number, out: number): number;
  _p3_player_destroy(player: number): void;
  _p3_sample(player: number, seconds: number, mode: number): number;
  _p3_reset(player: number): number;
  _p3_node_count(player: number): number;
  _p3_local(player: number): number;
  _p3_world(player: number): number;
}

export interface PoseData {
  parents: readonly number[];
  rest: readonly number[];
  tracks: readonly number[];
  times: readonly number[];
  values: readonly number[];
}

export interface PoseAsset {
  createPlayer(): PosePlayer;
  dispose(): void;
}

export interface PosePlayer {
  readonly count: number;
  sample(seconds: number, loop?: boolean): void;
  reset(): void;
  // Read-only by contract. Reacquire after sampling, reset or possible heap growth.
  local(): Float32Array;
  world(): Float32Array;
  dispose(): void;
}

function check(status: number) {
  if (status === 0) return;
  const message = ["", "Invalid pose input", "Pose out of range", "Pose allocation failed"];
  throw new Error(message[status] ?? "Unexpected p3 status " + status);
}

function allocate(m: PoseModule, bytes: number) {
  if (!Number.isSafeInteger(bytes) || bytes <= 0 || bytes > 0x7fffffff) {
    throw new RangeError("Invalid wasm32 allocation");
  }
  const address = m._malloc(bytes);
  if (!address) throw new Error("Wasm allocation failed");
  return address;
}

function output(m: PoseModule, create: (slot: number) => number) {
  const slot = allocate(m, 4);
  try {
    new Uint32Array(m.HEAPU8.buffer, slot, 1)[0] = 0;
    check(create(slot));
    // Even a successful native call may have replaced the underlying memory.
    const handle = new Uint32Array(m.HEAPU8.buffer, slot, 1)[0];
    if (!handle) throw new Error("Empty p3 handle");
    return handle;
  } finally {
    m._free(slot);
  }
}

export function createPoseAsset(m: PoseModule, data: PoseData): PoseAsset {
  if (m._p3_version() !== 0x00010000) throw new Error("Incompatible p3 ABI");
  const pending: number[] = [];
  function copy(source: readonly number[],
    Type: typeof Int32Array | typeof Uint32Array | typeof Float32Array | typeof Float64Array) {
    if (!source.length) return 0;
    const ptr = allocate(m, source.length * Type.BYTES_PER_ELEMENT);
    pending.push(ptr);
    const target = new Type(m.HEAPU8.buffer, ptr, source.length);
    target.set(source);
    for (let i = 0; i < target.length; ++i) {
      if (!Number.isFinite(source[i]) || !Number.isFinite(target[i]) ||
        ((Type === Int32Array || Type === Uint32Array) && target[i] !== source[i])) {
        throw new RangeError("Invalid " + Type.name + " value at " + i);
      }
    }
    return ptr;
  }

  const { parents, rest, tracks, times, values } = data;
  let asset: number;
  try {
    asset = output(m, slot => m._p3_asset_create(
      copy(parents, Int32Array), parents.length, copy(rest, Float32Array), rest.length,
      copy(tracks, Uint32Array), tracks.length, copy(times, Float64Array), times.length,
      copy(values, Float32Array), values.length, slot));
  } finally {
    for (const ptr of pending) m._free(ptr);
  }
  return {
    createPlayer() {
      if (!asset) throw new Error("Disposed asset");
      return makePlayer(m, output(m, slot => m._p3_player_create(asset, slot)));
    },
    dispose() {
      if (asset) m._p3_asset_destroy(asset);
      asset = 0;
    },
  };
}

function makePlayer(m: PoseModule, player: number): PosePlayer {
  const count = m._p3_node_count(player);
  function live() {
    if (!player) throw new Error("Disposed player");
    return player;
  }
  function matrices(pointer: (id: number) => number) {
    let view: Float32Array | undefined;
    return () => {
      const ptr = pointer(live());
      if (!ptr) throw new Error("Missing matrix buffer");
      const buffer = m.HEAPU8.buffer;
      if (!view || view.buffer !== buffer || view.byteOffset !== ptr) {
        view = new Float32Array(buffer, ptr, count * 16);
      }
      return view;
    };
  }
  return {
    count,
    sample(seconds, loop = false) {
      if (typeof seconds !== "number" || typeof loop !== "boolean") throw new TypeError("Invalid pose clock");
      check(m._p3_sample(live(), seconds, loop ? 1 : 0));
    },
    reset() { check(m._p3_reset(live())); },
    local: matrices(id => m._p3_local(id)),
    world: matrices(id => m._p3_world(id)),
    dispose() {
      if (player) m._p3_player_destroy(player);
      player = 0;
    },
  };
}
