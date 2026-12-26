# Fit wardrobe and groom to a moving body

Keep the accepted body, skeleton, rest pose, unit scale and test action fixed. Strip to one layer to locate an intersection. Compare before and after on the same pose sequence, including transitions. Preserve the generator, patterns, guides and bind separately from the baked delivery.

## Garment

1. Establish the actual shoulder, chest, waist, hip, limb and cuff dimensions. Add ease appropriate to the task and fabric. Keep garment thickness, lining and the radius of the elbow in mind. Place construction seams, grain and compression folds where the cloth is supported or pulled.
2. For a pattern workflow, pair front and back panels by sewn edge, direction and intended ease. Inspect matching lengths, edge orientation, scale and self-intersections. GarmentCode can supply patterns. Drape, fit and production topology remain separate. For a simpler outfit, fit a separate low mesh over the neutral body and preserve hem thickness in silhouette.
3. Transfer weights from the nearest appropriate body region. Restrict by side and panel so a sleeve does not inherit the chest or opposite arm. Clean armpit, elbow, crotch, cuff and belt attachments manually. Inspect normals, seam continuity, hem stretching, twist and volume under the same motion as the body.
4. Before simulation, validate a skinned baseline. Pin driven seams, use simple collision bodies, establish rest spacing and test fast turns, sitting, crossing arms, reaching and a return to rest. Freeze the cache with its input revision for offline work. For live cloth verify reset, teleports and the fallback when simulation is disabled. Change an underlying proportion and check fit again.
5. Body masks are an optimization after fit is proven. Inspect neck, openings and cuffs from inside the range of motion. Unequip, switch LOD and restore to check for holes. Record the worst penetration frame and the two layers involved. For numerical contact use signed clearance against the intended surface where well defined. A bounding box overlap cannot identify clipping.

## Groom

Start with mass, part, growth direction, hairline and scalp coverage. Vary guide length, clump width and breakup in related groups. Inspect roots at temples, brows and the nape during a fast head turn. Test against both dark and bright backgrounds with wind disabled before adding secondary motion.

- **Cards or meshes.** Build a scalp cap when needed. Anchor roots to the actual deforming surface. Align UV flow and tangents, preserve edge coverage at small mips and check the underside, transparency sorting, overdraw, shadow breakup and bald spots at the next LOD. Recheck eyebrow and eyelash binding through blinks.
- **Strands.** Verify a small patch before a full groom. Check units, axes, root-to-tip direction, root positions, strand width, curve counts and guides against the intended import schema. For Unreal inspect [Alembic attributes](https://dev.epicgames.com/documentation/en-us/unreal-engine/using-alembic-for-grooms-in-unreal-engine), [groom import](https://dev.epicgames.com/documentation/en-us/unreal-engine/importing-grooms-into-unreal-engine) and the binding to the actual target mesh. Root UVs serve texture lookup. A valid UV does not prove attachment.
- **Runtime.** Compare cards and strands at the same projected size, light, pose and movement. Check rebind after head edits, toggling simulation, LOD transitions both ways, peak memory and GPU frame time. The [Unreal 5.9 platform table](https://dev.epicgames.com/documentation/en-us/unreal-engine/groom-platform-support-in-unreal-engine?application_version=5.9) lists Mac strands on M2 or later with Shader Model 6. Check the real build and Metal path. Prefer a known working fallback when unsupported.

> Fit a canvas coat and short tied hair to the approved rig. Keep the blink, shoulder span and reach timing. Show the worst frame of an overhead reach and an abrupt turn with the body mask off, then check the visible result through a detail transition and reimport.
