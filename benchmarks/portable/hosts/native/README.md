# Native pose replay

Use Node 22+, a C11 compiler, a C++20 compiler and a local [cgltf 1.15 header](https://github.com/jkuhlmann/cgltf/tree/360db1a95480fe102ae9c69b27c5d101167ff5ba). Run from the repository root. Set `headers` to the directory containing `cgltf.h` and choose fresh `input` and `output` directories. Set `CC` and `CXX` to override the default `cc` and `c++` commands. The runner uses Clang or GCC flags and links the C11 object with the C++ driver.

```sh
node benchmarks/portable/hosts/fixture.mjs "$input"
CGLTF_DIR="$headers" node benchmarks/portable/hosts/native/run.mjs "$input" "$output" skills/portable-3d
```

The native consumer reads the generated GLB directly. Its single active scene must use named TRS nodes and one clip with dense float translation, rotation or scale tracks. The sidecar supplies the sample schedule and an independent check of source order, parents and decoded data. This is a reader for a trusted benchmark fixture.

## Failure matrix

| Failure | Replay check |
| --- | --- |
| A missing binary, stale name, duplicate source identity, changed root or parent, unsupported transform or mismatched animation passes silently | Reject before publishing results. Exercise a truncated GLB and an incorrect binding. |
| The loader retains temporary arrays or the two players share writable state | Release the source data, create two players in C, release the asset and move just one player. Check both pose buffers. |
| A rejected sample partly advances a pose | Try nonfinite time and an unknown playback mode after a valid sample. Check that the last local and world arrays survive. |
| Clamping, negative looping, restart, reset or backward seeking leaks history | Compare equivalent times between players and restore authored rest before the full replay. |
| Matrix order, interpolation or precision differs in a host | Emit all finite column-major local and world matrices by source node for each requested sample. Compare the resulting file with the independent reference. |

The runner writes `result.json` only after all checks pass. Release timing covers warmed batches of sample calls, excluding loading and JSON emission. The percentiles describe batch averages. Peak RSS is a process high-water mark on macOS or Linux, including the loader and runtime. Other platforms report null. A flat peak does not prove absence of allocations or leaks. This consumer has no renderer and makes no frame-rate or visual claims.
