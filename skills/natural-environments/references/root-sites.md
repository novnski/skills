# Rooted vegetation in motion

Use the receiving mesh after all rock displacement. Use the site's season, plant forms, soil and exposure to pick a few distinct populations. In a cold, exposed cove consider a low ground layer, sparse wind-bent grass and occasional dry seed heads. Check regional evidence before naming species. A sheltered inland slope may instead support a taller community. Keep the visible differences rooted in conditions.

## Scatter on the actual surface

The dependency-free generator in `scripts/root-sites.mjs` takes flat XYZ coordinates and triangle indices. Use local metres, Y up and consistent outward winding. Density means expected candidates per square metre of triangle area before habitat filtering. The predicate returns a probability from 0 to 1. It must be deterministic for a fixed input. Degenerate triangles produce no candidates.

```js
import { rootSites, bendAt } from './scripts/root-sites.mjs';
const sites = rootSites({
  positions, indices, density: 24, seed: 843,
  suitability(site) {
    if (site.y < tideLimit || site.normal[1] < 0.55) return 0;
    const soil = site.weights.reduce((sum, weight, i) =>
      sum + weight * soilMask[indices[3 * site.face + i]], 0);
    return Math.max(0, Math.min(1, soil));
  }
});
for (const site of sites) {
  placeClump(site.x, site.y, site.z, site.yaw, site.variation);
}
```

Supply the project-specific tideLimit, soilMask and placeClump. Keep site.face, site.slot and site.weights with the source mesh identifier. Increasing density adds candidates without moving existing ones when triangle order, seed and suitability stay fixed. Changing topology invalidates this guarantee. Sample the approved master and either reuse world anchors or transfer them to the simplified receiver. Re-evaluate clearance from the actual rock, channel, footpath and water after transfer.

## Replace the scattered-dot look

- Filter hard exclusions first. Combine local substrate and runoff with two world-scale fields, one for broad patches and one for gaps within them. Thin active chutes and the wet margin. Keep a recognizable area of bare rock.
- A root site represents a clump. Vary count, length, width, lean and tip age together within each patch. Bend a blade with at least a root, middle and tip. Mix short spreading ground cover with fine dry stems. Avoid one equally sized fan at each point. Inspect a silhouette against the sky at the closest lens.
- For a live comparison call `bendAt(rootX, rootZ, heightFraction, seconds, gain)` with the same parent coordinates for a blade. Multiply the normalized result by blade length along the host wind direction. A height fraction of zero fixes the root. Drive gain from the same gust as sails or surface chop, with local shelter and material response. This is prescribed bending, not a collision solver. Reuse the deformation in depth, shadows, reflection and shutter samples.
- At distance preserve patch color and coverage in the soil material, fade blades before they become unstable subpixel lines, and expand instance bounds to include wind. Compare still air and gusts at one fixed time, then stop and return. Check roots, tip movement, temporal shimmer and density transitions separately.

For verification, re-evaluate every anchor from its triangle and barycentric weights before any intentional burial. Compare IDs for full and reduced density. A small position error verifies attachment only. Look at actual support, shape and distribution in the final film.
