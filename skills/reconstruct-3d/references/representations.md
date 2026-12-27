# Identify the deliverable before conversion

| Evidence | Appropriate use | Missing information |
| --- | --- | --- |
| Vertices, color, optional normals | Survey and fitting | A continuous surface, material response and topology |
| Triangles with vertex colors or UVs | Editable surface, retopology and transfer | Scale, hidden detail and manifoldness still need evidence |
| Positions with opacity, anisotropic scale, orientation and directional color | Gaussian splat rendering | Reliable support, clean geometry, edit bones and physical interaction |
| Panorama with separated depth layers | A constrained viewpoint move | Occluded surfaces beyond the reconstruction envelope |

Check the header and schema. A PLY extension alone cannot distinguish these cases. Record source encoding and axis conventions. Keep a copy of all attributes. A polygon importer may retain only positions or vertex colors. A splat renderer can interpret logarithmic scale, opacity logits or spherical harmonics differently from a generic point reader. Confirm decoding on a small sample before filtering values.

## Point and mesh repair

1. Keep the dense source. Record bounding box, orientation, connected components, duplicate points, zero-area faces, edges with one or more than two incident faces, normals, UV seams, materials and any per-point confidence. Note the smallest legitimate gap.
2. Decide whether an isolated component is a loose scan artifact or an intentional part. Use a local selection for removal. Merge within a tolerance below measured clearances. Vertices doubled for a hard normal or UV seam require care. Recount after each step.
3. Trace each open loop. Mark a doorway, cup rim or garment opening as intentional. In [MeshLab's meshing filters](https://github.com/cnr-isti-vclab/meshlab/blob/71e7b0b53cd98f520f84cb17b31bac6f1ef947cc/src/meshlabplugins/filter_meshing/meshfilter.cpp) the hole limit uses **boundary edge count**, so its physical meaning changes after simplification. Patch only verified gaps. Inspect new faces for intersection, inverted normals and curvature jumps. Save that revision before decimation.
4. Choose texture-aware reduction where UVs matter. Compare preserved boundaries, topology and normals against silhouette and gap tests. Sample surface distances in both directions. A one-way check can overlook a missing handle. Compare high-error regions at final display distance and record the sampling density and units. Retopologize a flexing joint deliberately.
5. In either host import geometry into a separate collection and verify scale, color attributes, tangents and material slots. Check actual geometry after modifiers. Reopen the saved result and inspect the exported asset after reimport. Keep a low-cost collision mesh independent of render detail.

## View-dependent scenes

For Gaussian data, use compatible native support or a format-aware viewer. If unavailable, keep the original data outside the host and build a registered proxy for camera planning, occlusion and collision. Compare identical landmark positions in the viewer and proxy. Never overwrite the splat master with a generic mesh round trip.

With [Spark](https://github.com/sparkjsdev/spark/blob/6af54f082c6d11a39418e6ca50a17bccb45170c6/docs/docs/lod-getting-started.md), verify the pinned Three.js and Spark versions together. Test a small local file first, await initialization and render from both the capture path and a nearby withheld angle. If using paged LoD, build the hierarchy first. Check actual chunk or range responses and camera-stop refinement. A file that downloads completely for every seek needs a delivery fix. Record time to a usable view, memory, holes, sorting artifacts, camera turn cost and the result after disposal and reload. Avoid claiming an editable mesh from that view.

For a generated panorama keep the source, layer masks, invented fills, per-layer geometry and viewpoint limits distinct. The [HunyuanWorld demonstration](https://github.com/Tencent-Hunyuan/HunyuanWorld-1.0/blob/57fa9f3a79eae1079c279968cdb9d82c75fa7c86/demo_scenegen.py) separates foreground classes and exports multiple mesh layers. Its [release terms](https://github.com/Tencent-Hunyuan/HunyuanWorld-1.0/blob/57fa9f3a79eae1079c279968cdb9d82c75fa7c86/LICENSE) explicitly exclude the EU, UK and South Korea. Do not select it under those terms for an excluded location. A permitted local workflow is to use an owned panorama, author depth proxies in the host and paint missing background regions with permission. Test a small lateral move, turn through the panorama seam and return. Restrict the camera envelope when disocclusion reveals missing art and describe the limit.
