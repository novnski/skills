# Fabric, fit and motion

## Choose a construction before a preset

Cotton is a fiber. A cotton jersey, poplin shirt, denim jacket and heavy canvas can behave very differently. Start with a known sample, a pattern or a maker's specification. Photograph or study the same piece hanging, bent over an edge, held at one corner and under side and back light. Use a seam, hand or ruler for scale. Treat the comparisons below as hypotheses to test.

| Construction | Build and test | Easy mistake |
| --- | --- | --- |
| Plain woven cotton shirt | Give the collar, placket and cuffs extra structure. Keep ease through the back. Look for buckling around a bent elbow, a shifted shoulder seam and less tension after lowering the arm. | The whole shirt follows skin weights or every fold sits in a normal map. |
| Jersey knit | Orient courses and wales. Measure recovery after extension and check ribbing, neckline and fitted areas separately. | Giving a knit the same shear, bend and recovery as a tightly woven shirt. |
| Denim or canvas | Preserve thickness at folded seams, larger folds at this scale, twill direction for denim, and local abrasion on raised contact areas. Compare washed with stiff new stock. | Scattering fine silk ripples or random white scratches across the whole surface. |
| Satin or light lining | Inspect flowing folds and how the long highlights follow yarn orientation. Check the lining against the outer layer while turning. | Confusing a satin weave with a specific fiber or uniform plastic polish. |
| Wool, pile or quilt | Distinguish the load-bearing layer from nap, loft, filling and stitch channels. Compress volume at support and let it recover. | One thin surface with a noisy bump map and no edge thickness. |
| Leather or coated textile | Separate hide or backing, face finish, cut edge, crease memory, stretched holes and reinforcement. | Metallic gloss, perfect recovery or paper-thin cut edges. |

Measure fabric area mass in g/m². Use dry mass in kg = rest area in m² × g/m² / 1000. Include lining, hardware, patches and retained water separately. Allocate surface mass by incident rest area. Refining a grid should not make the same panel heavier. For solvers with per-particle mass, check how vertex count, seams and units affect the sum. A wet patch can add weight, shift opacity, change sliding or cling and dry over time. Use observed behavior for the selected finish.

## Separate mechanical properties

- **Stretch** changes length along a yarn. **Shear** changes the angle between yarns. **Bending** changes curvature. **Damping** dissipates movement. **Friction** controls sliding at contact. A heavier sheet is not necessarily stiffer. Tune one at a time on the same support and scale.
- Pin equal strips in the two yarn directions and on the bias. Compare an equal hanging load, free sag over the same edge, then release and count oscillations. Fit a working range. Real materials can be nonlinear and anisotropic. Keep the test mesh, gravity, step and units with the settings. See [Wang, O'Brien and Ramamoorthi's measurements](https://graphics.berkeley.edu/papers/Wang-DDE-2011-08/Wang-DDE-2011-08.pdf).
- Compare tension paths between supports against slack regions. Compression can buckle a panel. A pressed crease or sewn pleat may belong to the rest shape. Do not bake a pose-specific fold into the undeformed texture. Use geometry for silhouette folds, geometric or normal detail for seam puckering and filtered fiber response for unresolved weave.

## Garment and upholstery checks

Fit one layer on a neutral moving proxy before stacking. Check neckline, shoulders, armpits, elbow, belt, groin, knee and cuffs through the actual action. Join matching seam lengths with intended ease and orientation. Assign friction, collision thickness and attachment by region. Keep enough rest clearance to avoid starting inside a collider. Increase time resolution for fast motion before inflating collision margins. Inspect layer order, face inversion, sliding and accidental welding between front and back. Check the visible high-resolution garment, including inside cuffs, even if the cage passes.

A skirt, coat flap or loose sleeve needs inertia relative to the body. A belt, button, seam binding or reinforced collar has different constraints. Test sitting, turning sharply, reaching, braking, an arm crossing the torso and returning to rest. For a padded seat or cushion, supply a compressible support, edge piping, stitch compression and a plausible unloaded form. A sheet over an immovable hull will not reproduce a sinking cushion.

In Angelo or Blender verify which cloth settings the installed host exposes. Check scale, pin weights, collision bodies, self-contact where needed, modifier order, subdivision and thickness. Freeze caches only after approving the motion. If an exported mesh has lost simulation, bake an appropriate point cache, deformation sequence or rig approximation and reopen in the consumer. In a live engine keep render and solver meshes distinct and test reset, seek, teleport and distance transitions.

## Attach a moving garment

For a coat, evaluate the dressed body and fitted shoulder yoke first. Drive the upper edge of each free tail from that final pose. Put small collision proxies along the torso and thighs and move them through the same turn. Include clearance once in the radius. Inspect the inside with body hiding disabled. Compare the first and last contact frames, the maximum opening at the back vent and the loose hem after braking. A sleeve crossing the elbow often needs a dedicated garment solve with friction and swept contact.

Join load-bearing panels in one solve with matching seam vertices or explicit stitch constraints supported by the solver. Keep intentionally split vent edges separate. The [portable proxy](cloth-runtime.md) accepts welded seams and positive-length links. For a one-way chain, such as a light tassel hung from a sash, solve the sash first. Sample a stable rest triangle and barycentric weights to drive the tassel pin on the same tick. Do not feed that result back into the sash. A heavy trim that pulls the garment needs a coupled solve.

Bind the display garment by asset revision, source mesh and primitive indices, triangle and rest weights. Keep seam side, normal offset and material coordinates. Reject outdated bindings when topology, panel order or scale changes. Convert world output to mesh space once and keep the simulated region out of any second skin pass. Reopen a bent-elbow frame and a released frame in the target host, including after a seek.

## Choosing references and tools

- [ThreadFit](https://github.com/ycwdjb599-hub/ThreadFit/blob/ac950bb2507a61a7285b34988dc88287b870fdaa/examples/ac03/README.en.md) separates the physical layer, render mapping and body interaction. Its fixed-body wind comparison is a useful design. Distinguish simulation vertices from display vertices, and per-step timing from a full frame. [Example asset terms](https://github.com/ycwdjb599-hub/ThreadFit/blob/ac950bb2507a61a7285b34988dc88287b870fdaa/examples/ac03/sample/SAMPLE.md) differ from the code license. Use authorized meshes.
- [GarmentDreamer](https://xuan-li.github.io/GarmentDreamerDemo/) provides a template-driven route to a separate garment mesh. Check the [documented CUDA and template requirements](https://github.com/boqian-li/GarmentDreamer/blob/8956cbf734c54b2cb3b958b23f955ce6e5eeea59/README.md). A generated garment still requires scale, fit, topology, material and pose tests.
- A posed reference viewer can help locate wrinkles. It cannot establish density or bending constants. For contact limitations see [Bridson et al. on collision, contact and friction](https://graphics.stanford.edu/papers/cloth-sig02/).
