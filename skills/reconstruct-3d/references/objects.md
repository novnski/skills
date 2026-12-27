# A single photograph and an editable object

Start with a crop that preserves thin edges, handles, ground contact and negative spaces. Decide whether the target is the object alone or includes its support. Keep the original view, mask, lens estimate and at least one plausible size. Separate cast shadows from dark material. Compare the mask over contrasting backgrounds. Reject disconnected fragments or missing parts before generating geometry.

## Choose the output by what needs repair

**Shape first.** [TripoSG inference](https://github.com/VAST-AI-Research/TripoSG/blob/a2fce33522cebc080247ad35ab811aeeedc19581/scripts/inference_triposg.py) prepares the image, seeds a diffusion pass, extracts geometry and optionally merges and simplifies before export. The example selects CUDA and half precision. The [project](https://github.com/VAST-AI-Research/TripoSG/tree/a2fce33522cebc080247ad35ab811aeeedc19581) describes an 8 GB CUDA starting point. Save the dense result before targeting a face count. Check the [preprocessor and decoder notices](https://github.com/VAST-AI-Research/TripoSG/blob/a2fce33522cebc080247ad35ab811aeeedc19581/NOTICE). Passing a premasked picture does not guarantee a demo script skips downloading its background-removal dependency. Inspect the actual invocation and use an authorized path.

**Shape and material together.** [TRELLIS.2](https://github.com/microsoft/TRELLIS.2/tree/75fbf0183001ed9876c8dbb35de6b68552ee08bd) represents shape and spatial material attributes. The documented stack targets Linux and NVIDIA GPUs with at least 24 GB. The [GLB example](https://github.com/microsoft/TRELLIS.2/blob/75fbf0183001ed9876c8dbb35de6b68552ee08bd/example.py) passes voxel coordinates, attribute layout, scale, bounding box and mesh to a separate remeshing and material transfer stage. Preserve these together. A raw vertex and triangle export can lose the finish. For an existing approved shape investigate the separate texturing path before changing geometry.

**Local alternative.** Neither reference GPU setup follows from having a Mac with Metal. Use compatible precomputed assets when available. To reconstruct by hand, match the lens, block the measured profile, mirror only justified symmetry, cut real apertures, fit the reverse silhouette and label each unsupported choice. Build replaceable materials. If the source demands a specific model, report any missing runtime instead of presenting a substitute as its output.

## Compare fairly

- Pin input, mask, crop, checkpoint, seed, steps, guidance and extraction settings. Change one uncertainty at a time. Compare the same view under neutral light before choosing a candidate. Check an overhead and rear angle and keep a separate record of guessed details.
- On an open handle or thin lattice, compare the high-resolution source, simplified mesh and textured export separately. A gap already missing in the source needs a better mask, different view or manual rebuild. A gap lost during remesh calls for a finer grid or preserved boundaries.
- Test the GLB in the actual target. Check UV seams, tangent handedness, base color and roughness, holes, pivot and scale. If WebP textures are used, verify decoder support or export a compatible copy. Orbit under a moving key. Fixed highlights point to captured illumination in color.
- Keep a generated model separate from the clean editable production mesh. For animation transfer weights after topology stabilizes. For manufacturing check dimensions, thickness and open boundaries independently. A visually closed silhouette is insufficient.
