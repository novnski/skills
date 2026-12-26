# From reference to editable mesh

## Measure before beveling

For an unfamiliar subject gather permitted front, side and oblique views with at least one known dimension. Choose landmarks visible in multiple views. Solve for the horizon, lens, crop and foreshortening before scaling from pixels. A handle closer to the lens can appear too large. Use orthographic views for dimensions and perspective for silhouette. With one photo, label depth, hidden fasteners and the back as estimates. Keep a view out of the fit if possible.

Write a short part list for an assembly. For example, a folding market sign might have two 600 × 900 mm panels, one shared hinge axis, two stops and four rubber feet. For each part give its local axes, parent, thickness, repeat count, contact or clearance partner and allowable travel. Dimension the stock from a common parameter. A gap at a hinge can be intentional. Check folded, halfway and open poses against the floor and each other.

Establish the largest masses, negative spaces, stance and recognizable asymmetry in flat gray. Overlay projected landmarks at a frozen lens. If the outline misses in several views, change the form. If only one view fails, check calibration and pose first. Test hollow objects from above and underneath. Avoid spending detail on the wrong proportions.

## Choose construction by how the form changes

- **Manufactured.** Start with the way it was made. Bend a sheet with a return lip, revolve a casting profile, cut a real opening or repeat a fastener on a pitch. Keep cutters, mirrors and arrays editable and named. Test a dimension change. Set physically motivated bevel radii after checking transform scale. Inspect corner pinches under grazing light. Keep separate parts where material, motion or replacement changes.
- **Organic.** Block gesture, load paths, landmarks and volume before folds or pores. Compare the negative shapes between limbs. Preserve a sculpt master. Retopologize for the intended subdivision and deformation, project in stages and inspect lips, eyelids, fingers and other close surfaces for projection onto the wrong side.
- **Topology.** Use continuous loops where curvature and deformation need them. Keep poles away from creases and high strain. Planar static regions can tolerate simple triangulation. Check the final diagonal choices on concave faces, thin wedges and mirrored seams. Find duplicate or internal faces, zero-area triangles, stray vertices, flipped winding, broken smoothing and unintended holes. Deliberately open cloth, leaves and cards need different checks from a watertight solid.
- **Economy.** Model silhouette breaks and features that cast important shadows. Bake relief visible mainly through shading. Move microstructure into material response. Compare at the closest intended size and at the next lower detail level. Count evaluated and imported triangles, split vertices, material sections and repeated instances separately. Stored polygon count alone misses modifiers and attribute splits.

## UVs and baking

Measure a known edge after world scaling. For a square map, density along it is its UV length times map width divided by metres. For a rectangular map use `hypot(Δu × width, Δv × height) / lengthM`. An edge covering 0.25 of a 2048 map over 2 m receives 256 texels/m. Check multiple directions with a numbered checker. Compare to the **projected** size at the closest useful camera. Allocate more for a face or a readable dial only when that view benefits.

Place seams where a material breaks or visibility is low. Unwrap around curvature, correct stretch, align grain and keep winding legible. Allow intentional overlap for identical repeats. Give unique paint, labels, asymmetric wear and baked lighting their own space. For baked lightmaps supply a separate non-overlapping channel with padding at the lightmap's actual resolution. Pad and dilate texture islands for the smallest used mip, then inspect the seam from afar.

For a high-to-low bake, freeze low-mesh triangulation, hard edges, UV splits, normals and tangent basis together. Match transforms and isolate nearby parts. Inspect the projection cage at corners and thin gaps. A long ray may hit the opposite panel. Bake a test patch, compare under a rotating light, then expand. Check target normal convention, mirrored tangents, skew, border bleed and color decoding before repainting. Re-bake affected maps after edits to the low mesh. Store source, low mesh, cage, bake settings and output names together.
